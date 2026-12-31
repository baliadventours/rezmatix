import { Router } from "express";
import { z } from "zod";
import { eq, and, desc, gte, lte, or } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import { tours, tourInventory, reviews } from "../../db/schema/index.js";
import { generateId } from "../../services/crypto.js";
import {
  optionalAuth,
  requireAuth,
  requirePermission,
  requireTenantMatch,
} from "../../middleware/auth.js";
import { requireTenantContext } from "../../middleware/tenantResolver.js";

const router = Router();

const tourInputSchema = z.object({
  title: z.string().trim().min(2).max(255),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  description: z.string().min(1),
  location: z.string().trim().min(1).max(180),
  locationId: z.string().max(64).optional().nullable(),
  categoryId: z.string().max(64).optional().nullable(),
  tourTypeId: z.string().max(64).optional().nullable(),
  duration: z.string().trim().min(1).max(80),
  tourDurationType: z.enum(["single_day", "multi_day"]).default("single_day"),
  bookingFlowStyle: z.enum(["classic", "package_modal"]).default("classic"),
  regularPrice: z.coerce.number().nonnegative(),
  discountPrice: z.coerce.number().nonnegative().optional().nullable(),
  cutOffHours: z.coerce.number().int().min(0).max(720).default(0),
  maxCapacity: z.coerce.number().int().positive().optional().nullable(),
  slotCapacity: z.coerce.number().int().positive().optional().nullable(),
  featuredImage: z.string().max(500).optional().nullable(),
  status: z.enum(["published", "pending", "draft", "rejected"]).default("draft"),
  isPopular: z.boolean().default(false),
  packagesJson: z.array(z.unknown()).optional(),
  itineraryJson: z.record(z.string(), z.unknown()).optional(),
  contentJson: z.record(z.string(), z.unknown()).optional(),
  seoJson: z.record(z.string(), z.unknown()).optional(),
});

const bulkInventorySchema = z.object({
  tourId: z.string().min(2).max(64),
  dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1).max(366),
  timeSlot: z.string().trim().max(32).default("daily"),
  maxCapacity: z.coerce.number().int().min(0).max(10000),
  isStopSold: z.boolean().default(false),
});

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 160) || "tour"
  );
}

async function ensureUniqueTourSlug(tenantId: string, baseSlug: string): Promise<string> {
  const db = getMysqlDb();
  let candidate = slugify(baseSlug);
  for (let i = 0; i < 8; i++) {
    const exists = await db
      .select({ id: tours.id })
      .from(tours)
      .where(and(eq(tours.tenantId, tenantId), eq(tours.slug, candidate)))
      .limit(1);
    if (exists.length === 0) return candidate;
    candidate = `${slugify(baseSlug)}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${slugify(baseSlug)}-${Date.now().toString(36)}`;
}

// GET /api/v1/tours
router.get("/", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const tenantId = req.tenant!.id;
    const isStaffOrAdmin =
      req.authUser &&
      (req.authUser.role === "superadmin" ||
        ((req.authUser.role === "admin" || req.authUser.role === "staff") &&
          req.authUser.tenantId === tenantId));

    const requestedStatus = typeof req.query.status === "string" ? req.query.status : undefined;
    const conditions = [eq(tours.tenantId, tenantId)];

    if (!isStaffOrAdmin) {
      conditions.push(eq(tours.status, "published"));
    } else if (
      requestedStatus &&
      ["published", "pending", "draft", "rejected"].includes(requestedStatus)
    ) {
      conditions.push(eq(tours.status, requestedStatus as any));
    }

    if (typeof req.query.categoryId === "string" && req.query.categoryId) {
      conditions.push(eq(tours.categoryId, req.query.categoryId));
    }

    const rows = await db
      .select()
      .from(tours)
      .where(and(...conditions))
      .orderBy(desc(tours.isPopular), desc(tours.createdAt));

    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[Tours] List failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load tours." },
    });
  }
});

// GET /api/v1/tours/export-json (Cross-tenant portable export — strips id & tenantId)
router.get(
  "/export-json",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("tours"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(tours)
        .where(eq(tours.tenantId, req.tenant!.id))
        .orderBy(desc(tours.createdAt));

      const portable = rows.map(({ id: _id, tenantId: _tid, ...rest }) => rest);
      return res.json({ ok: true, data: portable });
    } catch (err) {
      console.error("[Tours] Export failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to export tours." },
      });
    }
  }
);

// POST /api/v1/tours/import-json (Stamps importing tenantId & fresh unique slug)
router.post(
  "/import-json",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("canEditTours"),
  async (req, res) => {
    try {
      const items = Array.isArray(req.body?.tours) ? req.body.tours : Array.isArray(req.body) ? req.body : [];
      if (items.length === 0 || items.length > 100) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Provide between 1 and 100 tour objects to import." },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const importedIds: string[] = [];

      for (const rawItem of items) {
        const parsed = tourInputSchema.safeParse(rawItem);
        if (!parsed.success) continue;
        const uniqueSlug = await ensureUniqueTourSlug(tenantId, parsed.data.slug || parsed.data.title);
        const id = generateId("tur");

        await db.insert(tours).values({
          id,
          tenantId,
          slug: uniqueSlug,
          title: parsed.data.title,
          description: parsed.data.description,
          location: parsed.data.location,
          locationId: parsed.data.locationId ?? null,
          categoryId: parsed.data.categoryId ?? null,
          tourTypeId: parsed.data.tourTypeId ?? null,
          duration: parsed.data.duration,
          tourDurationType: parsed.data.tourDurationType,
          bookingFlowStyle: parsed.data.bookingFlowStyle,
          regularPrice: parsed.data.regularPrice.toFixed(2),
          discountPrice:
            parsed.data.discountPrice !== undefined && parsed.data.discountPrice !== null
              ? parsed.data.discountPrice.toFixed(2)
              : null,
          cutOffHours: parsed.data.cutOffHours,
          maxCapacity: parsed.data.maxCapacity ?? null,
          slotCapacity: parsed.data.slotCapacity ?? null,
          featuredImage: parsed.data.featuredImage ?? null,
          status: "draft",
          isPopular: parsed.data.isPopular,
          packagesJson: parsed.data.packagesJson ?? [],
          itineraryJson: parsed.data.itineraryJson ?? {},
          contentJson: parsed.data.contentJson ?? {},
          seoJson: parsed.data.seoJson ?? {},
        });
        importedIds.push(id);
      }

      return res.status(201).json({
        ok: true,
        data: { importedCount: importedIds.length, ids: importedIds },
      });
    } catch (err) {
      console.error("[Tours] Import failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to import tours." },
      });
    }
  }
);

// GET /api/v1/tours/:slugOrId
router.get("/:slugOrId", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const tenantId = req.tenant!.id;
    const key = String(req.params.slugOrId);

    const rows = await db
      .select()
      .from(tours)
      .where(and(eq(tours.tenantId, tenantId), or(eq(tours.slug, key), eq(tours.id, key))))
      .limit(1);

    const tour = rows[0];
    if (!tour) {
      return res.status(404).json({
        ok: false,
        error: { code: "NOT_FOUND", message: "Tour not found." },
      });
    }

    const approvedReviews = await db
      .select()
      .from(reviews)
      .where(
        and(
          eq(reviews.tenantId, tenantId),
          eq(reviews.tourId, tour.id),
          eq(reviews.status, "approved")
        )
      )
      .orderBy(desc(reviews.createdAt))
      .limit(50);

    return res.json({
      ok: true,
      data: { ...tour, reviews: approvedReviews },
    });
  } catch (err) {
    console.error("[Tours] Detail failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load tour details." },
    });
  }
});

// POST /api/v1/tours
router.post(
  "/",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("canEditTours"),
  async (req, res) => {
    try {
      const parsed = tourInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid tour data.",
            details: parsed.error.flatten().fieldErrors,
          },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const uniqueSlug = await ensureUniqueTourSlug(tenantId, parsed.data.slug || parsed.data.title);
      const id = generateId("tur");

      await db.insert(tours).values({
        id,
        tenantId,
        supplierId: req.authUser!.role === "supplier" ? req.authUser!.sub : null,
        slug: uniqueSlug,
        title: parsed.data.title,
        description: parsed.data.description,
        location: parsed.data.location,
        locationId: parsed.data.locationId ?? null,
        categoryId: parsed.data.categoryId ?? null,
        tourTypeId: parsed.data.tourTypeId ?? null,
        duration: parsed.data.duration,
        tourDurationType: parsed.data.tourDurationType,
        bookingFlowStyle: parsed.data.bookingFlowStyle,
        regularPrice: parsed.data.regularPrice.toFixed(2),
        discountPrice:
          parsed.data.discountPrice !== undefined && parsed.data.discountPrice !== null
            ? parsed.data.discountPrice.toFixed(2)
            : null,
        cutOffHours: parsed.data.cutOffHours,
        maxCapacity: parsed.data.maxCapacity ?? null,
        slotCapacity: parsed.data.slotCapacity ?? null,
        featuredImage: parsed.data.featuredImage ?? null,
        status: req.authUser!.role === "supplier" ? "pending" : parsed.data.status,
        isPopular: parsed.data.isPopular,
        packagesJson: parsed.data.packagesJson ?? [],
        itineraryJson: parsed.data.itineraryJson ?? {},
        contentJson: parsed.data.contentJson ?? {},
        seoJson: parsed.data.seoJson ?? {},
      });

      const created = await db.select().from(tours).where(eq(tours.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err) {
      console.error("[Tours] Create failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to create tour." },
      });
    }
  }
);

// PATCH /api/v1/tours/:id
router.patch(
  "/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("canEditTours"),
  async (req, res) => {
    try {
      const parsed = tourInputSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid tour update payload.",
            details: parsed.error.flatten().fieldErrors,
          },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const tourId = String(req.params.id);

      const existing = await db
        .select()
        .from(tours)
        .where(and(eq(tours.id, tourId), eq(tours.tenantId, tenantId)))
        .limit(1);

      if (existing.length === 0) {
        return res.status(404).json({
          ok: false,
          error: { code: "NOT_FOUND", message: "Tour not found." },
        });
      }

      const updateValues: Record<string, unknown> = { ...parsed.data };
      if (parsed.data.regularPrice !== undefined) {
        updateValues.regularPrice = parsed.data.regularPrice.toFixed(2);
      }
      if (parsed.data.discountPrice !== undefined) {
        updateValues.discountPrice =
          parsed.data.discountPrice === null ? null : parsed.data.discountPrice.toFixed(2);
      }

      await db
        .update(tours)
        .set(updateValues)
        .where(and(eq(tours.id, tourId), eq(tours.tenantId, tenantId)));

      const updated = await db
        .select()
        .from(tours)
        .where(and(eq(tours.id, tourId), eq(tours.tenantId, tenantId)))
        .limit(1);

      return res.json({ ok: true, data: updated[0] });
    } catch (err) {
      console.error("[Tours] Update failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to update tour." },
      });
    }
  }
);

// DELETE /api/v1/tours/:id
router.delete(
  "/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("canEditTours"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const tourId = String(req.params.id);

      await db.delete(tours).where(and(eq(tours.id, tourId), eq(tours.tenantId, tenantId)));
      return res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      console.error("[Tours] Delete failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to delete tour." },
      });
    }
  }
);

// GET /api/v1/tours/:id/availability?from=YYYY-MM-DD&to=YYYY-MM-DD
router.get("/:id/availability", requireTenantContext, async (req, res) => {
  try {
    const db = getMysqlDb();
    const tenantId = req.tenant!.id;
    const tourId = String(req.params.id);
    const fromDate = typeof req.query.from === "string" ? req.query.from : new Date().toISOString().slice(0, 10);
    const toDate =
      typeof req.query.to === "string"
        ? req.query.to
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const rows = await db
      .select()
      .from(tourInventory)
      .where(
        and(
          eq(tourInventory.tenantId, tenantId),
          eq(tourInventory.tourId, tourId),
          gte(tourInventory.serviceDate, fromDate),
          lte(tourInventory.serviceDate, toDate)
        )
      );

    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[Tours] Availability check failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load tour availability." },
    });
  }
});

// PUT /api/v1/tours/inventory/bulk
router.put(
  "/inventory/bulk",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("canEditTours"),
  async (req, res) => {
    try {
      const parsed = bulkInventorySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid bulk inventory payload." },
        });
      }

      const db = getMysqlDb();
      const tenantId = req.tenant!.id;
      const { tourId, dates, timeSlot, maxCapacity, isStopSold } = parsed.data;

      // Verify tour belongs to tenant
      const tourCheck = await db
        .select({ id: tours.id })
        .from(tours)
        .where(and(eq(tours.id, tourId), eq(tours.tenantId, tenantId)))
        .limit(1);

      if (tourCheck.length === 0) {
        return res.status(404).json({
          ok: false,
          error: { code: "NOT_FOUND", message: "Tour not found in workspace." },
        });
      }

      for (const serviceDate of dates) {
        await db
          .insert(tourInventory)
          .values({
            id: generateId("inv"),
            tenantId,
            tourId,
            serviceDate,
            timeSlot,
            maxCapacity,
            isStopSold,
          })
          .onDuplicateKeyUpdate({
            set: { maxCapacity, isStopSold },
          });
      }

      return res.json({ ok: true, data: { updatedDates: dates.length } });
    } catch (err) {
      console.error("[Tours] Bulk inventory failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to update availability." },
      });
    }
  }
);

export default router;
