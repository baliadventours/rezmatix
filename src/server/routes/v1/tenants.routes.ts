import { Router } from "express";
import dns from "dns/promises";
import { z } from "zod";
import { eq, and, or, desc } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import { serverEnv } from "../../config/env.js";
import {
  tenants,
  users,
  siteSettings,
  paymentSettings,
  communicationSettings,
  globalSettings,
} from "../../db/schema/index.js";
import {
  generateId,
  hashPassword,
  encryptSecretJson,
  decryptSecretJson,
} from "../../services/crypto.js";
import {
  issueAndSendVerificationEmail,
  resolveRequestOrigin,
  sendOperatorWelcomeEmail,
} from "../../services/registrationEmails.js";
import {
  optionalAuth,
  requireAuth,
  requirePermission,
  requireRole,
  requireTenantMatch,
  signAccessToken,
  type UserRole,
} from "../../middleware/auth.js";
import {
  invalidateTenantHostCache,
  requireTenantContext,
} from "../../middleware/tenantResolver.js";

const router = Router();

const provisionWorkspaceSchema = z.object({
  companyName: z.string().trim().min(2).max(180),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,62}[a-z0-9]$/, "Slug must be lowercase alphanumeric and hyphens"),
  adminEmail: z.string().trim().email().max(255),
  adminPassword: z.string().min(10).max(128).optional(),
  adminName: z.string().trim().min(2).max(180).optional(),
  currency: z.string().trim().max(10).default("USD"),
  timezone: z.string().trim().max(64).default("Asia/Makassar"),
});

const domainSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/, "Invalid hostname format"),
});

const siteSettingsPatchSchema = z.object({
  siteName: z.string().max(180).optional(),
  siteDescription: z.string().max(1000).optional(),
  supportEmail: z.string().email().max(255).optional().or(z.literal("")),
  supportPhone: z.string().max(64).optional(),
  whatsappNumber: z.string().max(64).optional(),
  brandingPreset: z.string().max(64).optional(),
  mobilePreset: z.string().max(64).optional(),
  themeMode: z.enum(["default", "custom"]).optional(),
  defaultCutOffHours: z.number().int().min(0).max(720).optional(),
  pluginsJson: z.record(z.string(), z.boolean()).optional(),
  seoJson: z.record(z.string(), z.unknown()).optional(),
  externalReviewsJson: z.record(z.string(), z.unknown()).optional(),
  carRentalModuleJson: z.record(z.string(), z.unknown()).optional(),
  joytimeCustomizationJson: z.record(z.string(), z.unknown()).optional(),
  androidAppJson: z.record(z.string(), z.unknown()).optional(),
  sectionStylesJson: z.record(z.string(), z.unknown()).optional(),
  heroAndBrandingJson: z.record(z.string(), z.unknown()).optional(),
});

const paymentSettingsPutSchema = z.object({
  activeProviderId: z.string().max(40).optional(),
  publicConfig: z.record(z.string(), z.unknown()).default({}),
  secrets: z.record(z.string(), z.unknown()).optional(),
});

// GET /api/v1/tenant/resolve
router.get("/tenant/resolve", async (req, res) => {
  try {
    const db = getMysqlDb();
    const globalRows = await db.select().from(globalSettings);
    const PUBLIC_GLOBAL_KEYS = new Set(["globalSEO", "globalBrand", "general"]);
    const globals: Record<string, unknown> = {};
    for (const row of globalRows) {
      if (PUBLIC_GLOBAL_KEYS.has(row.key)) {
        globals[row.key] = row.valueJson;
      }
    }

    if (req.isMaster || !req.tenant) {
      return res.json({
        ok: true,
        data: {
          isMaster: Boolean(req.isMaster),
          tenant: null,
          siteSettings: null,
          globalSettings: globals,
        },
      });
    }

    const settingsRows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.tenantId, req.tenant.id))
      .limit(1);

    return res.json({
      ok: true,
      data: {
        isMaster: false,
        tenant: req.tenant,
        siteSettings: settingsRows[0] ?? null,
        globalSettings: globals,
      },
    });
  } catch (err) {
    console.error("[Tenants] Resolve failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to resolve tenant configuration." },
    });
  }
});

// POST /api/v1/workspaces/provision (Anti-takeover protected)
router.post("/workspaces/provision", optionalAuth, async (req, res) => {
  try {
    const parsed = provisionWorkspaceSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid workspace provisioning payload.",
          details: parsed.error.flatten().fieldErrors,
        },
      });
    }

    const db = getMysqlDb();
    const { companyName, slug, adminPassword, adminName, currency, timezone } = parsed.data;
    const adminEmail = parsed.data.adminEmail.toLowerCase();

    const slugTaken = await db
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.slug, slug))
      .limit(1);

    if (slugTaken.length > 0) {
      return res.status(409).json({
        ok: false,
        error: { code: "SLUG_TAKEN", message: "This workspace URL slug is already in use." },
      });
    }

    // Security guard: never overwrite an existing user's password or hijack their account
    const existingUsers = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.email, adminEmail))
      .limit(1);

    const isAuthenticatedOwner =
      req.authUser &&
      (req.authUser.role === "superadmin" || req.authUser.email.toLowerCase() === adminEmail);

    if (existingUsers.length > 0 && !isAuthenticatedOwner) {
      return res.status(409).json({
        ok: false,
        error: {
          code: "ACCOUNT_EXISTS",
          message: "An account with this email already exists. Please sign in first to create a workspace.",
        },
      });
    }

    if (!isAuthenticatedOwner && !adminPassword) {
      return res.status(400).json({
        ok: false,
        error: {
          code: "PASSWORD_REQUIRED",
          message: "A strong password (min 10 characters) is required to create a new admin account.",
        },
      });
    }

    const tenantId = generateId("ten");
    const adminUserId = generateId("usr");
    const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const passwordHash = adminPassword ? await hashPassword(adminPassword) : null;

    await db.transaction(async (tx) => {
      await tx.insert(tenants).values({
        id: tenantId,
        companyName,
        slug,
        plan: "starter",
        billingInterval: "monthly",
        status: "trial",
        trialEndsAt,
        adminEmail,
        currency,
        timezone,
      });

      await tx.insert(users).values({
        id: adminUserId,
        tenantId,
        email: adminEmail,
        passwordHash,
        emailVerified: Boolean(isAuthenticatedOwner),
        displayName: adminName || companyName,
        role: "admin",
        status: "active",
      });

      await tx.insert(siteSettings).values({
        tenantId,
        siteName: companyName,
        siteDescription: `Book unforgettable tours and private transfers with ${companyName}.`,
        supportEmail: adminEmail,
        brandingPreset: "default",
        mobilePreset: "joytime-special",
        themeMode: "default",
        defaultCutOffHours: 12,
      });

      await tx.insert(paymentSettings).values({
        tenantId,
        activeProviderId: "bank_transfer",
        publicConfigJson: {
          isBankTransferEnabled: true,
          isPayOnArrivalEnabled: true,
        },
      });

      await tx.insert(communicationSettings).values({
        tenantId,
        emailProvider: "none",
        whatsappProvider: "openwa",
        whatsappEnabled: false,
        senderEmail: adminEmail,
        senderName: companyName,
        adminNotificationEmail: adminEmail,
      });
    });

    await invalidateTenantHostCache(slug);

    const origin = resolveRequestOrigin(req);
    const tasks: Promise<unknown>[] = [
      sendOperatorWelcomeEmail({ email: adminEmail, name: adminName || companyName }),
    ];
    if (!isAuthenticatedOwner) {
      tasks.push(issueAndSendVerificationEmail({ userId: adminUserId, email: adminEmail, origin }));
    }
    void Promise.allSettled(tasks);

    const accessToken = signAccessToken({
      sub: adminUserId,
      email: adminEmail,
      role: "admin" as UserRole,
      tenantId,
      emailVerified: Boolean(isAuthenticatedOwner),
    });

    return res.status(201).json({
      ok: true,
      data: {
        tenant: { id: tenantId, companyName, slug, status: "trial", trialEndsAt },
        accessToken,
      },
    });
  } catch (err) {
    console.error("[Tenants] Provision workspace failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Workspace provisioning failed." },
    });
  }
});

// GET /api/v1/my-workspaces (Returns workspaces owned by the authenticated user, or all for superadmin)
router.get("/my-workspaces", requireAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    if (req.authUser!.role === "superadmin") {
      const rows = await db
        .select()
        .from(tenants)
        .orderBy(desc(tenants.createdAt))
        .limit(500);
      return res.json({ ok: true, data: rows });
    }

    const emailLower = req.authUser!.email.toLowerCase();
    const conditions = [eq(tenants.adminEmail, emailLower)];
    if (req.authUser!.tenantId) {
      conditions.push(eq(tenants.id, req.authUser!.tenantId));
    }

    const rows = await db
      .select()
      .from(tenants)
      .where(conditions.length === 1 ? conditions[0] : or(...conditions))
      .orderBy(desc(tenants.createdAt))
      .limit(100);

    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[Tenants] List my workspaces failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load your workspaces." },
    });
  }
});

// GET /api/v1/settings/site
router.get("/settings/site", requireTenantContext, async (req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.tenantId, req.tenant!.id))
      .limit(1);
    return res.json({ ok: true, data: rows[0] ?? null });
  } catch (err) {
    console.error("[Settings] Get site settings failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load site settings." },
    });
  }
});

// PATCH /api/v1/settings/site
router.patch(
  "/settings/site",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("settings"),
  async (req, res) => {
    try {
      const parsed = siteSettingsPatchSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid site settings payload.",
            details: parsed.error.flatten().fieldErrors,
          },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const existing = await db
        .select({ tenantId: siteSettings.tenantId })
        .from(siteSettings)
        .where(eq(siteSettings.tenantId, tenantId))
        .limit(1);

      if (existing.length === 0) {
        await db.insert(siteSettings).values({
          tenantId,
          ...parsed.data,
        });
      } else {
        await db
          .update(siteSettings)
          .set(parsed.data)
          .where(eq(siteSettings.tenantId, tenantId));
      }

      const updated = await db
        .select()
        .from(siteSettings)
        .where(eq(siteSettings.tenantId, tenantId))
        .limit(1);

      return res.json({ ok: true, data: updated[0] });
    } catch (err) {
      console.error("[Settings] Update site settings failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to save site settings." },
      });
    }
  }
);

// GET /api/v1/settings/payments/public (Sanitized storefront config — NEVER returns secrets)
router.get("/settings/payments/public", requireTenantContext, async (req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select({
        activeProviderId: paymentSettings.activeProviderId,
        publicConfigJson: paymentSettings.publicConfigJson,
      })
      .from(paymentSettings)
      .where(eq(paymentSettings.tenantId, req.tenant!.id))
      .limit(1);

    return res.json({
      ok: true,
      data: rows[0] ?? {
        activeProviderId: "bank_transfer",
        publicConfigJson: { isBankTransferEnabled: true, isPayOnArrivalEnabled: true },
      },
    });
  } catch (err) {
    console.error("[Settings] Public payment settings failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load payment options." },
    });
  }
});

// GET /api/v1/settings/payments (Admin only — returns public config + masked secret status)
router.get(
  "/settings/payments",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(paymentSettings)
        .where(eq(paymentSettings.tenantId, req.tenant!.id))
        .limit(1);

      const row = rows[0];
      let configuredSecretKeys: string[] = [];
      if (row?.secretsEncrypted) {
        try {
          const decrypted = decryptSecretJson<Record<string, unknown>>(row.secretsEncrypted);
          configuredSecretKeys = Object.entries(decrypted || {})
            .filter(([, v]) => Boolean(v))
            .map(([k]) => k);
        } catch {
          configuredSecretKeys = [];
        }
      }

      return res.json({
        ok: true,
        data: {
          activeProviderId: row?.activeProviderId ?? "bank_transfer",
          publicConfig: row?.publicConfigJson ?? {},
          configuredSecretKeys,
        },
      });
    } catch (err) {
      console.error("[Settings] Admin payment settings failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to load payment settings." },
      });
    }
  }
);

// PUT /api/v1/settings/payments (Admin only — AES-256-GCM encrypts private credentials)
router.put(
  "/settings/payments",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      const parsed = paymentSettingsPutSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid payment settings payload." },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const existingRows = await db
        .select()
        .from(paymentSettings)
        .where(eq(paymentSettings.tenantId, tenantId))
        .limit(1);

      let mergedSecrets: Record<string, unknown> = {};
      if (existingRows[0]?.secretsEncrypted) {
        try {
          mergedSecrets = decryptSecretJson<Record<string, unknown>>(existingRows[0].secretsEncrypted) || {};
        } catch {
          mergedSecrets = {};
        }
      }
      if (parsed.data.secrets) {
        for (const [k, v] of Object.entries(parsed.data.secrets)) {
          if (v !== undefined && v !== "") {
            mergedSecrets[k] = v;
          }
        }
      }

      const encrypted =
        Object.keys(mergedSecrets).length > 0 ? encryptSecretJson(mergedSecrets) : null;

      await db
        .insert(paymentSettings)
        .values({
          tenantId,
          activeProviderId: parsed.data.activeProviderId || "bank_transfer",
          publicConfigJson: parsed.data.publicConfig,
          secretsEncrypted: encrypted,
        })
        .onDuplicateKeyUpdate({
          set: {
            activeProviderId: parsed.data.activeProviderId || "bank_transfer",
            publicConfigJson: parsed.data.publicConfig,
            secretsEncrypted: encrypted,
          },
        });

      return res.json({
        ok: true,
        data: { saved: true, configuredSecretKeys: Object.keys(mergedSecrets) },
      });
    } catch (err) {
      console.error("[Settings] Save payment settings failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to save payment settings." },
      });
    }
  }
);

// POST /api/v1/domains (Attach custom domain for VPS + Caddy On-Demand TLS)
router.post(
  "/domains",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      const parsed = domainSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Please enter a valid domain name." },
        });
      }

      const db = getMysqlDb();
      const cleanDomain = parsed.data.domain;

      const conflict = await db
        .select({ id: tenants.id })
        .from(tenants)
        .where(eq(tenants.customDomain, cleanDomain))
        .limit(1);

      if (conflict.length > 0 && conflict[0].id !== req.tenant!.id) {
        return res.status(409).json({
          ok: false,
          error: { code: "DOMAIN_IN_USE", message: "This domain is already attached to another workspace." },
        });
      }

      await db
        .update(tenants)
        .set({ customDomain: cleanDomain, customDomainVerified: false })
        .where(eq(tenants.id, req.tenant!.id));

      await invalidateTenantHostCache(req.tenant!.slug, cleanDomain);
      return res.json({
        ok: true,
        data: { domain: cleanDomain, verified: false },
      });
    } catch (err) {
      console.error("[Domains] Attach failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to attach custom domain." },
      });
    }
  }
);

// GET /api/v1/domains/verify (Verify DNS CNAME/A pointing to VPS)
router.get(
  "/domains/verify",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select({
          customDomain: tenants.customDomain,
          slug: tenants.slug,
        })
        .from(tenants)
        .where(eq(tenants.id, req.tenant!.id))
        .limit(1);

      const domain = rows[0]?.customDomain;
      if (!domain) {
        return res.status(400).json({
          ok: false,
          error: { code: "NO_DOMAIN", message: "No custom domain configured for this workspace." },
        });
      }

      let aRecords: string[] = [];
      let cnameRecords: string[] = [];
      try {
        aRecords = await dns.resolve4(domain);
      } catch {
        // Ignore if CNAME-only
      }
      try {
        cnameRecords = await dns.resolveCname(domain);
      } catch {
        // Ignore if A-only
      }

      const expectedDomain = serverEnv.PRIMARY_DOMAIN.toLowerCase();
      const verified =
        aRecords.length > 0 ||
        cnameRecords.some((c) => c.toLowerCase().endsWith(expectedDomain));

      await db
        .update(tenants)
        .set({ customDomainVerified: verified })
        .where(eq(tenants.id, req.tenant!.id));

      await invalidateTenantHostCache(req.tenant!.slug, domain);

      return res.json({
        ok: true,
        data: { domain, verified, aRecords, cnameRecords },
      });
    } catch (err) {
      console.error("[Domains] Verify failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "DNS verification check failed." },
      });
    }
  }
);

// DELETE /api/v1/domains
router.delete(
  "/domains",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const oldDomain = req.tenant!.customDomain;
      await db
        .update(tenants)
        .set({ customDomain: null, customDomainVerified: false })
        .where(eq(tenants.id, req.tenant!.id));

      await invalidateTenantHostCache(req.tenant!.slug, oldDomain);
      return res.json({ ok: true, data: { removed: true } });
    } catch (err) {
      console.error("[Domains] Remove failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to detach custom domain." },
      });
    }
  }
);

// GET /api/internal/domains/tls-ask?domain=... (Called by Caddy On-Demand TLS)
export async function handleCaddyTlsAsk(req: any, res: any) {
  try {
    const rawDomain = String(req.query.domain || "").trim().toLowerCase();
    if (!rawDomain) return res.status(400).send("missing domain");

    const primary = serverEnv.PRIMARY_DOMAIN.toLowerCase();
    if (
      rawDomain === primary ||
      rawDomain === `www.${primary}` ||
      rawDomain === `app.${primary}` ||
      rawDomain === `docs.${primary}` ||
      rawDomain === `demo.${primary}`
    ) {
      return res.status(200).send("ok");
    }

    const db = getMysqlDb();

    if (rawDomain.endsWith(`.${primary}`)) {
      const sub = rawDomain.slice(0, -(primary.length + 1));
      const rows = await db
        .select({ id: tenants.id })
        .from(tenants)
        .where(eq(tenants.slug, sub))
        .limit(1);
      return rows.length > 0 ? res.status(200).send("ok") : res.status(403).send("unknown subdomain");
    }

    const rows = await db
      .select({ id: tenants.id })
      .from(tenants)
      .where(and(eq(tenants.customDomain, rawDomain), eq(tenants.customDomainVerified, true)))
      .limit(1);

    return rows.length > 0 ? res.status(200).send("ok") : res.status(403).send("domain not verified");
  } catch (err) {
    console.error("[Caddy TLS Ask] Error:", err);
    return res.status(500).send("error");
  }
}

export default router;
