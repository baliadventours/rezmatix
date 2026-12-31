import { Router } from "express";
import { z } from "zod";
import { eq, and, asc } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import { rentalVehicles } from "../../db/schema/index.js";
import { generateId } from "../../services/crypto.js";
import {
  optionalAuth,
  requireAuth,
  requirePermission,
  requireTenantMatch,
} from "../../middleware/auth.js";
import { requireTenantContext } from "../../middleware/tenantResolver.js";

const router = Router();

const vehicleSchema = z.object({
  name: z.string().trim().min(2).max(180),
  model: z.string().trim().max(120).default(""),
  brand: z.string().trim().max(100).default(""),
  category: z.string().trim().max(64).default("standard_mpv"),
  featuredImage: z.string().max(500).optional().nullable(),
  imagesJson: z.array(z.string()).optional(),
  passengerCapacity: z.coerce.number().int().min(1).max(60).default(4),
  luggageCapacity: z.coerce.number().int().min(0).max(60).default(2),
  doors: z.coerce.number().int().min(2).max(6).default(4),
  transmission: z.enum(["automatic", "manual"]).default("automatic"),
  fuelType: z.enum(["petrol", "diesel", "hybrid", "electric"]).default("petrol"),
  hasAc: z.boolean().default(true),
  licensePlate: z.string().max(40).optional().nullable(),
  year: z.coerce.number().int().min(1980).max(2100).optional().nullable(),
  status: z.enum(["available", "maintenance", "booked", "hidden"]).default("available"),
  description: z.string().optional().nullable(),
  featuresJson: z.array(z.string()).optional(),
  inclusionsJson: z.array(z.string()).optional(),
  exclusionsJson: z.array(z.string()).optional(),
  pricingJson: z.record(z.string(), z.unknown()),
  customZonesJson: z.array(z.unknown()).optional(),
  addonsJson: z.array(z.unknown()).optional(),
  isPopular: z.boolean().default(false),
  sortOrder: z.coerce.number().int().default(0),
});

const quoteSchema = z.object({
  vehicleId: z.string().min(2).max(64),
  serviceMode: z.enum(["self_drive", "with_driver"]),
  durationType: z.enum(["hourly", "half_day", "full_day", "multi_day"]).default("full_day"),
  durationUnits: z.coerce.number().int().min(1).max(90).default(1),
  zoneId: z.string().optional(),
  addOnIds: z.array(z.string()).default([]),
});

// GET /api/v1/rentals/vehicles
router.get("/vehicles", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const db = getMysqlDb();
    const tenantId = req.tenant!.id;
    const isAdminOrStaff =
      req.authUser &&
      (req.authUser.role === "superadmin" ||
        ((req.authUser.role === "admin" || req.authUser.role === "staff") &&
          req.authUser.tenantId === tenantId));

    const conditions = [eq(rentalVehicles.tenantId, tenantId)];
    if (!isAdminOrStaff) {
      conditions.push(eq(rentalVehicles.status, "available"));
    }

    const rows = await db
      .select()
      .from(rentalVehicles)
      .where(and(...conditions))
      .orderBy(asc(rentalVehicles.sortOrder), asc(rentalVehicles.name));

    return res.json({ ok: true, data: rows });
  } catch (err) {
    console.error("[Rentals] List vehicles failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to load fleet vehicles." },
    });
  }
});

// POST /api/v1/rentals/vehicles
router.post(
  "/vehicles",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("carRental"),
  async (req, res) => {
    try {
      const parsed = vehicleSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid vehicle data.",
            details: parsed.error.flatten().fieldErrors,
          },
        });
      }

      const db = getMysqlDb();
      const id = generateId("veh");
      await db.insert(rentalVehicles).values({
        id,
        tenantId: req.tenant!.id,
        ...parsed.data,
      });

      const created = await db.select().from(rentalVehicles).where(eq(rentalVehicles.id, id)).limit(1);
      return res.status(201).json({ ok: true, data: created[0] });
    } catch (err) {
      console.error("[Rentals] Create vehicle failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to add vehicle." },
      });
    }
  }
);

// PATCH /api/v1/rentals/vehicles/:id
router.patch(
  "/vehicles/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("carRental"),
  async (req, res) => {
    try {
      const parsed = vehicleSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid vehicle update payload." },
        });
      }

      const db = getMysqlDb();
      const id = String(req.params.id);
      const tenantId = req.tenant!.id;

      await db
        .update(rentalVehicles)
        .set(parsed.data)
        .where(and(eq(rentalVehicles.id, id), eq(rentalVehicles.tenantId, tenantId)));

      const updated = await db
        .select()
        .from(rentalVehicles)
        .where(and(eq(rentalVehicles.id, id), eq(rentalVehicles.tenantId, tenantId)))
        .limit(1);

      if (!updated[0]) {
        return res.status(404).json({
          ok: false,
          error: { code: "NOT_FOUND", message: "Vehicle not found." },
        });
      }
      return res.json({ ok: true, data: updated[0] });
    } catch (err) {
      console.error("[Rentals] Update vehicle failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to update vehicle." },
      });
    }
  }
);

// DELETE /api/v1/rentals/vehicles/:id
router.delete(
  "/vehicles/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requirePermission("carRental"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      await db
        .delete(rentalVehicles)
        .where(and(eq(rentalVehicles.id, String(req.params.id)), eq(rentalVehicles.tenantId, req.tenant!.id)));
      return res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      console.error("[Rentals] Delete vehicle failed:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Unable to delete vehicle." },
      });
    }
  }
);

// POST /api/v1/rentals/quote (Authoritative server-side rental quote)
router.post("/quote", requireTenantContext, async (req, res) => {
  try {
    const parsed = quoteSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: { code: "VALIDATION_ERROR", message: "Invalid quote parameters." },
      });
    }

    const db = getMysqlDb();
    const { vehicleId, serviceMode, durationType, durationUnits, zoneId, addOnIds } = parsed.data;
    const rows = await db
      .select()
      .from(rentalVehicles)
      .where(and(eq(rentalVehicles.id, vehicleId), eq(rentalVehicles.tenantId, req.tenant!.id)))
      .limit(1);

    const vehicle = rows[0];
    if (!vehicle) {
      return res.status(404).json({
        ok: false,
        error: { code: "NOT_FOUND", message: "Vehicle not found." },
      });
    }

    const pricing = (vehicle.pricingJson || {}) as any;
    let baseRate = 0;
    let securityDeposit = 0;

    if (serviceMode === "self_drive") {
      if (!pricing.selfDrive?.enabled) {
        return res.status(422).json({
          ok: false,
          error: { code: "MODE_UNAVAILABLE", message: "Self-drive is not enabled for this vehicle." },
        });
      }
      const minDays = Number(pricing.selfDrive.minimumDays || 1);
      const effectiveDays = Math.max(minDays, durationUnits);
      baseRate = Number(pricing.selfDrive.dailyPrice || 0) * effectiveDays;
      securityDeposit = Number(pricing.selfDrive.depositRequired || 0);
    } else {
      if (!pricing.withDriver?.enabled) {
        return res.status(422).json({
          ok: false,
          error: { code: "MODE_UNAVAILABLE", message: "Chauffeur mode is not enabled for this vehicle." },
        });
      }
      if (durationType === "hourly") {
        baseRate = Number(pricing.withDriver.hourlyPrice || 0) * durationUnits;
      } else if (durationType === "half_day") {
        baseRate = Number(pricing.withDriver.halfDayPrice || 0) * durationUnits;
      } else {
        baseRate = Number(pricing.withDriver.fullDayPrice || 0) * durationUnits;
      }
    }

    const zones = Array.isArray(vehicle.customZonesJson) ? (vehicle.customZonesJson as any[]) : [];
    const matchedZone = zoneId ? zones.find((z) => z.id === zoneId) : null;
    const zoneSurcharge = matchedZone ? Number(matchedZone.surcharge || 0) : 0;

    const addOns = Array.isArray(vehicle.addonsJson) ? (vehicle.addonsJson as any[]) : [];
    const addOnsTotal = addOns
      .filter((a) => addOnIds.includes(a.id))
      .reduce(
        (sum, a) => sum + Number(a.price || 0) * (a.type === "per_day" ? durationUnits : 1),
        0
      );

    const totalAmount = Number((baseRate + zoneSurcharge + addOnsTotal).toFixed(2));

    return res.json({
      ok: true,
      data: {
        vehicleId: vehicle.id,
        serviceMode,
        durationType,
        durationUnits,
        baseRate: Number(baseRate.toFixed(2)),
        zoneSurcharge: Number(zoneSurcharge.toFixed(2)),
        addOnsTotal: Number(addOnsTotal.toFixed(2)),
        securityDeposit: Number(securityDeposit.toFixed(2)),
        totalAmount,
      },
    });
  } catch (err) {
    console.error("[Rentals] Quote failed:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Unable to calculate rental quote." },
    });
  }
});

export default router;
