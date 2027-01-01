import { Router } from "express";
import { z } from "zod";
import { eq, and, isNull } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import { users, refreshTokens, tenants, verificationTokens } from "../../db/schema/index.js";
import {
  generateId,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "../../services/crypto.js";
import {
  issueAndSendVerificationEmail,
  resolveRequestOrigin,
  sendOperatorWelcomeEmail,
} from "../../services/registrationEmails.js";
import {
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_TTL_MS,
  clearRefreshCookie,
  requireAuth,
  requireRole,
  setRefreshCookie,
  signAccessToken,
  verifyCookieCsrf,
  type UserRole,
} from "../../middleware/auth.js";

const router = Router();

const registerSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
  displayName: z.string().trim().min(2).max(180),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
});

const impersonateSchema = z.object({
  tenantId: z.string().min(2).max(64),
});

async function issueSessionTokens(
  userRow: typeof users.$inferSelect,
  req: any,
  res: any,
  familyIdOverride?: string,
  impersonatedBy?: string | null,
  overrideTenantId?: string | null
) {
  const db = getMysqlDb();
  const rawRefresh = generateOpaqueToken(40);
  const tokenHash = hashToken(rawRefresh);
  const familyId = familyIdOverride || generateId("fam");
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

  await db.insert(refreshTokens).values({
    id: generateId("rtk"),
    userId: userRow.id,
    tokenHash,
    familyId,
    expiresAt,
    ipAddress: req.ip || null,
    userAgent: String(req.headers["user-agent"] || "").slice(0, 500),
  });

  const accessToken = signAccessToken({
    sub: userRow.id,
    email: userRow.email,
    role: userRow.role as UserRole,
    tenantId: overrideTenantId !== undefined ? overrideTenantId : userRow.tenantId,
    emailVerified: userRow.emailVerified,
    impersonatedBy: impersonatedBy ?? null,
  });

  setRefreshCookie(res, rawRefresh);
  return accessToken;
}

function serializeUser(row: typeof users.$inferSelect) {
  return {
    id: row.id,
    tenantId: row.tenantId,
    email: row.email,
    displayName: row.displayName,
    photoUrl: row.photoUrl,
    role: row.role,
    status: row.status,
    emailVerified: row.emailVerified,
    permissions: row.permissionsJson ?? null,
    commissionRate: row.commissionRate ? Number(row.commissionRate) : null,
    discountRate: row.discountRate ? Number(row.discountRate) : null,
    companyName: row.companyName,
    phoneNumber: row.phoneNumber,
    country: row.country,
  };
}

// POST /api/v1/auth/register
router.post("/register", async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid registration input.",
          details: parsed.error.flatten().fieldErrors,
        },
      });
    }

    const db = getMysqlDb();
    const email = parsed.data.email.toLowerCase();
    const tenantId = req.tenant?.id ?? null;

    const existing = await db
      .select({ id: users.id })
      .from(users)
      .where(
        tenantId
          ? and(eq(users.tenantId, tenantId), eq(users.email, email))
          : and(isNull(users.tenantId), eq(users.email, email))
      )
      .limit(1);

    if (existing.length > 0) {
      return res.status(409).json({
        ok: false,
        error: { code: "EMAIL_EXISTS", message: "An account with this email already exists." },
      });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const id = generateId("usr");

    await db.insert(users).values({
      id,
      tenantId,
      email,
      passwordHash,
      emailVerified: false,
      displayName: parsed.data.displayName,
      role: "customer",
      status: "active",
    });

    const createdRows = await db.select().from(users).where(eq(users.id, id)).limit(1);
    const userRow = createdRows[0];
    const accessToken = await issueSessionTokens(userRow, req, res);

    // Send branded welcome & verification emails via global configured provider (Resend, Mailjet, etc.)
    const origin = resolveRequestOrigin(req);
    void Promise.allSettled([
      sendOperatorWelcomeEmail({ email, name: parsed.data.displayName }),
      issueAndSendVerificationEmail({ userId: userRow.id, email, origin }),
    ]);

    return res.status(201).json({
      ok: true,
      data: { accessToken, user: serializeUser(userRow) },
    });
  } catch (err) {
    console.error("[Auth] Register failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to create account." },
    });
  }
});

// POST /api/v1/auth/verify-email
router.post("/verify-email", async (req, res) => {
  try {
    const schema = z.object({
      token: z.string().trim().min(16).max(256),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid verification token." },
      });
    }

    const db = getMysqlDb();
    const tokenHash = hashToken(parsed.data.token);
    const rows = await db
      .select()
      .from(verificationTokens)
      .where(
        and(
          eq(verificationTokens.tokenHash, tokenHash),
          eq(verificationTokens.purpose, "email_verify")
        )
      )
      .limit(1);

    const tokenRow = rows[0];
    if (!tokenRow) {
      return res.status(400).json({
        ok: false,
        error: { code: "INVALID_TOKEN", message: "This verification link is invalid. Please request a new one." },
      });
    }

    if (tokenRow.consumedAt) {
      return res.status(400).json({
        ok: false,
        error: { code: "TOKEN_USED", message: "This verification link has already been used." },
      });
    }

    if (tokenRow.expiresAt < new Date()) {
      return res.status(400).json({
        ok: false,
        error: { code: "TOKEN_EXPIRED", message: "This verification link has expired. Please request a new one." },
      });
    }

    await db.transaction(async (tx) => {
      await tx
        .update(verificationTokens)
        .set({ consumedAt: new Date() })
        .where(eq(verificationTokens.id, tokenRow.id));

      if (tokenRow.userId) {
        await tx
          .update(users)
          .set({ emailVerified: true })
          .where(eq(users.id, tokenRow.userId));
      } else {
        await tx
          .update(users)
          .set({ emailVerified: true })
          .where(eq(users.email, tokenRow.email));
      }
    });

    return res.json({
      ok: true,
      data: { verified: true, email: tokenRow.email },
    });
  } catch (err) {
    console.error("[Auth] Verify email failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to verify email address." },
    });
  }
});

// POST /api/v1/auth/resend-verification
router.post("/resend-verification", requireAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db.select().from(users).where(eq(users.id, req.authUser!.sub)).limit(1);
    const userRow = rows[0];
    if (!userRow) {
      return res.status(404).json({
        ok: false,
        error: { code: "NOT_FOUND", message: "User account not found." },
      });
    }
    if (userRow.emailVerified) {
      return res.json({
        ok: true,
        data: { sent: false, alreadyVerified: true },
      });
    }

    const origin = resolveRequestOrigin(req);
    const outcome = await issueAndSendVerificationEmail({
      userId: userRow.id,
      email: userRow.email,
      origin,
    });

    if (!outcome.sent) {
      return res.status(400).json({
        ok: false,
        error: { code: "EMAIL_SEND_FAILED", message: outcome.error || "Unable to send verification email." },
      });
    }

    return res.json({
      ok: true,
      data: { sent: true },
    });
  } catch (err) {
    console.error("[Auth] Resend verification failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to resend verification email." },
    });
  }
});

// POST /api/v1/auth/login
router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Email and password are required." },
      });
    }

    const db = getMysqlDb();
    const email = parsed.data.email.toLowerCase();
    const tenantId = req.tenant?.id ?? null;

    // Look up tenant-scoped user first, then fall back to platform superadmin
    let matchedRows = await db
      .select()
      .from(users)
      .where(
        tenantId
          ? and(eq(users.tenantId, tenantId), eq(users.email, email))
          : and(isNull(users.tenantId), eq(users.email, email))
      )
      .limit(1);

    if (matchedRows.length === 0 && tenantId) {
      matchedRows = await db
        .select()
        .from(users)
        .where(and(isNull(users.tenantId), eq(users.email, email), eq(users.role, "superadmin")))
        .limit(1);
    }

    const userRow = matchedRows[0];
    if (!userRow || !(await verifyPassword(parsed.data.password, userRow.passwordHash))) {
      return res.status(401).json({
        ok: false,
        error: { code: "INVALID_CREDENTIALS", message: "Invalid email or password." },
      });
    }

    if (userRow.status === "suspended") {
      return res.status(403).json({
        ok: false,
        error: { code: "ACCOUNT_SUSPENDED", message: "This account has been suspended." },
      });
    }

    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, userRow.id));
    const accessToken = await issueSessionTokens(userRow, req, res);

    return res.json({
      ok: true,
      data: { accessToken, user: serializeUser(userRow) },
    });
  } catch (err) {
    console.error("[Auth] Login failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to complete sign-in." },
    });
  }
});

// POST /api/v1/auth/refresh (with token rotation + reuse detection)
router.post("/refresh", verifyCookieCsrf, async (req, res) => {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
    if (!rawRefresh || typeof rawRefresh !== "string") {
      return res.status(401).json({
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Missing refresh session." },
      });
    }

    const db = getMysqlDb();
    const tokenHash = hashToken(rawRefresh);
    const rows = await db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.tokenHash, tokenHash))
      .limit(1);

    const tokenRow = rows[0];
    if (!tokenRow) {
      clearRefreshCookie(res);
      return res.status(401).json({
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Refresh session not found." },
      });
    }

    // Reuse detection: revoke entire token family immediately if a revoked token is replayed
    if (tokenRow.revokedAt) {
      await db
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(eq(refreshTokens.familyId, tokenRow.familyId));
      clearRefreshCookie(res);
      return res.status(401).json({
        ok: false,
        error: { code: "SESSION_REVOKED", message: "Session invalidated due to token reuse." },
      });
    }

    if (tokenRow.expiresAt < new Date()) {
      clearRefreshCookie(res);
      return res.status(401).json({
        ok: false,
        error: { code: "SESSION_EXPIRED", message: "Session has expired. Please sign in again." },
      });
    }

    const userRows = await db.select().from(users).where(eq(users.id, tokenRow.userId)).limit(1);
    const userRow = userRows[0];
    if (!userRow || userRow.status === "suspended") {
      clearRefreshCookie(res);
      return res.status(401).json({
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Account unavailable." },
      });
    }

    // Mark current refresh token revoked and rotate within same family
    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, tokenRow.id));

    const accessToken = await issueSessionTokens(userRow, req, res, tokenRow.familyId);
    return res.json({
      ok: true,
      data: { accessToken, user: serializeUser(userRow) },
    });
  } catch (err) {
    console.error("[Auth] Refresh failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to refresh session." },
    });
  }
});

// POST /api/v1/auth/logout
router.post("/logout", verifyCookieCsrf, async (req, res) => {
  try {
    const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME];
    if (rawRefresh && typeof rawRefresh === "string") {
      const db = getMysqlDb();
      const tokenHash = hashToken(rawRefresh);
      const rows = await db
        .select({ familyId: refreshTokens.familyId })
        .from(refreshTokens)
        .where(eq(refreshTokens.tokenHash, tokenHash))
        .limit(1);
      if (rows[0]) {
        await db
          .update(refreshTokens)
          .set({ revokedAt: new Date() })
          .where(eq(refreshTokens.familyId, rows[0].familyId));
      }
    }
    clearRefreshCookie(res);
    return res.json({ ok: true, data: { loggedOut: true } });
  } catch (err) {
    console.error("[Auth] Logout failed:", err);
    clearRefreshCookie(res);
    return res.json({ ok: true, data: { loggedOut: true } });
  }
});

// GET /api/v1/auth/me
router.get("/me", requireAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db.select().from(users).where(eq(users.id, req.authUser!.sub)).limit(1);
    const userRow = rows[0];
    if (!userRow) {
      return res.status(404).json({
        ok: false,
        error: { code: "NOT_FOUND", message: "User profile not found." },
      });
    }
    return res.json({
      ok: true,
      data: {
        user: serializeUser(userRow),
        impersonatedBy: req.authUser?.impersonatedBy ?? null,
        tenant: req.tenant ?? null,
      },
    });
  } catch (err) {
    console.error("[Auth] /me failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load profile." },
    });
  }
});

// POST /api/v1/auth/impersonate (SuperAdmin only)
router.post("/impersonate", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const parsed = impersonateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Valid tenantId is required." },
      });
    }

    const db = getMysqlDb();
    const tenantRows = await db
      .select()
      .from(tenants)
      .where(eq(tenants.id, parsed.data.tenantId))
      .limit(1);
    const targetTenant = tenantRows[0];
    if (!targetTenant) {
      return res.status(404).json({
        ok: false,
        error: { code: "TENANT_NOT_FOUND", message: "Target workspace does not exist." },
      });
    }

    const accessToken = signAccessToken({
      sub: req.authUser!.sub,
      email: req.authUser!.email,
      role: "superadmin",
      tenantId: targetTenant.id,
      emailVerified: true,
      impersonatedBy: req.authUser!.sub,
    });

    return res.json({
      ok: true,
      data: {
        accessToken,
        tenant: {
          id: targetTenant.id,
          companyName: targetTenant.companyName,
          slug: targetTenant.slug,
        },
      },
    });
  } catch (err) {
    console.error("[Auth] Impersonation failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to start impersonation session." },
    });
  }
});

export default router;
