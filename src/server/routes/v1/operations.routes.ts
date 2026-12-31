import { Router } from "express";
import { z } from "zod";
import { and, desc, eq, inArray } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import {
  bookings,
  bookingLogs,
  coupons,
  invoices,
  payouts,
  signedWaivers,
  waiverTemplates,
} from "../../db/schema/index.js";
import { generateId } from "../../services/crypto.js";
import {
  requireAuth,
  requirePermission,
  requireRole,
  requireTenantMatch,
} from "../../middleware/auth.js";
import { requireTenantContext } from "../../middleware/tenantResolver.js";

const router = Router();

/* ============================================================================
 * 1. DIGITAL WAIVERS (Templates + Public Signing + Signed Ledger)
 * ========================================================================== */

const waiverTemplateSchema = z.object({
  title: z.string().min(2).max(200),
  activityType: z.string().max(40).default("adventure"),
  description: z.string().max(1000).optional(),
  termsContent: z.string().min(10),
  isDefault: z.boolean().default(false),
  active: z.boolean().default(true),
  requirementsJson: z.record(z.string(), z.unknown()).optional(),
  appliedTourIdsJson: z.array(z.string().max(64)).optional(),
});

const signWaiverSchema = z.object({
  bookingId: z.string().min(4).max(64),
  templateId: z.string().max(64).optional(),
  signerName: z.string().min(2).max(180),
  signerEmail: z.string().email().max(255),
  signerPhone: z.string().max(64).default(""),
  signerCountry: z.string().max(100).optional(),
  participantsJson: z.array(z.record(z.string(), z.unknown())).min(1),
  consentsJson: z.record(z.string(), z.unknown()),
  signatureUrl: z.string().min(20),
});

router.get(
  "/waivers/templates",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(waiverTemplates)
        .where(eq(waiverTemplates.tenantId, req.tenant!.id))
        .orderBy(desc(waiverTemplates.updatedAt));
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Waivers] list templates error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load waiver templates." } });
    }
  }
);

router.post(
  "/waivers/templates",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("settings"),
  async (req, res) => {
    try {
      const parsed = waiverTemplateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid waiver template.", details: parsed.error.flatten().fieldErrors },
        });
      }

      const db = getMysqlDb();
      const id = generateId("wtpl");
      await db.insert(waiverTemplates).values({
        id,
        tenantId: req.tenant!.id,
        ...parsed.data,
      });

      const created = await db.select().from(waiverTemplates).where(eq(waiverTemplates.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err) {
      console.error("[Waivers] create template error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create waiver template." } });
    }
  }
);

router.patch(
  "/waivers/templates/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("settings"),
  async (req, res) => {
    try {
      const parsed = waiverTemplateSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid waiver template update." } });
      }
      const db = getMysqlDb();
      await db
        .update(waiverTemplates)
        .set(parsed.data)
        .where(and(eq(waiverTemplates.id, req.params.id), eq(waiverTemplates.tenantId, req.tenant!.id)));
      const updated = await db
        .select()
        .from(waiverTemplates)
        .where(and(eq(waiverTemplates.id, req.params.id), eq(waiverTemplates.tenantId, req.tenant!.id)))
        .limit(1);
      if (!updated[0]) {
        return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Waiver template not found." } });
      }
      return res.json({ ok: true, data: updated[0] });
    } catch (err) {
      console.error("[Waivers] update template error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update waiver template." } });
    }
  }
);

router.delete(
  "/waivers/templates/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("settings"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      await db
        .delete(waiverTemplates)
        .where(and(eq(waiverTemplates.id, req.params.id), eq(waiverTemplates.tenantId, req.tenant!.id)));
      return res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      console.error("[Waivers] delete template error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete waiver template." } });
    }
  }
);

/**
 * GET /api/v1/waivers/public/:bookingId
 * Public signing page lookup (exposes minimal non-sensitive booking summary + matched waiver template).
 */
router.get("/waivers/public/:bookingId", requireTenantContext, async (req, res) => {
  try {
    const db = getMysqlDb();
    const bRows = await db
      .select({
        id: bookings.id,
        bookingReference: bookings.bookingReference,
        tourId: bookings.tourId,
        tourTitle: bookings.tourTitle,
        serviceDate: bookings.serviceDate,
        adultsCount: bookings.adultsCount,
        childrenCount: bookings.childrenCount,
        waiverStatus: bookings.waiverStatus,
      })
      .from(bookings)
      .where(and(eq(bookings.id, req.params.bookingId), eq(bookings.tenantId, req.tenant!.id)))
      .limit(1);

    const booking = bRows[0];
    if (!booking) {
      return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Booking not found." } });
    }

    const templates = await db
      .select()
      .from(waiverTemplates)
      .where(and(eq(waiverTemplates.tenantId, req.tenant!.id), eq(waiverTemplates.active, true)));

    const matchedTemplate =
      templates.find((t) => booking.tourId && Array.isArray(t.appliedTourIdsJson) && t.appliedTourIdsJson.includes(booking.tourId)) ||
      templates.find((t) => t.isDefault) ||
      templates[0] ||
      null;

    return res.json({
      ok: true,
      data: {
        booking,
        template: matchedTemplate,
      },
    });
  } catch (err) {
    console.error("[Waivers] public lookup error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load waiver." } });
  }
});

/**
 * POST /api/v1/waivers/sign
 * Public submission of a signed waiver linked to a tenant booking.
 */
router.post("/waivers/sign", requireTenantContext, async (req, res) => {
  try {
    const parsed = signWaiverSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid waiver submission.", details: parsed.error.flatten().fieldErrors },
      });
    }

    const data = parsed.data;
    const db = getMysqlDb();

    const bRows = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, data.bookingId), eq(bookings.tenantId, req.tenant!.id)))
      .limit(1);
    const booking = bRows[0];
    if (!booking) {
      return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Booking not found." } });
    }

    const waiverId = generateId("wvr");
    const ipAddress = (req.ip || "").slice(0, 64);
    const userAgent = String(req.headers["user-agent"] || "").slice(0, 500);

    await db.transaction(async (tx) => {
      await tx.insert(signedWaivers).values({
        id: waiverId,
        tenantId: req.tenant!.id,
        bookingId: booking.id,
        tourId: booking.tourId,
        templateId: data.templateId ?? null,
        signerName: data.signerName,
        signerEmail: data.signerEmail.trim().toLowerCase(),
        signerPhone: data.signerPhone,
        signerCountry: data.signerCountry ?? null,
        participantsJson: data.participantsJson,
        consentsJson: data.consentsJson,
        signatureUrl: data.signatureUrl,
        signedAt: new Date(),
        ipAddress,
        userAgent,
        status: "valid",
      });

      await tx
        .update(bookings)
        .set({ waiverStatus: "signed" })
        .where(and(eq(bookings.id, booking.id), eq(bookings.tenantId, req.tenant!.id)));

      await tx.insert(bookingLogs).values({
        id: generateId("blog"),
        tenantId: req.tenant!.id,
        bookingId: booking.id,
        type: "system",
        message: `Digital waiver signed by ${data.signerName} (${data.signerEmail}).`,
        actorName: data.signerName,
      });
    });

    return res.status(201).json({ ok: true, data: { id: waiverId, status: "valid" } });
  } catch (err) {
    console.error("[Waivers] sign error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to record signed waiver." } });
  }
});

router.get(
  "/waivers/signed",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(signedWaivers)
        .where(eq(signedWaivers.tenantId, req.tenant!.id))
        .orderBy(desc(signedWaivers.signedAt))
        .limit(200);
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Waivers] signed list error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load signed waivers." } });
    }
  }
);

/* ============================================================================
 * 2. INVOICES (Server-recomputed totals + Mark Paid)
 * ========================================================================== */

const invoiceItemSchema = z.object({
  description: z.string().min(1).max(300),
  quantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});

const createInvoiceSchema = z.object({
  bookingId: z.string().max(64).optional().nullable(),
  invoiceNumber: z.string().min(2).max(64).optional(),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  currency: z.string().min(3).max(10).default("USD"),
  discountAmount: z.number().nonnegative().default(0),
  taxAmount: z.number().nonnegative().default(0),
  customerJson: z.record(z.string(), z.unknown()),
  itemsJson: z.array(invoiceItemSchema).min(1),
  paymentMetaJson: z.record(z.string(), z.unknown()).optional(),
});

router.get(
  "/invoices",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(invoices)
        .where(and(eq(invoices.tenantId, req.tenant!.id), eq(invoices.scope, "tenant_customer")))
        .orderBy(desc(invoices.createdAt))
        .limit(200);
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Invoices] list error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load invoices." } });
    }
  }
);

router.post(
  "/invoices",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("finance"),
  async (req, res) => {
    try {
      const parsed = createInvoiceSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid invoice payload.", details: parsed.error.flatten().fieldErrors },
        });
      }

      const d = parsed.data;
      const subtotal = d.itemsJson.reduce((acc, item) => acc + item.quantity * item.unitPrice, 0);
      const total = Math.max(0, subtotal - d.discountAmount + d.taxAmount);
      const id = generateId("inv");
      const invoiceNumber =
        d.invoiceNumber || `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

      const db = getMysqlDb();
      await db.insert(invoices).values({
        id,
        tenantId: req.tenant!.id,
        scope: "tenant_customer",
        bookingId: d.bookingId ?? null,
        invoiceNumber,
        issueDate: d.issueDate,
        dueDate: d.dueDate,
        currency: d.currency.toUpperCase(),
        status: "unpaid",
        subtotal: subtotal.toFixed(2),
        discountAmount: d.discountAmount.toFixed(2),
        taxAmount: d.taxAmount.toFixed(2),
        totalAmount: total.toFixed(2),
        paidAmount: "0.00",
        balanceDue: total.toFixed(2),
        customerJson: d.customerJson,
        itemsJson: d.itemsJson,
        paymentMetaJson: d.paymentMetaJson ?? {},
        auditLogsJson: [
          {
            at: new Date().toISOString(),
            actor: req.authUser!.displayName,
            action: "created",
          },
        ],
      });

      const created = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err) {
      console.error("[Invoices] create error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create invoice." } });
    }
  }
);

router.post(
  "/invoices/:id/mark-paid",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("finance"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(invoices)
        .where(and(eq(invoices.id, req.params.id), eq(invoices.tenantId, req.tenant!.id)))
        .limit(1);
      const inv = rows[0];
      if (!inv) {
        return res.status(404).json({ ok: false, error: { code: "NOT_FOUND", message: "Invoice not found." } });
      }

      const logs = Array.isArray(inv.auditLogsJson) ? [...inv.auditLogsJson] : [];
      logs.push({
        at: new Date().toISOString(),
        actor: req.authUser!.displayName,
        action: "marked_paid",
      });

      await db
        .update(invoices)
        .set({
          status: "paid",
          paidAmount: inv.totalAmount,
          balanceDue: "0.00",
          paidAt: new Date(),
          auditLogsJson: logs,
        })
        .where(and(eq(invoices.id, inv.id), eq(invoices.tenantId, req.tenant!.id)));

      const updated = await db.select().from(invoices).where(eq(invoices.id, inv.id)).limit(1);
      return res.json({ ok: true, data: updated[0] });
    } catch (err) {
      console.error("[Invoices] mark-paid error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to mark invoice paid." } });
    }
  }
);

/* ============================================================================
 * 3. COUPONS (CRUD + Public Validation)
 * ========================================================================== */

const couponSchema = z.object({
  code: z.string().min(2).max(64).transform((s) => s.trim().toUpperCase()),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.number().positive(),
  minBookingValue: z.number().nonnegative().default(0),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  maxUses: z.number().int().positive().optional().nullable(),
  isActive: z.boolean().default(true),
});

router.get(
  "/coupons",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(coupons)
        .where(eq(coupons.tenantId, req.tenant!.id))
        .orderBy(desc(coupons.createdAt));
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Coupons] list error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load coupons." } });
    }
  }
);

router.post(
  "/coupons",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("coupons"),
  async (req, res) => {
    try {
      const parsed = couponSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid coupon payload." } });
      }
      const d = parsed.data;
      const db = getMysqlDb();
      const id = generateId("cpn");
      await db.insert(coupons).values({
        id,
        tenantId: req.tenant!.id,
        code: d.code,
        discountType: d.discountType,
        discountValue: d.discountValue.toFixed(2),
        minBookingValue: d.minBookingValue.toFixed(2),
        expiryDate: d.expiryDate ?? null,
        maxUses: d.maxUses ?? null,
        isActive: d.isActive,
      });
      const created = await db.select().from(coupons).where(eq(coupons.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err: any) {
      if (err?.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ ok: false, error: { code: "CONFLICT", message: "Coupon code already exists." } });
      }
      console.error("[Coupons] create error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create coupon." } });
    }
  }
);

router.delete(
  "/coupons/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("coupons"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      await db
        .delete(coupons)
        .where(and(eq(coupons.id, req.params.id), eq(coupons.tenantId, req.tenant!.id)));
      return res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      console.error("[Coupons] delete error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to delete coupon." } });
    }
  }
);

router.post("/coupons/validate", requireTenantContext, async (req, res) => {
  try {
    const schema = z.object({
      code: z.string().min(2).max(64),
      subtotal: z.number().nonnegative(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid coupon check." } });
    }

    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(coupons)
      .where(
        and(
          eq(coupons.tenantId, req.tenant!.id),
          eq(coupons.code, parsed.data.code.trim().toUpperCase()),
          eq(coupons.isActive, true)
        )
      )
      .limit(1);

    const coupon = rows[0];
    if (!coupon) {
      return res.status(404).json({ ok: false, error: { code: "INVALID_COUPON", message: "Coupon code is invalid or inactive." } });
    }

    const today = new Date().toISOString().slice(0, 10);
    if (coupon.expiryDate && coupon.expiryDate < today) {
      return res.status(400).json({ ok: false, error: { code: "COUPON_EXPIRED", message: "Coupon code has expired." } });
    }
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ ok: false, error: { code: "COUPON_EXHAUSTED", message: "Coupon usage limit reached." } });
    }
    if (parsed.data.subtotal < Number(coupon.minBookingValue)) {
      return res.status(400).json({
        ok: false,
        error: {
          code: "MIN_BOOKING_NOT_MET",
          message: `Minimum booking amount of ${coupon.minBookingValue} required.`,
        },
      });
    }

    const discountAmount =
      coupon.discountType === "percentage"
        ? Number(((parsed.data.subtotal * Number(coupon.discountValue)) / 100).toFixed(2))
        : Math.min(parsed.data.subtotal, Number(coupon.discountValue));

    return res.json({
      ok: true,
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: Number(coupon.discountValue),
        discountAmount,
      },
    });
  } catch (err) {
    console.error("[Coupons] validate error:", err);
    return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to validate coupon." } });
  }
});

/* ============================================================================
 * 4. SUPPLIER PAYOUTS
 * ========================================================================== */

const createPayoutSchema = z.object({
  supplierId: z.string().min(4).max(64),
  bookingIds: z.array(z.string().min(4).max(64)).min(1),
  currency: z.string().min(3).max(10).default("USD"),
  payoutMethodJson: z.record(z.string(), z.unknown()).optional(),
  referenceNumber: z.string().max(120).optional(),
  notes: z.string().max(1000).optional(),
});

router.get(
  "/payouts",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff", "supplier"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const whereClause =
        req.authUser!.role === "supplier"
          ? and(eq(payouts.tenantId, req.tenant!.id), eq(payouts.supplierId, req.authUser!.sub))
          : eq(payouts.tenantId, req.tenant!.id);

      const rows = await db
        .select()
        .from(payouts)
        .where(whereClause)
        .orderBy(desc(payouts.createdAt))
        .limit(200);
      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Payouts] list error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to load payouts." } });
    }
  }
);

router.post(
  "/payouts",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      const parsed = createPayoutSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid payout payload." } });
      }
      const d = parsed.data;
      const db = getMysqlDb();
      const payoutId = generateId("pay");

      const created = await db.transaction(async (tx) => {
        const eligibleBookings = await tx
          .select()
          .from(bookings)
          .where(
            and(
              eq(bookings.tenantId, req.tenant!.id),
              eq(bookings.supplierId, d.supplierId),
              inArray(bookings.id, d.bookingIds)
            )
          );

        if (eligibleBookings.length === 0) {
          throw new Error("NO_ELIGIBLE_BOOKINGS");
        }

        const totalEarnings = eligibleBookings.reduce(
          (sum, b) => sum + Number(b.supplierEarnings || 0),
          0
        );

        await tx.insert(payouts).values({
          id: payoutId,
          tenantId: req.tenant!.id,
          supplierId: d.supplierId,
          amount: totalEarnings.toFixed(2),
          currency: d.currency.toUpperCase(),
          status: "pending",
          payoutMethodJson: d.payoutMethodJson ?? {},
          referenceNumber: d.referenceNumber ?? null,
          notes: d.notes ?? null,
        });

        await tx
          .update(bookings)
          .set({ payoutId, payoutStatus: "queued" })
          .where(
            and(
              eq(bookings.tenantId, req.tenant!.id),
              inArray(bookings.id, eligibleBookings.map((b) => b.id))
            )
          );

        const rows = await tx.select().from(payouts).where(eq(payouts.id, payoutId)).limit(1);
        return rows[0];
      });

      return res.status(201).json({ ok: true, data: created });
    } catch (err: any) {
      if (err?.message === "NO_ELIGIBLE_BOOKINGS") {
        return res.status(400).json({
          ok: false,
          error: { code: "NO_ELIGIBLE_BOOKINGS", message: "No matching supplier bookings found for payout." },
        });
      }
      console.error("[Payouts] create error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to create payout." } });
    }
  }
);

router.patch(
  "/payouts/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin"),
  async (req, res) => {
    try {
      const schema = z.object({
        status: z.enum(["pending", "completed", "cancelled"]),
        referenceNumber: z.string().max(120).optional(),
        notes: z.string().max(1000).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ ok: false, error: { code: "VALIDATION_ERROR", message: "Invalid payout update." } });
      }
      const db = getMysqlDb();
      await db.transaction(async (tx) => {
        await tx
          .update(payouts)
          .set({
            status: parsed.data.status,
            referenceNumber: parsed.data.referenceNumber,
            notes: parsed.data.notes,
            processedAt: parsed.data.status === "completed" ? new Date() : undefined,
          })
          .where(and(eq(payouts.id, req.params.id), eq(payouts.tenantId, req.tenant!.id)));

        if (parsed.data.status === "completed") {
          await tx
            .update(bookings)
            .set({ payoutStatus: "paid" })
            .where(and(eq(bookings.payoutId, req.params.id), eq(bookings.tenantId, req.tenant!.id)));
        } else if (parsed.data.status === "cancelled") {
          await tx
            .update(bookings)
            .set({ payoutId: null, payoutStatus: "pending" })
            .where(and(eq(bookings.payoutId, req.params.id), eq(bookings.tenantId, req.tenant!.id)));
        }
      });

      const updated = await db
        .select()
        .from(payouts)
        .where(and(eq(payouts.id, req.params.id), eq(payouts.tenantId, req.tenant!.id)))
        .limit(1);
      return res.json({ ok: true, data: updated[0] });
    } catch (err) {
      console.error("[Payouts] update error:", err);
      return res.status(500).json({ ok: false, error: { code: "INTERNAL_ERROR", message: "Failed to update payout." } });
    }
  }
);

export default router;
