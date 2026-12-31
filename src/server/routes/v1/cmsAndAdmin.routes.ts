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
import { generateId, hashPassword } from "../../services/crypto.js";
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

router.get("/superadmin/plans", requireAuth, requireRole("superadmin"), async (_req, res) => {
  try {
    const db = getMysqlDb();
    const rows = await db.select().from(billingPlans);
    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[SuperAdmin] plans list error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load billing plans." } });
  }
});

router.put("/superadmin/global-settings/:key", requireAuth, requireRole("superadmin"), async (req, res) => {
  try {
    const key = req.params.key.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
    if (!key) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid settings key." } });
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
