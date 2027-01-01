import { Router } from "express";
import { z } from "zod";
import { and, desc, eq, sql } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import {
  aiFaqs,
  aiTips,
  analyticsPageviews,
  appsumoCodes,
  billingPlans,
  blogPosts,
  bookings,
  globalSettings,
  guides,
  inquiries,
  pages,
  popups,
  proposals,
  reviews,
  supportTicketMessages,
  supportTickets,
  tenants,
  users,
} from "../../db/schema/index.js";
import {
  decryptSecretJson,
  encryptSecretJson,
  generateId,
  hashPassword,
} from "../../services/crypto.js";
import {
  sendEmail,
  sendPaymentDueEmail,
  sendPaymentSuccessEmail,
  sendVerificationEmail,
  sendWelcomeEmail,
} from "../../../services/mailjetService.js";
import { normalizeCreemProductId } from "../../../services/creemService.js";
import {
  optionalAuth,
  requireAuth,
  requirePermission,
  requireRole,
  requireTenantMatch,
} from "../../middleware/auth.js";
import { requireTenantContext } from "../../middleware/tenantResolver.js";

const router = Router();

/* ============================================================================
 * 1. REVIEWS (Public Approved + Moderation)
 * ========================================================================== */

const submitReviewSchema = z.object({
  tourId: z.string().max(64).optional().nullable(),
  userName: z.string().min(2).max(180),
  nationality: z.string().max(100).optional(),
  tourDate: z.string().max(32).optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  comment: z.string().min(3).max(4000),
  imagesJson: z.array(z.string().url()).max(8).optional(),
});

router.get("/reviews", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const isAdminOrStaff =
      req.authUser &&
      (req.authUser.role === "superadmin" ||
        (req.authUser.tenantId === req.tenant!.id &&
          ["admin", "staff"].includes(req.authUser.role)));

    const tourId = typeof req.query.tourId === "string" ? req.query.tourId : undefined;
    const conditions = [eq(reviews.tenantId, req.tenant!.id)];
    if (!isAdminOrStaff) conditions.push(eq(reviews.status, "approved"));
    if (tourId) conditions.push(eq(reviews.tourId, tourId));

    const rows = await db
      .select()
      .from(reviews)
      .where(and(...conditions))
      .orderBy(desc(reviews.createdAt))
      .limit(200);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[Reviews] list error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load reviews." } });
  }
});

router.post("/reviews", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const parsed = submitReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid review submission." } });
    }
    const db = getMysqlDb();
    const id = generateId("rev");
    await db.insert(reviews).values({
      id,
      tenantId: req.tenant!.id,
      tourId: parsed.data.tourId ?? null,
      userId: req.authUser?.sub ?? null,
      userName: parsed.data.userName,
      nationality: parsed.data.nationality ?? null,
      tourDate: parsed.data.tourDate ?? null,
      rating: parsed.data.rating,
      title: parsed.data.title ?? null,
      comment: parsed.data.comment,
      imagesJson: parsed.data.imagesJson ?? [],
      status: "pending", // Always moderated
    });
    return res.status(201).json({ ok: true, data: { id, status: "pending" } });
  } catch (err) {
    console.error("[Reviews] create error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to submit review." } });
  }
});

router.patch(
  "/reviews/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const schema = z.object({
        status: z.enum(["pending", "approved", "rejected"]).optional(),
        isVerified: z.boolean().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid review update." } });
      }
      const db = getMysqlDb();
      await db
        .update(reviews)
        .set(parsed.data)
        .where(and(eq(reviews.id, req.params.id), eq(reviews.tenantId, req.tenant!.id)));
      return res.json({ ok: true, data: { updated: true } });
    } catch (err) {
      console.error("[Reviews] update error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update review." } });
    }
  }
);

router.delete(
  "/reviews/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      await db
        .delete(reviews)
        .where(and(eq(reviews.id, req.params.id), eq(reviews.tenantId, req.tenant!.id)));
      return res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      console.error("[Reviews] delete error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete review." } });
    }
  }
);

/* ============================================================================
 * 2. CMS: PAGES, BLOG POSTS, POPUPS, AI FAQS & AI TIPS
 * ========================================================================== */

router.get("/cms/pages", requireTenantContext, async (req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(pages)
      .where(eq(pages.tenantId, req.tenant!.id))
      .orderBy(desc(pages.updatedAt));
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[CMS] list pages error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load pages." } });
  }
});

router.put(
  "/cms/pages/:slug",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("websiteBuilder"),
  async (req, res) => {
    try {
      const schema = z.object({
        title: z.string().min(1).max(255),
        content: z.string().optional().nullable(),
        isLandingPage: z.boolean().default(false),
        sectionsJson: z.array(z.unknown()).optional(),
        seoJson: z.record(z.string(), z.unknown()).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid page payload." } });
      }
      const slug = req.params.slug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, "-");
      const db = getMysqlDb();
      const existing = await db
        .select()
        .from(pages)
        .where(and(eq(pages.tenantId, req.tenant!.id), eq(pages.slug, slug)))
        .limit(1);

      if (existing[0]) {
        await db
          .update(pages)
          .set(parsed.data)
          .where(and(eq(pages.id, existing[0].id), eq(pages.tenantId, req.tenant!.id)));
      } else {
        await db.insert(pages).values({
          id: generateId("pg"),
          tenantId: req.tenant!.id,
          slug,
          ...parsed.data,
        });
      }
      const saved = await db
        .select()
        .from(pages)
        .where(and(eq(pages.tenantId, req.tenant!.id), eq(pages.slug, slug)))
        .limit(1);
      return res.json({ ok: true, data: saved[0] });
    } catch (err) {
      console.error("[CMS] save page error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to save page." } });
    }
  }
);

router.get("/cms/blog", optionalAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const isSaas = req.query.saas === "true" || !req.tenant;
    const isAdminOrStaff =
      req.authUser &&
      (req.authUser.role === "superadmin" ||
        (req.tenant &&
          req.authUser.tenantId === req.tenant.id &&
          ["admin", "staff"].includes(req.authUser.role)));

    const conditions = isSaas
      ? [eq(blogPosts.isSaas, true)]
      : [eq(blogPosts.tenantId, req.tenant!.id), eq(blogPosts.isSaas, false)];

    if (!isAdminOrStaff) {
      conditions.push(eq(blogPosts.status, "published"));
    }

    const rows = await db
      .select()
      .from(blogPosts)
      .where(and(...conditions))
      .orderBy(desc(blogPosts.createdAt))
      .limit(100);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[CMS] list blog error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load blog posts." } });
  }
});

router.post(
  "/cms/blog",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const schema = z.object({
        slug: z.string().min(2).max(200),
        title: z.string().min(2).max(255),
        excerpt: z.string().max(1000).optional(),
        content: z.string().min(1),
        featuredImage: z.string().max(500).optional(),
        category: z.string().max(100).optional(),
        tagsJson: z.array(z.string()).optional(),
        author: z.string().max(120).optional(),
        status: z.enum(["draft", "published"]).default("draft"),
        seoJson: z.record(z.string(), z.unknown()).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid blog post payload." } });
      }
      const db = getMysqlDb();
      const id = generateId("post");
      await db.insert(blogPosts).values({
        id,
        tenantId: req.tenant!.id,
        isSaas: false,
        ...parsed.data,
        publishedAt: parsed.data.status === "published" ? new Date() : null,
      });
      const created = await db.select().from(blogPosts).where(eq(blogPosts.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err) {
      console.error("[CMS] create blog error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create blog post." } });
    }
  }
);

router.get("/cms/popups", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const isAdmin =
      req.authUser &&
      (req.authUser.role === "superadmin" ||
        (req.authUser.tenantId === req.tenant!.id && ["admin", "staff"].includes(req.authUser.role)));
    const conditions = [eq(popups.tenantId, req.tenant!.id)];
    if (!isAdmin) conditions.push(eq(popups.isActive, true));
    const rows = await db.select().from(popups).where(and(...conditions));
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[CMS] list popups error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load popups." } });
  }
});

router.get("/cms/ai-knowledge", requireTenantContext, async (req, res) => {
  try {
    const db = getMysqlDb();
    const [faqs, tips] = await Promise.all([
      db.select().from(aiFaqs).where(and(eq(aiFaqs.tenantId, req.tenant!.id), eq(aiFaqs.isPublished, true))),
      db.select().from(aiTips).where(and(eq(aiTips.tenantId, req.tenant!.id), eq(aiTips.isPublished, true))),
    ]);
    return res.json({ ok: true, data: { faqs, tips } });
  } catch (err) {
    console.error("[CMS] ai-knowledge error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load knowledge base." } });
  }
});

/* ============================================================================
 * 3. CRM: INQUIRIES, PROPOSALS & SUPPORT TICKETS
 * ========================================================================== */

router.post("/inquiries", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const schema = z.object({
      userName: z.string().min(2).max(180),
      userEmail: z.string().email().max(255),
      userPhone: z.string().max(64).optional(),
      planTitle: z.string().max(255).default(""),
      summary: z.string().max(4000).optional(),
      itineraryJson: z.record(z.string(), z.unknown()).optional(),
      formDataJson: z.record(z.string(), z.unknown()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid inquiry payload." } });
    }
    const db = getMysqlDb();
    const id = generateId("inq");
    await db.insert(inquiries).values({
      id,
      tenantId: req.tenant!.id,
      userId: req.authUser?.sub ?? null,
      ...parsed.data,
      status: "new",
    });
    return res.status(201).json({ ok: true, data: { id } });
  } catch (err) {
    console.error("[CRM] inquiry create error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to submit inquiry." } });
  }
});

router.get(
  "/inquiries",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(inquiries)
        .where(eq(inquiries.tenantId, req.tenant!.id))
        .orderBy(desc(inquiries.createdAt))
        .limit(200);
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[CRM] inquiry list error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load inquiries." } });
    }
  }
);

router.get("/proposals/:id", requireTenantContext, async (req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(proposals)
      .where(and(eq(proposals.id, req.params.id), eq(proposals.tenantId, req.tenant!.id)))
      .limit(1);
    if (!rows[0]) {
      return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Proposal not found." } });
    }
    return res.json({ ok: true, data: rows[0] });
  } catch (err) {
    console.error("[CRM] proposal get error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load proposal." } });
  }
});

router.post(
  "/proposals",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const schema = z.object({
        inquiryId: z.string().max(64).optional().nullable(),
        title: z.string().min(2).max(255),
        customerJson: z.record(z.string(), z.unknown()),
        contentJson: z.record(z.string(), z.unknown()),
        status: z.enum(["draft", "sent", "accepted", "declined"]).default("draft"),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid proposal payload." } });
      }
      const db = getMysqlDb();
      const id = generateId("prop");
      await db.insert(proposals).values({
        id,
        tenantId: req.tenant!.id,
        ...parsed.data,
      });
      const created = await db.select().from(proposals).where(eq(proposals.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err) {
      console.error("[CRM] proposal create error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create proposal." } });
    }
  }
);

router.get("/tickets", requireTenantContext, requireAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const isAdminOrStaff =
      req.authUser!.role === "superadmin" ||
      (req.authUser!.tenantId === req.tenant!.id &&
        ["admin", "staff"].includes(req.authUser!.role));

    const whereClause = isAdminOrStaff
      ? eq(supportTickets.tenantId, req.tenant!.id)
      : and(eq(supportTickets.tenantId, req.tenant!.id), eq(supportTickets.userId, req.authUser!.sub));

    const rows = await db
      .select()
      .from(supportTickets)
      .where(whereClause)
      .orderBy(desc(supportTickets.updatedAt))
      .limit(100);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[Tickets] list error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load tickets." } });
  }
});

router.post("/tickets", requireTenantContext, requireAuth, async (req, res) => {
  try {
    const schema = z.object({
      subject: z.string().min(3).max(255),
      category: z.string().max(64).default("General Inquiry"),
      body: z.string().min(2).max(5000),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid support ticket." } });
    }

    const db = getMysqlDb();
    const ticketId = generateId("tkt");
    await db.transaction(async (tx) => {
      await tx.insert(supportTickets).values({
        id: ticketId,
        tenantId: req.tenant!.id,
        userId: req.authUser!.sub,
        userName: req.authUser!.displayName,
        userEmail: req.authUser!.email,
        subject: parsed.data.subject,
        category: parsed.data.category,
        status: "open",
      });
      await tx.insert(supportTicketMessages).values({
        id: generateId("tmsg"),
        ticketId,
        senderId: req.authUser!.sub,
        senderName: req.authUser!.displayName,
        senderRole: ["admin", "staff", "superadmin"].includes(req.authUser!.role) ? "admin" : "customer",
        body: parsed.data.body,
      });
    });

    return res.status(201).json({ ok: true, data: { id: ticketId } });
  } catch (err) {
    console.error("[Tickets] create error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create ticket." } });
  }
});

/* ============================================================================
 * 4. STAFF, GUIDES & ANALYTICS (Tenant Admin)
 * ========================================================================== */

router.get(
  "/staff",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select({
          id: users.id,
          email: users.email,
          displayName: users.displayName,
          role: users.role,
          status: users.status,
          permissionsJson: users.permissionsJson,
          discountRate: users.discountRate,
          commissionRate: users.commissionRate,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.tenantId, req.tenant!.id))
        .orderBy(desc(users.createdAt));
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Staff] list error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load team members." } });
    }
  }
);

router.post(
  "/staff",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      // Strictly disallow creating superadmin from tenant admin route
      const schema = z.object({
        email: z.string().email().max(255),
        displayName: z.string().min(2).max(160),
        password: z.string().min(8).max(128),
        role: z.enum(["admin", "staff", "supplier", "agent"]),
        permissionsJson: z.record(z.string(), z.boolean()).optional(),
        discountRate: z.number().min(0).max(100).optional(),
        commissionRate: z.number().min(0).max(100).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid staff member payload." } });
      }
      const d = parsed.data;
      const db = getMysqlDb();
      const id = generateId("usr");
      const passwordHash = await hashPassword(d.password);
      await db.insert(users).values({
        id,
        tenantId: req.tenant!.id,
        email: d.email.trim().toLowerCase(),
        passwordHash,
        displayName: d.displayName.trim(),
        role: d.role,
        status: "active",
        emailVerified: true,
        permissionsJson: d.permissionsJson ?? null,
        discountRate: d.discountRate !== undefined ? d.discountRate.toFixed(2) : null,
        commissionRate: d.commissionRate !== undefined ? d.commissionRate.toFixed(2) : null,
      });

      return res.status(201).json({
        ok: true,
        data: { id, email: d.email.trim().toLowerCase(), displayName: d.displayName, role: d.role },
      });
    } catch (err: any) {
      if (err?.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ ok: false, error: { code: "CONFLICT", message: "A user with this email already exists." } });
      }
      console.error("[Staff] create error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create team member." } });
    }
  }
);

router.get(
  "/guides",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db.select().from(guides).where(eq(guides.tenantId, req.tenant!.id));
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Guides] list error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load guides." } });
    }
  }
);

router.post(
  "/guides",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const schema = z.object({
        name: z.string().min(2).max(180),
        whatsapp: z.string().min(3).max(64),
        isActive: z.boolean().default(true),
        supplierId: z.string().max(64).optional().nullable(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid guide payload." } });
      }
      const db = getMysqlDb();
      const id = generateId("gde");
      await db.insert(guides).values({
        id,
        tenantId: req.tenant!.id,
        name: parsed.data.name,
        whatsapp: parsed.data.whatsapp,
        isActive: parsed.data.isActive,
        supplierId: parsed.data.supplierId ?? null,
      });
      const created = await db.select().from(guides).where(eq(guides.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err) {
      console.error("[Guides] create error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create guide." } });
    }
  }
);

router.post("/analytics/pageview", requireTenantContext, async (req, res) => {
  try {
    const schema = z.object({
      path: z.string().min(1).max(500),
      referrer: z.string().max(500).optional(),
      sessionId: z.string().min(2).max(100),
      keywords: z.string().max(255).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid pageview." } });
    }
    const db = getMysqlDb();
    await db.insert(analyticsPageviews).values({
      tenantId: req.tenant!.id,
      path: parsed.data.path,
      referrer: parsed.data.referrer ?? null,
      sessionId: parsed.data.sessionId,
      userAgent: String(req.headers["user-agent"] || "").slice(0, 500),
      keywords: parsed.data.keywords ?? null,
    });
    return res.status(202).json({ ok: true, data: { recorded: true } });
  } catch {
    return res.status(202).json({ ok: true, data: { recorded: false } });
  }
});

router.get(
  "/analytics/summary",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const [bookingAgg, pageviewAgg] = await Promise.all([
        db
          .select({
            totalBookings: sql<number>`COUNT(*)`,
            confirmedBookings: sql<number>`SUM(CASE WHEN ${bookings.status} IN ('confirmed', 'completed') THEN 1 ELSE 0 END)`,
            grossRevenue: sql<number>`COALESCE(SUM(CASE WHEN ${bookings.paymentStatus} = 'paid' THEN ${bookings.totalAmount} ELSE 0 END), 0)`,
          })
          .from(bookings)
          .where(eq(bookings.tenantId, req.tenant!.id)),
        db
          .select({
            totalPageviews: sql<number>`COUNT(*)`,
          })
          .from(analyticsPageviews)
          .where(eq(analyticsPageviews.tenantId, req.tenant!.id)),
      ]);

      return res.json({
        ok: true,
        data: {
          totalBookings: Number(bookingAgg[0]?.totalBookings || 0),
          confirmedBookings: Number(bookingAgg[0]?.confirmedBookings || 0),
          grossRevenue: Number(bookingAgg[0]?.grossRevenue || 0),
          totalPageviews: Number(pageviewAgg[0]?.totalPageviews || 0),
        },
      });
    } catch (err) {
      console.error("[Analytics] summary error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load analytics summary." } });
    }
  }
);

/* ============================================================================
 * 5. SUPERADMIN PLATFORM MANAGEMENT (Strictly SuperAdmin Only)
 * ========================================================================== */

router.get("/superadmin/stats", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const [tenantCount, userCount, bookingStats] = await Promise.all([
      db.select({ count: sql<number>`COUNT(*)` }).from(tenants),
      db.select({ count: sql<number>`COUNT(*)` }).from(users),
      db
        .select({
          count: sql<number>`COUNT(*)`,
          revenue: sql<number>`COALESCE(SUM(CASE WHEN ${bookings.paymentStatus} = 'paid' THEN ${bookings.totalAmount} ELSE 0 END), 0)`,
        })
        .from(bookings),
    ]);

    return res.json({
      ok: true,
      data: {
        totalTenants: Number(tenantCount[0]?.count || 0),
        totalUsers: Number(userCount[0]?.count || 0),
        totalBookings: Number(bookingStats[0]?.count || 0),
        totalPlatformGmv: Number(bookingStats[0]?.revenue || 0),
      },
    });
  } catch (err) {
    console.error("[SuperAdmin] stats error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load platform stats." } });
  }
});

router.get("/superadmin/tenants", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db.select().from(tenants).orderBy(desc(tenants.createdAt)).limit(500);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[SuperAdmin] tenants list error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load tenants." } });
  }
});

router.patch("/superadmin/tenants/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const schema = z.object({
      status: z.enum(["active", "suspended", "trial", "pending", "inactive"]).optional(),
      plan: z.string().max(40).optional(),
      maxTours: z.number().int().positive().optional(),
      maxStaff: z.number().int().positive().optional(),
      customDomain: z.string().max(255).nullable().optional(),
      customDomainVerified: z.boolean().optional(),
      enabledPluginsJson: z.array(z.string()).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid tenant update." } });
    }
    const db = getMysqlDb();
    await db.update(tenants).set(parsed.data).where(eq(tenants.id, req.params.id));
    const updated = await db.select().from(tenants).where(eq(tenants.id, req.params.id)).limit(1);
    return res.json({ ok: true, data: updated[0] });
  } catch (err) {
    console.error("[SuperAdmin] update tenant error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update tenant." } });
  }
});

router.delete("/superadmin/tenants/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const tenantId = req.params.id;
    const db = getMysqlDb();
    await db.transaction(async (tx) => {
      // Remove non-superadmin users belonging to this tenant; detach any superadmin reference safely
      await tx
        .delete(users)
        .where(and(eq(users.tenantId, tenantId), sql`${users.role} != 'superadmin'`));
      await tx.delete(tenants).where(eq(tenants.id, tenantId));
    });
    return res.json({ ok: true, data: { deleted: true } });
  } catch (err) {
    console.error("[SuperAdmin] delete tenant error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete tenant." } });
  }
});

/* ---- Billing Plans (Public Read + SuperAdmin CRUD) ---- */

type BillingPlanMetaMap = Record<
  string,
  {
    slug?: string;
    interval?: string;
    productId?: string;
    creemProductId?: string;
    createdAt?: string;
  }
>;

async function loadBillingPlanMeta(db: ReturnType<typeof getMysqlDb>): Promise<BillingPlanMetaMap> {
  const rows = await db
    .select()
    .from(globalSettings)
    .where(eq(globalSettings.key, "billing_plan_meta"))
    .limit(1);
  const val = rows[0]?.valueJson;
  return val && typeof val === "object" ? (val as BillingPlanMetaMap) : {};
}

async function saveBillingPlanMeta(
  db: ReturnType<typeof getMysqlDb>,
  meta: BillingPlanMetaMap
): Promise<void> {
  await db
    .insert(globalSettings)
    .values({ key: "billing_plan_meta", valueJson: meta as Record<string, unknown> })
    .onDuplicateKeyUpdate({ set: { valueJson: meta as Record<string, unknown> } });
}

function formatBillingPlanRow(
  row: typeof billingPlans.$inferSelect,
  metaMap: BillingPlanMetaMap
) {
  const meta = metaMap[row.id] || {};
  const interval = meta.interval || "monthly";
  const monthly = Number(row.monthlyPrice || 0);
  const annual = Number(row.annualPrice || 0);
  const lifetime = row.lifetimePrice != null ? Number(row.lifetimePrice) : 0;
  const price =
    interval === "lifetime"
      ? lifetime || monthly
      : interval === "yearly" || interval === "annual"
        ? annual || monthly
        : monthly;

  return {
    id: row.id,
    name: row.name,
    slug: meta.slug || row.id,
    interval,
    price,
    monthlyPrice: monthly,
    annualPrice: annual,
    lifetimePrice: row.lifetimePrice != null ? lifetime : null,
    currency: row.currency,
    productId: normalizeCreemProductId(meta.productId || meta.creemProductId || ""),
    creemProductId: normalizeCreemProductId(meta.creemProductId || meta.productId || ""),
    maxTours: Number(row.maxTours ?? 10),
    maxBookings: Number(row.maxBookingsPerMonth ?? 100),
    maxBookingsPerMonth: Number(row.maxBookingsPerMonth ?? 100),
    maxStaff: Number(row.maxStaff ?? 5),
    features: Array.isArray(row.featuresJson) ? row.featuresJson : [],
    featuresJson: Array.isArray(row.featuresJson) ? row.featuresJson : [],
    isActive: Boolean(row.isActive),
    sortOrder: Number(row.sortOrder ?? 0),
    createdAt: meta.createdAt || row.updatedAt,
    updatedAt: row.updatedAt,
  };
}

const billingPlanInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z.string().trim().min(1).max(60).optional(),
  interval: z.enum(["monthly", "yearly", "annual", "lifetime"]).optional().default("monthly"),
  price: z.coerce.number().min(0).optional(),
  monthlyPrice: z.coerce.number().min(0).optional(),
  annualPrice: z.coerce.number().min(0).optional(),
  lifetimePrice: z.coerce.number().min(0).nullable().optional(),
  currency: z.string().trim().max(10).optional().default("USD"),
  productId: z.string().trim().max(120).optional(),
  creemProductId: z.string().trim().max(120).optional(),
  maxTours: z.coerce.number().int().min(0).optional().default(10),
  maxBookings: z.coerce.number().int().min(0).optional(),
  maxBookingsPerMonth: z.coerce.number().int().min(0).optional(),
  maxStaff: z.coerce.number().int().min(1).optional().default(5),
  features: z.array(z.string().max(200)).optional(),
  featuresJson: z.array(z.string().max(200)).optional(),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().optional().default(10),
});

router.get("/billing-plans", async (_req, res) => {
  try {
    const db = getMysqlDb();
    const [rows, meta] = await Promise.all([
      db.select().from(billingPlans),
      loadBillingPlanMeta(db),
    ]);
    rows.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return res.json({ ok: true, data: rows.map((r) => formatBillingPlanRow(r, meta)) });
  } catch (err) {
    console.error("[BillingPlans] public list error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load billing plans." } });
  }
});

router.get("/superadmin/plans", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const [rows, meta] = await Promise.all([
      db.select().from(billingPlans),
      loadBillingPlanMeta(db),
    ]);
    rows.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    return res.json({ ok: true, data: rows.map((r) => formatBillingPlanRow(r, meta)) });
  } catch (err) {
    console.error("[SuperAdmin] plans list error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load billing plans." } });
  }
});

router.post("/superadmin/billing-plans", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const parsed = billingPlanInputSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid billing plan payload." } });
    }
    const d = parsed.data;
    const db = getMysqlDb();
    const rawSlug = (d.slug || d.name)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 32) || `plan-${Date.now().toString(36)}`;

    // Ensure unique primary key within varchar(40)
    let id = rawSlug;
    const existingBySlug = await db.select({ id: billingPlans.id }).from(billingPlans).where(eq(billingPlans.id, id)).limit(1);
    if (existingBySlug.length > 0) {
      const withInterval = `${rawSlug.slice(0, 28)}-${d.interval.slice(0, 6)}`;
      const existingWithInterval = await db
        .select({ id: billingPlans.id })
        .from(billingPlans)
        .where(eq(billingPlans.id, withInterval))
        .limit(1);
      id = existingWithInterval.length > 0
        ? `${rawSlug.slice(0, 26)}-${Date.now().toString(36).slice(-6)}`
        : withInterval;
    }

    const numericPrice = Number(d.price ?? d.monthlyPrice ?? 0);
    const monthlyPrice =
      d.monthlyPrice !== undefined
        ? d.monthlyPrice
        : d.interval === "monthly"
          ? numericPrice
          : 0;
    const annualPrice =
      d.annualPrice !== undefined
        ? d.annualPrice
        : d.interval === "yearly" || d.interval === "annual"
          ? numericPrice
          : monthlyPrice * 10;
    const lifetimePrice =
      d.lifetimePrice !== undefined
        ? d.lifetimePrice
        : d.interval === "lifetime"
          ? numericPrice
          : null;
    const features = d.features ?? d.featuresJson ?? [];
    const maxBookings = d.maxBookings ?? d.maxBookingsPerMonth ?? 100;

    await db.insert(billingPlans).values({
      id,
      name: d.name,
      monthlyPrice: monthlyPrice.toFixed(2),
      annualPrice: annualPrice.toFixed(2),
      lifetimePrice: lifetimePrice != null ? lifetimePrice.toFixed(2) : null,
      currency: d.currency,
      maxTours: d.maxTours,
      maxBookingsPerMonth: maxBookings,
      maxStaff: d.maxStaff,
      featuresJson: features,
      isActive: d.isActive,
      sortOrder: d.sortOrder,
    });

    const meta = await loadBillingPlanMeta(db);
    const prodId = normalizeCreemProductId(d.productId || d.creemProductId || "");
    meta[id] = {
      slug: rawSlug,
      interval: d.interval,
      productId: prodId,
      creemProductId: prodId,
      createdAt: new Date().toISOString(),
    };
    await saveBillingPlanMeta(db, meta);

    const created = await db.select().from(billingPlans).where(eq(billingPlans.id, id)).limit(1);
    return res.status(201).json({ ok: true, data: formatBillingPlanRow(created[0], meta) });
  } catch (err) {
    console.error("[SuperAdmin] create billing plan error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create billing plan." } });
  }
});

router.patch("/superadmin/billing-plans/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const id = req.params.id.slice(0, 40);
    const parsed = billingPlanInputSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid billing plan update." } });
    }
    const d = parsed.data;
    const db = getMysqlDb();
    const existingRows = await db.select().from(billingPlans).where(eq(billingPlans.id, id)).limit(1);
    if (!existingRows[0]) {
      return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Billing plan not found." } });
    }

    const meta = await loadBillingPlanMeta(db);
    const currentMeta = meta[id] || {};
    const interval = d.interval ?? currentMeta.interval ?? "monthly";

    const patch: Record<string, unknown> = {};
    if (d.name !== undefined) patch.name = d.name;
    if (d.currency !== undefined) patch.currency = d.currency;
    if (d.maxTours !== undefined) patch.maxTours = d.maxTours;
    if (d.maxBookings !== undefined || d.maxBookingsPerMonth !== undefined) {
      patch.maxBookingsPerMonth = d.maxBookings ?? d.maxBookingsPerMonth;
    }
    if (d.maxStaff !== undefined) patch.maxStaff = d.maxStaff;
    if (d.features !== undefined || d.featuresJson !== undefined) {
      patch.featuresJson = d.features ?? d.featuresJson;
    }
    if (d.isActive !== undefined) patch.isActive = d.isActive;
    if (d.sortOrder !== undefined) patch.sortOrder = d.sortOrder;

    if (d.price !== undefined) {
      if (interval === "lifetime") {
        patch.lifetimePrice = d.price.toFixed(2);
      } else if (interval === "yearly" || interval === "annual") {
        patch.annualPrice = d.price.toFixed(2);
      } else {
        patch.monthlyPrice = d.price.toFixed(2);
      }
    }
    if (d.monthlyPrice !== undefined) patch.monthlyPrice = d.monthlyPrice.toFixed(2);
    if (d.annualPrice !== undefined) patch.annualPrice = d.annualPrice.toFixed(2);
    if (d.lifetimePrice !== undefined) {
      patch.lifetimePrice = d.lifetimePrice != null ? d.lifetimePrice.toFixed(2) : null;
    }

    if (Object.keys(patch).length > 0) {
      await db.update(billingPlans).set(patch).where(eq(billingPlans.id, id));
    }

    const prodId = normalizeCreemProductId(d.productId ?? d.creemProductId ?? currentMeta.productId ?? "");
    meta[id] = {
      ...currentMeta,
      slug: d.slug ? d.slug.toLowerCase().trim() : currentMeta.slug || id,
      interval,
      productId: prodId,
      creemProductId: prodId,
    };
    await saveBillingPlanMeta(db, meta);

    const updated = await db.select().from(billingPlans).where(eq(billingPlans.id, id)).limit(1);
    return res.json({ ok: true, data: formatBillingPlanRow(updated[0], meta) });
  } catch (err) {
    console.error("[SuperAdmin] update billing plan error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update billing plan." } });
  }
});

router.delete("/superadmin/billing-plans/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const id = req.params.id.slice(0, 40);
    const db = getMysqlDb();
    await db.delete(billingPlans).where(eq(billingPlans.id, id));
    const meta = await loadBillingPlanMeta(db);
    if (meta[id]) {
      delete meta[id];
      await saveBillingPlanMeta(db, meta);
    }
    return res.json({ ok: true, data: { deleted: true } });
  } catch (err) {
    console.error("[SuperAdmin] delete billing plan error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete billing plan." } });
  }
});

/* ---- Global Settings Read/Write (SuperAdmin) ---- */

function maskApiSecret(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.length <= 8) return "••••••••";
  const prefix = trimmed.slice(0, Math.min(4, trimmed.length - 4));
  const suffix = trimmed.slice(-4);
  return `${prefix}••••${suffix}`;
}

const GLOBAL_EMAIL_KEY = "communication_global";

const globalEmailConfigPutSchema = z.object({
  emailProvider: z.enum(["resend", "mailjet", "sendgrid", "brevo", "enginemailer", "none"]),
  senderEmail: z.string().trim().email().max(255),
  senderName: z.string().trim().min(1).max(180),
  apiKeyPublic: z.string().trim().max(500).optional(),
  apiKeyPrivate: z.string().trim().max(500).optional(),
});

const globalEmailTestPostSchema = z.object({
  toEmail: z.string().trim().email().max(255),
  template: z.enum(["test", "welcome", "verify", "invoice", "due"]).default("welcome"),
});

router.get("/superadmin/email-config", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(globalSettings)
      .where(eq(globalSettings.key, GLOBAL_EMAIL_KEY))
      .limit(1);

    const stored = (rows[0]?.valueJson || {}) as Record<string, unknown>;
    let rawKey = "";
    if (typeof stored.secretsEncrypted === "string" && stored.secretsEncrypted) {
      try {
        const decrypted = decryptSecretJson<{ emailApiKey?: string }>(stored.secretsEncrypted);
        rawKey = typeof decrypted?.emailApiKey === "string" ? decrypted.emailApiKey.trim() : "";
      } catch {
        rawKey = "";
      }
    }

    const emailProvider =
      typeof stored.emailProvider === "string" && stored.emailProvider
        ? stored.emailProvider
        : process.env.DEFAULT_EMAIL_PROVIDER || (process.env.RESEND_API_KEY ? "resend" : "mailjet");

    let apiKeyMasked = "";
    let hasApiKeyPrivate = false;
    if (rawKey) {
      if (rawKey.includes(":")) {
        const [pub, priv] = rawKey.split(":");
        apiKeyMasked = maskApiSecret(pub || "");
        hasApiKeyPrivate = Boolean(priv && priv.trim());
      } else {
        apiKeyMasked = maskApiSecret(rawKey);
      }
    }

    const envFallbackConfigured = Boolean(
      (process.env.RESEND_API_KEY || "").trim() ||
        (process.env.MJ_APIKEY_PUBLIC || process.env.MAILJET_API_KEY || "").trim() ||
        (process.env.SENDGRID_API_KEY || "").trim() ||
        (process.env.BREVO_API_KEY || "").trim() ||
        (process.env.ENGINEMAILER_API_KEY || "").trim()
    );

    return res.json({
      ok: true,
      data: {
        emailProvider,
        senderEmail:
          (typeof stored.senderEmail === "string" ? stored.senderEmail : "") ||
          process.env.SENDER_EMAIL ||
          "",
        senderName:
          (typeof stored.senderName === "string" ? stored.senderName : "") ||
          process.env.SENDER_NAME ||
          "Rezmatix",
        hasApiKey: Boolean(rawKey),
        apiKeyMasked,
        hasApiKeyPrivate,
        envFallbackConfigured,
      },
    });
  } catch (err) {
    console.error("[SuperAdmin] get email config error:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to load global email configuration." },
    });
  }
});

router.put("/superadmin/email-config", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const parsed = globalEmailConfigPutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Please provide a valid provider, sender email, and sender name." },
      });
    }

    const { emailProvider, senderEmail, senderName, apiKeyPublic, apiKeyPrivate } = parsed.data;
    const db = getMysqlDb();

    const existingRows = await db
      .select()
      .from(globalSettings)
      .where(eq(globalSettings.key, GLOBAL_EMAIL_KEY))
      .limit(1);
    const existingStored = (existingRows[0]?.valueJson || {}) as Record<string, unknown>;

    let existingKey = "";
    if (typeof existingStored.secretsEncrypted === "string" && existingStored.secretsEncrypted) {
      try {
        const decrypted = decryptSecretJson<{ emailApiKey?: string }>(existingStored.secretsEncrypted);
        existingKey = typeof decrypted?.emailApiKey === "string" ? decrypted.emailApiKey.trim() : "";
      } catch {
        existingKey = "";
      }
    }

    let finalKey = existingKey;
    const nextPublic = (apiKeyPublic || "").trim();
    const nextPrivate = (apiKeyPrivate || "").trim();

    if (emailProvider === "mailjet") {
      const [existingPub = "", existingPriv = ""] = existingKey.includes(":")
        ? existingKey.split(":")
        : [existingKey, ""];
      const mergedPub = nextPublic || existingPub;
      const mergedPriv = nextPrivate || existingPriv;
      if (mergedPub && mergedPriv) {
        finalKey = `${mergedPub}:${mergedPriv}`;
      } else if (mergedPub) {
        finalKey = mergedPub;
      }
    } else if (nextPublic) {
      finalKey = nextPublic;
    }

    const secretsEncrypted = finalKey ? encryptSecretJson({ emailApiKey: finalKey }) : null;

    const valueJson: Record<string, unknown> = {
      emailProvider,
      senderEmail,
      senderName,
      secretsEncrypted,
      updatedAt: new Date().toISOString(),
    };

    await db
      .insert(globalSettings)
      .values({ key: GLOBAL_EMAIL_KEY, valueJson })
      .onDuplicateKeyUpdate({ set: { valueJson } });

    const maskedPart = finalKey.includes(":") ? finalKey.split(":")[0] : finalKey;
    return res.json({
      ok: true,
      data: {
        saved: true,
        emailProvider,
        senderEmail,
        senderName,
        hasApiKey: Boolean(finalKey),
        apiKeyMasked: maskApiSecret(maskedPart || ""),
        hasApiKeyPrivate: finalKey.includes(":") && Boolean(finalKey.split(":")[1]),
      },
    });
  } catch (err) {
    console.error("[SuperAdmin] save email config error:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to save global email configuration." },
    });
  }
});

router.post("/superadmin/email-test", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const parsed = globalEmailTestPostSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Please enter a valid recipient email address." },
      });
    }

    const { toEmail, template } = parsed.data;
    const baseUrl = (process.env.APP_URL || process.env.VITE_APP_URL || "https://rezmatix.com").replace(/\/$/, "");
    let result: any;

    if (template === "welcome") {
      result = await sendWelcomeEmail(toEmail, "Test Operator");
    } else if (template === "verify") {
      result = await sendVerificationEmail(toEmail, `${baseUrl}/verify?token=test-verification`);
    } else if (template === "invoice") {
      result = await sendPaymentSuccessEmail(toEmail, "Professional", "$99.00", "INV-TEST-001");
    } else if (template === "due") {
      result = await sendPaymentDueEmail(toEmail, "Professional", "$99.00", new Date().toLocaleDateString());
    } else {
      result = await sendEmail({
        toEmail,
        subject: "Test Email from Rezmatix",
        htmlPart: "<p>This is a live test email sent from your Rezmatix Global Email Settings.</p>",
      });
    }

    return res.json({
      ok: true,
      data: {
        sent: true,
        skipped: Boolean(result?.skipped),
        reason: result?.reason || undefined,
      },
    });
  } catch (err: any) {
    console.error("[SuperAdmin] send test email error:", err);
    return res.status(400).json({
      ok: false,
      error: {
        code: "EMAIL_SEND_FAILED",
        message: err?.message || "Failed to send test email.",
      },
    });
  }
});

const GLOBAL_BILLING_KEY = "communicationSettings_global";

const DEFAULT_MANUAL_BANK_INSTRUCTIONS =
  "Bank Central Asia (BCA)\nAccount Number: 123-456-7890\nAccount Name: PT Rezmatix Indonesia\n\nAfter making the payment, please email your transaction receipt with your workspace name.";

const globalBillingConfigPutSchema = z.object({
  creemEnabled: z.boolean(),
  creemMode: z.enum(["test", "live"]).default("test"),
  creemApiKey: z.string().trim().max(500).optional(),
  tripayEnabled: z.boolean(),
  tripayMode: z.enum(["sandbox", "live"]).default("sandbox"),
  tripayMerchantCode: z.string().trim().max(120).optional().default(""),
  tripayApiKey: z.string().trim().max(500).optional(),
  tripayPrivateKey: z.string().trim().max(500).optional(),
  manualEnabled: z.boolean(),
  manualBankInstructions: z.string().max(4000).optional().default(""),
});

interface DecryptedBillingSecrets {
  creemApiKey?: string;
  tripayApiKey?: string;
  tripayPrivateKey?: string;
}

function readBillingSecrets(stored: Record<string, unknown>): DecryptedBillingSecrets {
  let decrypted: DecryptedBillingSecrets = {};
  if (typeof stored.secretsEncrypted === "string" && stored.secretsEncrypted) {
    try {
      decrypted = decryptSecretJson<DecryptedBillingSecrets>(stored.secretsEncrypted) || {};
    } catch {
      decrypted = {};
    }
  }
  return {
    creemApiKey:
      (typeof decrypted.creemApiKey === "string" ? decrypted.creemApiKey.trim() : "") ||
      (typeof stored.creemApiKey === "string" ? stored.creemApiKey.trim() : ""),
    tripayApiKey:
      (typeof decrypted.tripayApiKey === "string" ? decrypted.tripayApiKey.trim() : "") ||
      (typeof stored.tripayApiKey === "string" ? stored.tripayApiKey.trim() : ""),
    tripayPrivateKey:
      (typeof decrypted.tripayPrivateKey === "string" ? decrypted.tripayPrivateKey.trim() : "") ||
      (typeof stored.tripayPrivateKey === "string" ? stored.tripayPrivateKey.trim() : ""),
  };
}

router.get("/public/billing-gateways", async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(globalSettings)
      .where(eq(globalSettings.key, GLOBAL_BILLING_KEY))
      .limit(1);
    const stored = (rows[0]?.valueJson || {}) as Record<string, unknown>;

    return res.json({
      ok: true,
      data: {
        creemEnabled: stored.creemEnabled !== false,
        tripayEnabled: stored.tripayEnabled !== false,
        manualEnabled: stored.manualEnabled !== false,
        manualBankInstructions:
          typeof stored.manualBankInstructions === "string" && stored.manualBankInstructions.trim()
            ? stored.manualBankInstructions
            : DEFAULT_MANUAL_BANK_INSTRUCTIONS,
      },
    });
  } catch (err) {
    console.error("[Public] billing gateways error:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to load active billing gateways." },
    });
  }
});

router.get("/superadmin/billing-config", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(globalSettings)
      .where(eq(globalSettings.key, GLOBAL_BILLING_KEY))
      .limit(1);
    const stored = (rows[0]?.valueJson || {}) as Record<string, unknown>;
    const secrets = readBillingSecrets(stored);

    return res.json({
      ok: true,
      data: {
        creemEnabled: stored.creemEnabled !== false,
        creemMode: stored.creemMode === "live" ? "live" : "test",
        hasCreemApiKey: Boolean(secrets.creemApiKey),
        creemApiKeyMasked: maskApiSecret(secrets.creemApiKey || ""),
        envCreemConfigured: Boolean((process.env.CREEM_API_KEY || process.env.CREEM_KEY || "").trim()),
        tripayEnabled: stored.tripayEnabled !== false,
        tripayMode: stored.tripayMode === "live" ? "live" : "sandbox",
        tripayMerchantCode:
          typeof stored.tripayMerchantCode === "string" ? stored.tripayMerchantCode : "",
        hasTripayApiKey: Boolean(secrets.tripayApiKey),
        tripayApiKeyMasked: maskApiSecret(secrets.tripayApiKey || ""),
        hasTripayPrivateKey: Boolean(secrets.tripayPrivateKey),
        tripayPrivateKeyMasked: maskApiSecret(secrets.tripayPrivateKey || ""),
        manualEnabled: stored.manualEnabled !== false,
        manualBankInstructions:
          typeof stored.manualBankInstructions === "string"
            ? stored.manualBankInstructions
            : DEFAULT_MANUAL_BANK_INSTRUCTIONS,
      },
    });
  } catch (err) {
    console.error("[SuperAdmin] get billing config error:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to load billing gateway configuration." },
    });
  }
});

router.put("/superadmin/billing-config", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const parsed = globalBillingConfigPutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid billing gateway configuration payload." },
      });
    }

    const d = parsed.data;
    const db = getMysqlDb();
    const existingRows = await db
      .select()
      .from(globalSettings)
      .where(eq(globalSettings.key, GLOBAL_BILLING_KEY))
      .limit(1);
    const existingStored = (existingRows[0]?.valueJson || {}) as Record<string, unknown>;
    const existingSecrets = readBillingSecrets(existingStored);

    const nextCreemKey = (d.creemApiKey || "").trim() || existingSecrets.creemApiKey || "";
    const nextTripayApiKey = (d.tripayApiKey || "").trim() || existingSecrets.tripayApiKey || "";
    const nextTripayPrivateKey =
      (d.tripayPrivateKey || "").trim() || existingSecrets.tripayPrivateKey || "";

    const hasAnySecret = Boolean(nextCreemKey || nextTripayApiKey || nextTripayPrivateKey);
    const secretsEncrypted = hasAnySecret
      ? encryptSecretJson({
          creemApiKey: nextCreemKey,
          tripayApiKey: nextTripayApiKey,
          tripayPrivateKey: nextTripayPrivateKey,
        })
      : null;

    const valueJson: Record<string, unknown> = {
      creemEnabled: d.creemEnabled,
      creemMode: d.creemMode,
      tripayEnabled: d.tripayEnabled,
      tripayMode: d.tripayMode,
      tripayMerchantCode: d.tripayMerchantCode || "",
      manualEnabled: d.manualEnabled,
      manualBankInstructions: d.manualBankInstructions || "",
      secretsEncrypted,
      updatedAt: new Date().toISOString(),
    };

    await db
      .insert(globalSettings)
      .values({ key: GLOBAL_BILLING_KEY, valueJson })
      .onDuplicateKeyUpdate({ set: { valueJson } });

    return res.json({
      ok: true,
      data: {
        saved: true,
        creemEnabled: d.creemEnabled,
        creemMode: d.creemMode,
        hasCreemApiKey: Boolean(nextCreemKey),
        creemApiKeyMasked: maskApiSecret(nextCreemKey),
        tripayEnabled: d.tripayEnabled,
        tripayMode: d.tripayMode,
        tripayMerchantCode: d.tripayMerchantCode || "",
        hasTripayApiKey: Boolean(nextTripayApiKey),
        tripayApiKeyMasked: maskApiSecret(nextTripayApiKey),
        hasTripayPrivateKey: Boolean(nextTripayPrivateKey),
        tripayPrivateKeyMasked: maskApiSecret(nextTripayPrivateKey),
        manualEnabled: d.manualEnabled,
        manualBankInstructions: d.manualBankInstructions || "",
      },
    });
  } catch (err) {
    console.error("[SuperAdmin] save billing config error:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to save billing gateway configuration." },
    });
  }
});

const creemTestSchema = z.object({
  apiKey: z.string().trim().max(500).optional(),
  mode: z.enum(["test", "live"]).optional(),
});

router.post("/superadmin/billing-creem-test", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const parsed = creemTestSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid Creem test payload." },
      });
    }

    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(globalSettings)
      .where(eq(globalSettings.key, GLOBAL_BILLING_KEY))
      .limit(1);
    const stored = (rows[0]?.valueJson || {}) as Record<string, unknown>;
    const secrets = readBillingSecrets(stored);

    const apiKey =
      (parsed.data.apiKey || "").trim() ||
      secrets.creemApiKey ||
      (process.env.CREEM_API_KEY || process.env.CREEM_KEY || "").trim();

    if (!apiKey) {
      return res.status(400).json({
        ok: false,
        error: {
          code: "MISSING_KEY",
          message: "No Creem API key found. Paste a key and click Test (or Save Settings first).",
        },
      });
    }

    const requestedMode =
      parsed.data.mode || (stored.creemMode === "live" ? "live" : "test");
    const isTestPrefix = apiKey.startsWith("creem_test_");
    const effectiveMode: "test" | "live" =
      requestedMode === "live" && !isTestPrefix ? "live" : "test";
    const baseUrl =
      effectiveMode === "live" ? "https://api.creem.io" : "https://test-api.creem.io";

    const response = await fetch(
      `${baseUrl}/v1/products/search?page_number=1&page_size=20`,
      {
        method: "GET",
        headers: {
          "x-api-key": apiKey,
        },
        signal: AbortSignal.timeout(10000),
      }
    );

    const bodyText = await response.text();
    let parsedBody: any = null;
    try {
      parsedBody = JSON.parse(bodyText);
    } catch {
      parsedBody = null;
    }

    if (!response.ok) {
      const msg =
        (parsedBody && (parsedBody.message || parsedBody.error)) ||
        bodyText.slice(0, 200) ||
        `HTTP ${response.status}`;
      return res.status(400).json({
        ok: false,
        error: {
          code: "CREEM_TEST_FAILED",
          message: `Creem (${effectiveMode}) returned HTTP ${response.status}: ${String(msg)}`,
        },
      });
    }

    const items = Array.isArray(parsedBody?.items)
      ? parsedBody.items
      : Array.isArray(parsedBody?.data)
        ? parsedBody.data
        : Array.isArray(parsedBody)
          ? parsedBody
          : [];

    const products = items.slice(0, 20).map((p: any) => ({
      id: String(p?.id || ""),
      name: String(p?.name || "Unnamed product"),
      price: typeof p?.price === "number" ? p.price / 100 : null,
      currency: String(p?.currency || "USD"),
      billingPeriod: String(p?.billing_period || p?.billing_type || ""),
      status: String(p?.status || ""),
    }));

    return res.json({
      ok: true,
      data: {
        connected: true,
        mode: effectiveMode,
        modeMismatchWarning:
          requestedMode === "live" && isTestPrefix
            ? "Your API key starts with creem_test_, so test-api.creem.io was used."
            : null,
        products,
      },
    });
  } catch (err: any) {
    console.error("[SuperAdmin] test creem config error:", err);
    return res.status(500).json({
      ok: false,
      error: {
        code: "CREEM_TEST_ERROR",
        message: err?.message || "Failed to connect to Creem API.",
      },
    });
  }
});

router.get("/superadmin/global-settings/:key", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const key = req.params.key.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
    if (!key) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid settings key." } });
    }
    if (key === GLOBAL_EMAIL_KEY) {
      return res.status(403).json({
        ok: false,
        error: { code: "FORBIDDEN", message: "Use /api/v1/superadmin/email-config for email settings." },
      });
    }
    if (key === GLOBAL_BILLING_KEY) {
      return res.status(403).json({
        ok: false,
        error: { code: "FORBIDDEN", message: "Use /api/v1/superadmin/billing-config for billing gateway settings." },
      });
    }
    const db = getMysqlDb();
    const rows = await db.select().from(globalSettings).where(eq(globalSettings.key, key)).limit(1);
    return res.json({ ok: true, data: rows[0]?.valueJson ?? null });
  } catch (err) {
    console.error("[SuperAdmin] get global setting error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load global setting." } });
  }
});

router.put("/superadmin/global-settings/:key", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const key = req.params.key.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
    if (!key) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid settings key." } });
    }
    if (key === GLOBAL_EMAIL_KEY) {
      return res.status(403).json({
        ok: false,
        error: { code: "FORBIDDEN", message: "Use /api/v1/superadmin/email-config for email settings." },
      });
    }
    if (key === GLOBAL_BILLING_KEY) {
      return res.status(403).json({
        ok: false,
        error: { code: "FORBIDDEN", message: "Use /api/v1/superadmin/billing-config for billing gateway settings." },
      });
    }
    const db = getMysqlDb();
    await db
      .insert(globalSettings)
      .values({ key, valueJson: req.body || {} })
      .onDuplicateKeyUpdate({ set: { valueJson: req.body || {} } });
    return res.json({ ok: true, data: { key, saved: true } });
  } catch (err) {
    console.error("[SuperAdmin] global settings error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to save global setting." } });
  }
});

/* ---- SuperAdmin Global Users & Support Tickets ---- */

router.get("/superadmin/users", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select({
        id: users.id,
        tenantId: users.tenantId,
        email: users.email,
        displayName: users.displayName,
        photoUrl: users.photoUrl,
        role: users.role,
        status: users.status,
        emailVerified: users.emailVerified,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(1000);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[SuperAdmin] list users error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load users." } });
  }
});

router.patch("/superadmin/users/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const schema = z.object({
      displayName: z.string().trim().min(1).max(160).optional(),
      role: z.enum(["superadmin", "admin", "staff", "supplier", "agent", "customer"]).optional(),
      status: z.enum(["active", "suspended"]).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid user update." } });
    }
    const db = getMysqlDb();
    await db.update(users).set(parsed.data).where(eq(users.id, req.params.id));
    return res.json({ ok: true, data: { updated: true } });
  } catch (err) {
    console.error("[SuperAdmin] update user error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update user." } });
  }
});

router.delete("/superadmin/users/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const db = getMysqlDb();
    const target = await db.select({ id: users.id, role: users.role }).from(users).where(eq(users.id, req.params.id)).limit(1);
    if (target[0]?.role === "superadmin") {
      return res.status(403).json({ ok: false, error: { code: "FORBIDDEN", message: "Cannot delete a superadmin account." } });
    }
    await db.delete(users).where(eq(users.id, req.params.id));
    return res.json({ ok: true, data: { deleted: true } });
  } catch (err) {
    console.error("[SuperAdmin] delete user error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete user." } });
  }
});

router.get("/superadmin/tickets", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(supportTickets)
      .orderBy(desc(supportTickets.updatedAt))
      .limit(200);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[SuperAdmin] list tickets error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load tickets." } });
  }
});

router.patch("/superadmin/tickets/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const schema = z.object({
      status: z.enum(["open", "pending", "replied", "closed", "resolved"]).optional(),
      messages: z.array(z.record(z.string(), z.unknown())).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid ticket update." } });
    }
    const db = getMysqlDb();
    const normalizedStatus = parsed.data.status === "resolved" ? "closed" : parsed.data.status;
    if (normalizedStatus) {
      await db
        .update(supportTickets)
        .set({ status: normalizedStatus as any })
        .where(eq(supportTickets.id, req.params.id));
    }
    const lastMsg = parsed.data.messages?.[parsed.data.messages.length - 1];
    if (lastMsg && typeof lastMsg.text === "string" && lastMsg.text.trim()) {
      await db.insert(supportTicketMessages).values({
        id: generateId("tmsg"),
        ticketId: req.params.id,
        senderId: req.authUser!.sub,
        senderName: String(lastMsg.senderName || req.authUser!.displayName || "Staff Support"),
        senderRole: "admin",
        body: lastMsg.text.trim().slice(0, 5000),
      });
    }
    return res.json({ ok: true, data: { updated: true } });
  } catch (err) {
    console.error("[SuperAdmin] update ticket error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update ticket." } });
  }
});

/* ---- Allowlisted Platform Collections (Zero-Migration JSON Store in global_settings) ---- */

const PUBLIC_READ_COLLECTIONS = new Set(["clientShowcase", "announcements"]);
const SUPERADMIN_COLLECTIONS = new Set([
  "clientShowcase",
  "announcements",
  "demoLeads",
  "coupons",
  "invoices",
  "tenant_invoices",
]);

async function readPlatformCollection(
  db: ReturnType<typeof getMysqlDb>,
  col: string
): Promise<Record<string, any>[]> {
  const key = `col_${col}`;
  const rows = await db.select().from(globalSettings).where(eq(globalSettings.key, key)).limit(1);
  const val = rows[0]?.valueJson as { items?: Record<string, any>[] } | undefined;
  return Array.isArray(val?.items) ? val.items : [];
}

async function writePlatformCollection(
  db: ReturnType<typeof getMysqlDb>,
  col: string,
  items: Record<string, any>[]
): Promise<void> {
  const key = `col_${col}`;
  await db
    .insert(globalSettings)
    .values({ key, valueJson: { items } })
    .onDuplicateKeyUpdate({ set: { valueJson: { items } } });
}

router.get("/public/collections/:col", async (req, res) => {
  try {
    const col = req.params.col;
    if (!PUBLIC_READ_COLLECTIONS.has(col)) {
      return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Collection not found." } });
    }
    const db = getMysqlDb();
    const items = await readPlatformCollection(db, col);
    return res.json({ ok: true, data: items });
  } catch (err) {
    console.error("[PublicCollections] read error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load collection." } });
  }
});

router.post("/public/demo-leads", async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(1).max(180).optional(),
      fullName: z.string().trim().min(1).max(180).optional(),
      email: z.string().trim().email().max(255),
      company: z.string().trim().max(180).optional(),
      companyName: z.string().trim().max(180).optional(),
      phone: z.string().trim().max(64).optional(),
      whatsapp: z.string().trim().max(64).optional(),
      message: z.string().trim().max(2000).optional(),
      source: z.string().trim().max(120).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid demo lead payload." } });
    }
    const db = getMysqlDb();
    const items = await readPlatformCollection(db, "demoLeads");
    const entry = {
      id: generateId("lead"),
      ...parsed.data,
      status: "new",
      createdAt: new Date().toISOString(),
    };
    items.unshift(entry);
    await writePlatformCollection(db, "demoLeads", items.slice(0, 1000));
    return res.status(201).json({ ok: true, data: entry });
  } catch (err) {
    console.error("[PublicCollections] demo lead error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to submit demo inquiry." } });
  }
});

router.get("/superadmin/collections/:col", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const col = req.params.col;
    if (!SUPERADMIN_COLLECTIONS.has(col)) {
      return res.status(400).json({ ok: false, error: { code: "INVALID_COLLECTION", message: "Unsupported platform collection." } });
    }
    const db = getMysqlDb();
    const items = await readPlatformCollection(db, col);
    return res.json({ ok: true, data: items });
  } catch (err) {
    console.error("[SuperAdmin] list collection error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load collection." } });
  }
});

router.post("/superadmin/collections/:col", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const col = req.params.col;
    if (!SUPERADMIN_COLLECTIONS.has(col)) {
      return res.status(400).json({ ok: false, error: { code: "INVALID_COLLECTION", message: "Unsupported platform collection." } });
    }
    const db = getMysqlDb();
    const items = await readPlatformCollection(db, col);
    const id = typeof req.body?.id === "string" && req.body.id.trim() ? req.body.id.trim() : generateId(col.slice(0, 4).toLowerCase());
    const entry = {
      ...(req.body && typeof req.body === "object" ? req.body : {}),
      id,
      createdAt: req.body?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = [entry, ...items.filter((i) => i.id !== id)].slice(0, 2000);
    await writePlatformCollection(db, col, next);
    return res.status(201).json({ ok: true, data: entry });
  } catch (err) {
    console.error("[SuperAdmin] add collection item error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to save item." } });
  }
});

router.put("/superadmin/collections/:col/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const col = req.params.col;
    const id = req.params.id;
    if (!SUPERADMIN_COLLECTIONS.has(col)) {
      return res.status(400).json({ ok: false, error: { code: "INVALID_COLLECTION", message: "Unsupported platform collection." } });
    }
    const db = getMysqlDb();
    const items = await readPlatformCollection(db, col);
    const idx = items.findIndex((i) => i.id === id);
    const merged = {
      ...(idx >= 0 ? items[idx] : { createdAt: new Date().toISOString() }),
      ...(req.body && typeof req.body === "object" ? req.body : {}),
      id,
      updatedAt: new Date().toISOString(),
    };
    if (idx >= 0) {
      items[idx] = merged;
    } else {
      items.unshift(merged);
    }
    await writePlatformCollection(db, col, items.slice(0, 2000));
    return res.json({ ok: true, data: merged });
  } catch (err) {
    console.error("[SuperAdmin] upsert collection item error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update item." } });
  }
});

router.delete("/superadmin/collections/:col/:id", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const col = req.params.col;
    const id = req.params.id;
    if (!SUPERADMIN_COLLECTIONS.has(col)) {
      return res.status(400).json({ ok: false, error: { code: "INVALID_COLLECTION", message: "Unsupported platform collection." } });
    }
    const db = getMysqlDb();
    const items = await readPlatformCollection(db, col);
    const next = items.filter((i) => i.id !== id);
    await writePlatformCollection(db, col, next);
    return res.json({ ok: true, data: { deleted: true } });
  } catch (err) {
    console.error("[SuperAdmin] delete collection item error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete item." } });
  }
});

router.get("/superadmin/appsumo-codes", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db.select().from(appsumoCodes).orderBy(desc(appsumoCodes.createdAt)).limit(500);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[SuperAdmin] appsumo list error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load license codes." } });
  }
});

export default router;
