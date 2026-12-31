import { Router } from "express";
import { z } from "zod";
import { eq, and, desc, sql } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import {
  bookings,
  bookingLogs,
  tours,
  tourInventory,
  coupons,
  guides,
} from "../../db/schema/index.js";
import { generateBookingReference, generateId } from "../../services/crypto.js";
import {
  optionalAuth,
  requireAuth,
  requirePermission,
  requireTenantMatch,
} from "../../middleware/auth.js";
import { requireTenantContext } from "../../middleware/tenantResolver.js";

const router = Router();

const createTourBookingSchema = z.object({
  tourId: z.string().min(2).max(64),
  serviceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().trim().max(32).default("daily"),
  packageName: z.string().trim().max(255).optional(),
  adultsCount: z.coerce.number().int().min(1).max(200),
  childrenCount: z.coerce.number().int().min(0).max(200).default(0),
  customerName: z.string().trim().min(2).max(180),
  customerEmail: z.string().trim().email().max(255),
  customerPhone: z.string().trim().max(64).default(""),
  customerMeta: z.record(z.string(), z.unknown()).optional(),
  couponCode: z.string().trim().max(64).optional(),
  paymentMethod: z.string().trim().max(64).default("bank_transfer"),
  bookingSource: z.string().trim().max(64).default("Direct"),
  selectedAddOns: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        price: z.coerce.number().nonnegative(),
        quantity: z.coerce.number().int().min(1).default(1),
      })
    )
    .default([]),
  transportTotal: z.coerce.number().nonnegative().default(0),
  detailsJson: z.record(z.string(), z.unknown()).optional(),
});

const trackBookingSchema = z.object({
  bookingReference: z.string().trim().min(3).max(64),
  email: z.string().trim().email().max(255),
});

const checkinSchema = z.object({
  bookingReference: z.string().trim().max(64).optional(),
  rfidTag: z.string().trim().max(128).optional(),
  status: z.enum(["checked_in", "attended"]).default("checked_in"),
});

const patchBookingSchema = z.object({
  status: z.enum(["pending", "confirmed", "cancelled", "review_required", "completed"]).optional(),
  paymentStatus: z.enum(["pending", "partial", "paid", "failed", "refunded"]).optional(),
  assignedGuideId: z.string().max(64).nullable().optional(),
  rfidTag: z.string().max(128).nullable().optional(),
  internalNotes: z.string().max(5000).optional(),
});

function calculateAuthoritativePackageTotal(
  tour: typeof tours.$inferSelect,
  packageName: string | undefined,
  adultsCount: number,
  childrenCount: number
): { adultRate: number; childRate: number; packageTotal: number } {
  const packages = Array.isArray(tour.packagesJson) ? (tour.packagesJson as any[]) : [];
  const totalPax = adultsCount + childrenCount;

  if (packages.length > 0) {
    const matchedPkg =
      (packageName ? packages.find((p) => p?.name === packageName) : packages[0]) || packages[0];
    const tiers = Array.isArray(matchedPkg?.tiers) ? matchedPkg.tiers : [];
    const tier =
      tiers.find(
        (t: any) =>
          totalPax >= Number(t.minParticipants || 1) &&
          totalPax <= Number(t.maxParticipants || 9999)
      ) || tiers[tiers.length - 1];

    if (tier) {
      const adultRate = Number(tier.adultPrice || 0);
      const childRate = Number(tier.childPrice ?? adultRate);
      return {
        adultRate,
        childRate,
        packageTotal: adultRate * adultsCount + childRate * childrenCount,
      };
    }
  }

  const baseUnit = Number(tour.discountPrice ?? tour.regularPrice ?? 0);
  return {
    adultRate: baseUnit,
    childRate: baseUnit,
    packageTotal: baseUnit * totalPax,
  };
}

// POST /api/v1/bookings (ACID inventory reservation + authoritative server-side pricing)
router.post("/", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const parsed = createTourBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid booking request.",
          details: parsed.error.flatten().fieldErrors,
        },
      });
    }

    const db = getMysqlDb();
    const tenantId = req.tenant!.id;
    const input = parsed.data;
    const totalPax = input.adultsCount + input.childrenCount;

    const result = await db.transaction(async (tx) => {
      // 1. Load authoritative tour record
      const tourRows = await tx
        .select()
        .from(tours)
        .where(and(eq(tours.id, input.tourId), eq(tours.tenantId, tenantId)))
        .limit(1);

      const tour = tourRows[0];
      if (!tour || tour.status !== "published") {
        return { errorStatus: 404, code: "TOUR_NOT_FOUND", message: "Selected tour is unavailable." };
      }

      // 2. Enforce cut-off hours before departure date
      if (tour.cutOffHours > 0) {
        const departureTime = new Date(`${input.serviceDate}T00:00:00Z`).getTime();
        const minAllowedTime = Date.now() + tour.cutOffHours * 60 * 60 * 1000;
        if (departureTime < minAllowedTime) {
          return {
            errorStatus: 422,
            code: "CUTOFF_PASSED",
            message: `This tour requires booking at least ${tour.cutOffHours} hours in advance.`,
          };
        }
      }

      // 3. Atomic inventory check with SELECT ... FOR UPDATE lock
      const defaultCapacity = tour.slotCapacity || tour.maxCapacity || 9999;
      await tx
        .insert(tourInventory)
        .values({
          id: generateId("inv"),
          tenantId,
          tourId: tour.id,
          serviceDate: input.serviceDate,
          timeSlot: input.timeSlot,
          bookedCount: 0,
          maxCapacity: defaultCapacity,
          isStopSold: false,
        })
        .onDuplicateKeyUpdate({
          set: { maxCapacity: sql`max_capacity` },
        });

      const invRows = await tx
        .select()
        .from(tourInventory)
        .where(
          and(
            eq(tourInventory.tenantId, tenantId),
            eq(tourInventory.tourId, tour.id),
            eq(tourInventory.serviceDate, input.serviceDate),
            eq(tourInventory.timeSlot, input.timeSlot)
          )
        )
        .for("update");

      const inv = invRows[0];
      if (inv.isStopSold) {
        return {
          errorStatus: 409,
          code: "STOP_SOLD",
          message: "This date and time slot is currently closed for bookings.",
        };
      }
      if (inv.bookedCount + totalPax > inv.maxCapacity) {
        const remaining = Math.max(0, inv.maxCapacity - inv.bookedCount);
        return {
          errorStatus: 409,
          code: "INSUFFICIENT_CAPACITY",
          message: `Only ${remaining} spot(s) remaining for ${input.serviceDate} (${input.timeSlot}).`,
        };
      }

      // 4. Authoritative price calculation (never trusts client total)
      const pkgPricing = calculateAuthoritativePackageTotal(
        tour,
        input.packageName,
        input.adultsCount,
        input.childrenCount
      );
      const addOnsTotal = input.selectedAddOns.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const subtotal = pkgPricing.packageTotal + addOnsTotal + input.transportTotal;

      // 5. Optional coupon validation
      let discountAmount = 0;
      let appliedCouponCode: string | null = null;
      if (input.couponCode) {
        const couponRows = await tx
          .select()
          .from(coupons)
          .where(
            and(
              eq(coupons.tenantId, tenantId),
              eq(coupons.code, input.couponCode.toUpperCase()),
              eq(coupons.isActive, true)
            )
          )
          .limit(1);

        const coupon = couponRows[0];
        const today = new Date().toISOString().slice(0, 10);
        if (
          coupon &&
          (!coupon.expiryDate || coupon.expiryDate >= today) &&
          (!coupon.maxUses || coupon.usedCount < coupon.maxUses) &&
          subtotal >= Number(coupon.minBookingValue || 0)
        ) {
          appliedCouponCode = coupon.code;
          discountAmount =
            coupon.discountType === "percentage"
              ? (subtotal * Number(coupon.discountValue)) / 100
              : Math.min(subtotal, Number(coupon.discountValue));

          await tx
            .update(coupons)
            .set({ usedCount: coupon.usedCount + 1 })
            .where(eq(coupons.id, coupon.id));
        }
      }

      // 6. Optional B2B agent discount
      let agentDiscount = 0;
      if (req.authUser?.role === "agent" && req.authUser.discountRate) {
        agentDiscount = ((subtotal - discountAmount) * req.authUser.discountRate) / 100;
      }

      const totalAmount = Math.max(0, subtotal - discountAmount - agentDiscount);

      // 7. Reserve capacity & insert booking + audit log
      await tx
        .update(tourInventory)
        .set({ bookedCount: inv.bookedCount + totalPax })
        .where(eq(tourInventory.id, inv.id));

      const bookingId = generateId("bkg");
      const bookingReference = generateBookingReference();

      await tx.insert(bookings).values({
        id: bookingId,
        bookingReference,
        tenantId,
        bookingType: "tour",
        tourId: tour.id,
        tourTitle: tour.title,
        userId: req.authUser?.sub ?? null,
        supplierId: tour.supplierId ?? null,
        serviceDate: input.serviceDate,
        timeSlot: input.timeSlot,
        customerName: input.customerName,
        customerEmail: input.customerEmail.toLowerCase(),
        customerPhone: input.customerPhone,
        customerJson: input.customerMeta ?? {},
        adultsCount: input.adultsCount,
        childrenCount: input.childrenCount,
        packageName: input.packageName ?? null,
        couponCode: appliedCouponCode,
        subtotalAmount: subtotal.toFixed(2),
        discountAmount: discountAmount.toFixed(2),
        agentDiscount: agentDiscount.toFixed(2),
        transportTotal: input.transportTotal.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        currency: req.tenant!.currency || "USD",
        status: "pending",
        paymentMethod: input.paymentMethod,
        paymentStatus: "pending",
        bookingSource: req.authUser?.role === "agent" ? "Agent" : input.bookingSource,
        detailsJson: {
          ...(input.detailsJson ?? {}),
          selectedAddOns: input.selectedAddOns,
          pricingBreakdown: pkgPricing,
        },
      });

      await tx.insert(bookingLogs).values({
        id: generateId("blg"),
        tenantId,
        bookingId,
        type: "system",
        message: `Booking ${bookingReference} created (${totalPax} pax, ${req.tenant!.currency} ${totalAmount.toFixed(2)}).`,
        actorId: req.authUser?.sub ?? null,
        actorName: req.authUser?.displayName || input.customerName,
      });

      const created = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
      return { booking: created[0] };
    });

    if ("errorStatus" in result) {
      return res.status(result.errorStatus).json({
        ok: false,
        error: { code: result.code, message: result.message },
      });
    }

    return res.status(201).json({ ok: true, data: result.booking });
  } catch (err) {
    console.error("[Bookings] Create failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to create booking." },
    });
  }
});

// GET /api/v1/bookings (Role-scoped list)
router.get("/", requireTenantContext, requireAuth, requireTenantMatch, async (req, res) => {
  try {
    const db = getMysqlDb();
    const tenantId = req.tenant!.id;
    const user = req.authUser!;

    const conditions = [eq(bookings.tenantId, tenantId)];

    if (user.role === "customer") {
      conditions.push(eq(bookings.userId, user.sub));
    } else if (user.role === "supplier") {
      conditions.push(eq(bookings.supplierId, user.sub));
    } else if (user.role === "agent") {
      conditions.push(eq(bookings.userId, user.sub));
    } else if (user.role === "staff" && !user.permissions?.bookings) {
      return res.status(403).json({
        ok: false,
        error: { code: "FORBIDDEN", message: "Missing bookings permission." },
      });
    }

    const rows = await db
      .select()
      .from(bookings)
      .where(and(...conditions))
      .orderBy(desc(bookings.createdAt))
      .limit(200);

    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[Bookings] List failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load bookings." },
    });
  }
});

// POST /api/v1/bookings/track (Guest tracker requiring exact Ref + Email match)
router.post("/track", requireTenantContext, async (req, res) => {
  try {
    const parsed = trackBookingSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Booking reference and email are required." },
      });
    }

    const db = getMysqlDb();
    const cleanRef = parsed.data.bookingReference.replace(/^#/, "").trim();
    const email = parsed.data.email.toLowerCase();

    const rows = await db
      .select({
        id: bookings.id,
        bookingReference: bookings.bookingReference,
        tourTitle: bookings.tourTitle,
        serviceDate: bookings.serviceDate,
        timeSlot: bookings.timeSlot,
        adultsCount: bookings.adultsCount,
        childrenCount: bookings.childrenCount,
        packageName: bookings.packageName,
        totalAmount: bookings.totalAmount,
        currency: bookings.currency,
        status: bookings.status,
        paymentStatus: bookings.paymentStatus,
        waiverStatus: bookings.waiverStatus,
        checkInStatus: bookings.checkInStatus,
        createdAt: bookings.createdAt,
      })
      .from(bookings)
      .where(
        and(
          eq(bookings.tenantId, req.tenant!.id),
          eq(bookings.bookingReference, cleanRef),
          eq(bookings.customerEmail, email)
        )
      )
      .limit(1);

    if (!rows[0]) {
      return res.status(404).json({
        ok: false,
        error: { code: "NOT_FOUND", message: "No booking matched that reference and email." },
      });
    }

    return res.json({ ok: true, data: rows[0] });
  } catch (err) {
    console.error("[Bookings] Track failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to look up booking." },
    });
  }
});

// POST /api/v1/bookings/checkin (QR code / RFID wristband check-in)
router.post(
  "/checkin",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("bookings"),
  async (req, res) => {
    try {
      const parsed = checkinSchema.safeParse(req.body);
      if (!parsed.success || (!parsed.data.bookingReference && !parsed.data.rfidTag)) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Provide bookingReference or rfidTag." },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const whereClause = parsed.data.rfidTag
        ? and(eq(bookings.tenantId, tenantId), eq(bookings.rfidTag, parsed.data.rfidTag))
        : and(
            eq(bookings.tenantId, tenantId),
            eq(bookings.bookingReference, parsed.data.bookingReference!.replace(/^#/, ""))
          );

      const rows = await db.select().from(bookings).where(whereClause).limit(1);
      const booking = rows[0];
      if (!booking) {
        return res.status(404).json({
          ok: false,
          error: { code: "NOT_FOUND", message: "Booking not found for this QR/RFID tag." },
        });
      }

      const now = new Date();
      await db
        .update(bookings)
        .set({ checkInStatus: parsed.data.status, checkedInAt: now })
        .where(eq(bookings.id, booking.id));

      await db.insert(bookingLogs).values({
        id: generateId("blg"),
        tenantId,
        bookingId: booking.id,
        type: "status_change",
        message: `Guest marked as ${parsed.data.status} via Check-In Desk.`,
        actorId: req.authUser!.sub,
        actorName: req.authUser!.displayName,
      });

      return res.json({
        ok: true,
        data: { ...booking, checkInStatus: parsed.data.status, checkedInAt: now.toISOString() },
      });
    } catch (err) {
      console.error("[Bookings] Check-in failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to complete check-in." },
      });
    }
  }
);

// PATCH /api/v1/bookings/:id (Admin / Staff status, guide assignment, notes)
router.patch(
  "/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("canEditBookings"),
  async (req, res) => {
    try {
      const parsed = patchBookingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid booking update payload." },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const bookingId = String(req.params.id);

      const existing = await db
        .select()
        .from(bookings)
        .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenantId)))
        .limit(1);

      if (!existing[0]) {
        return res.status(404).json({
          ok: false,
          error: { code: "NOT_FOUND", message: "Booking not found." },
        });
      }

      if (parsed.data.assignedGuideId) {
        const gCheck = await db
          .select({ id: guides.id })
          .from(guides)
          .where(and(eq(guides.id, parsed.data.assignedGuideId), eq(guides.tenantId, tenantId)))
          .limit(1);
        if (gCheck.length === 0) {
          return res.status(400).json({
            ok: false,
            error: { code: "INVALID_GUIDE", message: "Selected guide does not belong to this workspace." },
          });
        }
      }

      await db
        .update(bookings)
        .set(parsed.data)
        .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenantId)));

      await db.insert(bookingLogs).values({
        id: generateId("blg"),
        tenantId,
        bookingId,
        type: parsed.data.assignedGuideId !== undefined ? "assignment" : "status_change",
        message: `Booking updated (${Object.keys(parsed.data).join(", ")}).`,
        actorId: req.authUser!.sub,
        actorName: req.authUser!.displayName,
      });

      const updated = await db
        .select()
        .from(bookings)
        .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, tenantId)))
        .limit(1);

      return res.json({ ok: true, data: updated[0] });
    } catch (err) {
      console.error("[Bookings] Patch failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to update booking." },
      });
    }
  }
);

export default router;
