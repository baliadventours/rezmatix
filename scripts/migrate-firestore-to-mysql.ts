/**
 * One-time idempotent Firestore -> MySQL 8.0 Data Migration Script
 *
 * Usage on VPS:
 *   DATABASE_URL="mysql://..." FIREBASE_SERVICE_ACCOUNT='{"project_id":...}' npm run db:migrate-from-firestore
 *
 * Safely migrates:
 *   - tenants
 *   - settings -> site_settings & global_settings
 *   - tours
 *   - rental_vehicles
 *   - bookings
 *   - coupons
 *   - reviews
 *   - waiver_templates & signed_waivers
 *   - invoices
 */
import "dotenv/config";
import { getAdminDb } from "../src/services/firebaseAdmin.js";
import { closeMysqlPool, getMysqlDb, isMysqlConfigured } from "../src/server/config/db.js";
import {
  bookings,
  coupons,
  globalSettings,
  invoices,
  rentalVehicles,
  reviews,
  signedWaivers,
  siteSettings,
  tenants,
  tours,
  waiverTemplates,
} from "../src/server/db/schema/index.js";

function toDateStr(val: any, fallback = "2026-01-01"): string {
  if (!val) return fallback;
  if (typeof val === "string") {
    const m = val.match(/^(\d{4}-\d{2}-\d{2})/);
    if (m) return m[1];
  }
  if (val?.toDate) {
    return val.toDate().toISOString().slice(0, 10);
  }
  return fallback;
}

function toDec(val: any, fallback = "0.00"): string {
  const num = Number(val);
  return Number.isFinite(num) ? num.toFixed(2) : fallback;
}

async function runMigration() {
  if (!isMysqlConfigured()) {
    throw new Error("DATABASE_URL must be configured before running Firestore -> MySQL migration.");
  }

  const fsDb = getAdminDb();
  if (!fsDb) {
    throw new Error("FIREBASE_SERVICE_ACCOUNT must be configured to read source Firestore data.");
  }

  const mysql = getMysqlDb();
  console.log("[Migrate] Starting idempotent Firestore -> MySQL 8.0 migration...");

  // 1. Tenants
  const tenantSnaps = await fsDb.collection("tenants").get();
  const validTenantIds = new Set<string>();
  for (const doc of tenantSnaps.docs) {
    const d = doc.data();
    const id = doc.id;
    const slug = String(d.slug || id).toLowerCase().replace(/[^a-z0-9-]/g, "-");
    validTenantIds.add(id);

    await mysql
      .insert(tenants)
      .values({
        id,
        slug,
        companyName: String(d.companyName || slug),
        adminEmail: String(d.adminEmail || d.email || "admin@rezmatix.com").toLowerCase(),
        status: ["active", "pending", "inactive", "suspended", "trial"].includes(d.status)
          ? d.status
          : "active",
        plan: String(d.plan || "starter"),
        currency: String(d.currency || "USD").slice(0, 10),
        customDomain: d.customDomain ? String(d.customDomain).toLowerCase() : null,
        customDomainVerified: Boolean(d.customDomainVerified),
        primaryColor: d.primaryColor ? String(d.primaryColor).slice(0, 20) : "#FF7A00",
        secondaryColor: d.secondaryColor ? String(d.secondaryColor).slice(0, 20) : "#1F3B1F",
      })
      .onDuplicateKeyUpdate({
        set: {
          companyName: String(d.companyName || slug),
          customDomain: d.customDomain ? String(d.customDomain).toLowerCase() : null,
        },
      });
  }
  console.log(`[Migrate] Migrated ${validTenantIds.size} tenants.`);

  // 2. Settings (global + per-tenant site settings)
  const settingsSnaps = await fsDb.collection("settings").get();
  for (const doc of settingsSnaps.docs) {
    const d = doc.data();
    if (doc.id === "globalSEO" || doc.id === "globalBrand") {
      await mysql
        .insert(globalSettings)
        .values({ key: doc.id, valueJson: d })
        .onDuplicateKeyUpdate({ set: { valueJson: d } });
      continue;
    }
    if (!validTenantIds.has(doc.id)) continue;

    await mysql
      .insert(siteSettings)
      .values({
        tenantId: doc.id,
        siteName: String(d.siteName || "Tripbone").slice(0, 180),
        siteDescription: String(d.siteDescription || "").slice(0, 1000),
        supportEmail: d.supportEmail ? String(d.supportEmail).slice(0, 255) : null,
        supportPhone: d.supportPhone ? String(d.supportPhone).slice(0, 64) : null,
        whatsappNumber: d.whatsappNumber ? String(d.whatsappNumber).slice(0, 64) : null,
        brandingPreset: String(d.brandingPreset || "default").slice(0, 64),
        mobilePreset: String(d.mobilePreset || "joytime-special").slice(0, 64),
        heroAndBrandingJson: d,
      })
      .onDuplicateKeyUpdate({ set: { heroAndBrandingJson: d } });
  }
  console.log(`[Migrate] Processed ${settingsSnaps.size} settings documents.`);

  // 3. Tours
  const tourSnaps = await fsDb.collection("tours").get();
  let migratedTours = 0;
  for (const doc of tourSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId)) continue;
    const slug = String(d.slug || doc.id).toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 200);
    const normalizedStatus =
      d.status === "published" || d.status === "active"
        ? "published"
        : d.status === "pending" || d.status === "rejected"
          ? d.status
          : "draft";

    await mysql
      .insert(tours)
      .values({
        id: doc.id,
        tenantId: d.tenantId,
        slug,
        title: String(d.title || "Untitled Tour").slice(0, 255),
        description: String(d.description || ""),
        location: String(d.location || "Bali").slice(0, 180),
        duration: String(d.duration || "Full Day").slice(0, 80),
        regularPrice: toDec(d.regularPrice ?? d.price ?? 0),
        discountPrice: d.discountPrice !== undefined ? toDec(d.discountPrice) : null,
        featuredImage: d.featuredImage ? String(d.featuredImage).slice(0, 500) : null,
        status: normalizedStatus,
        isPopular: Boolean(d.isPopular || d.featured),
        packagesJson: Array.isArray(d.packages) ? d.packages : [],
        itineraryJson: typeof d.itinerary === "object" && d.itinerary ? { items: d.itinerary } : {},
        contentJson: {
          images: Array.isArray(d.images) ? d.images : [],
          highlights: Array.isArray(d.highlights) ? d.highlights : [],
          included: Array.isArray(d.included) ? d.included : [],
          excluded: Array.isArray(d.excluded) ? d.excluded : [],
        },
      })
      .onDuplicateKeyUpdate({ set: { title: String(d.title || "Untitled Tour").slice(0, 255) } });
    migratedTours++;
  }
  console.log(`[Migrate] Migrated ${migratedTours} tours.`);

  // 4. Rental Vehicles
  const vehicleSnaps = await fsDb.collection("rental_vehicles").get();
  let migratedVehicles = 0;
  for (const doc of vehicleSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId)) continue;
    const fuel = ["petrol", "diesel", "hybrid", "electric"].includes(d.fuelType) ? d.fuelType : "petrol";
    const status = ["available", "maintenance", "booked", "hidden"].includes(d.status)
      ? d.status
      : "available";
    await mysql
      .insert(rentalVehicles)
      .values({
        id: doc.id,
        tenantId: d.tenantId,
        name: String(d.name || "Vehicle").slice(0, 180),
        model: String(d.model || "").slice(0, 120),
        brand: String(d.brand || "").slice(0, 100),
        category: String(d.category || "standard_mpv").slice(0, 64),
        featuredImage: d.featuredImage ? String(d.featuredImage).slice(0, 500) : null,
        imagesJson: Array.isArray(d.images) ? d.images : [],
        passengerCapacity: Number(d.passengerCapacity ?? d.seats ?? 4),
        transmission: d.transmission === "manual" ? "manual" : "automatic",
        fuelType: fuel,
        status,
        pricingJson: d.pricing || { selfDriveDaily: Number(d.baseDailyRate ?? d.dailyRate ?? 0) },
      })
      .onDuplicateKeyUpdate({ set: { name: String(d.name || "Vehicle").slice(0, 180) } });
    migratedVehicles++;
  }
  console.log(`[Migrate] Migrated ${migratedVehicles} rental vehicles.`);

  // 5. Bookings
  const bookingSnaps = await fsDb.collection("bookings").get();
  let migratedBookings = 0;
  for (const doc of bookingSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId)) continue;
    const ref = String(d.bookingReference || doc.id.slice(0, 12).toUpperCase()).slice(0, 32);
    await mysql
      .insert(bookings)
      .values({
        id: doc.id,
        bookingReference: ref,
        tenantId: d.tenantId,
        bookingType: d.bookingType === "rental" ? "rental" : "tour",
        tourTitle: String(d.tourTitle || "Tour Booking").slice(0, 255),
        serviceDate: toDateStr(d.date || d.serviceDate),
        customerName: String(d.customerData?.fullName || d.customerName || "Guest").slice(0, 180),
        customerEmail: String(d.customerData?.email || d.customerEmail || "guest@example.com").toLowerCase(),
        customerPhone: String(d.customerData?.phone || d.customerPhone || "").slice(0, 64),
        adultsCount: Number(d.participants?.adults ?? d.adultsCount ?? 1),
        childrenCount: Number(d.participants?.children ?? d.childrenCount ?? 0),
        totalAmount: toDec(d.totalPrice ?? d.totalAmount ?? 0),
        paidAmount: toDec(d.paidAmount ?? (d.paymentStatus === "paid" ? d.totalPrice ?? 0 : 0)),
        currency: String(d.currency || "USD").slice(0, 10),
        status: ["pending", "confirmed", "cancelled", "review_required", "completed"].includes(d.status)
          ? d.status
          : "pending",
        paymentMethod: String(d.paymentMethod || "bank_transfer").slice(0, 64),
        paymentStatus: ["pending", "partial", "paid", "failed", "refunded"].includes(d.paymentStatus)
          ? d.paymentStatus
          : "pending",
      })
      .onDuplicateKeyUpdate({ set: { status: ["pending", "confirmed", "cancelled", "review_required", "completed"].includes(d.status) ? d.status : "pending" } });
    migratedBookings++;
  }
  console.log(`[Migrate] Migrated ${migratedBookings} bookings.`);

  // 6. Coupons, Reviews, Waivers, Invoices
  const couponSnaps = await fsDb.collection("coupons").get();
  for (const doc of couponSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId) || !d.code) continue;
    await mysql
      .insert(coupons)
      .values({
        id: doc.id,
        tenantId: d.tenantId,
        code: String(d.code).trim().toUpperCase().slice(0, 64),
        discountType: d.discountType === "fixed" ? "fixed" : "percentage",
        discountValue: toDec(d.discountValue ?? 0),
        minBookingValue: toDec(d.minBookingValue ?? 0),
        isActive: d.isActive !== false,
      })
      .onDuplicateKeyUpdate({ set: { isActive: d.isActive !== false } });
  }

  const reviewSnaps = await fsDb.collection("reviews").get();
  for (const doc of reviewSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId)) continue;
    await mysql
      .insert(reviews)
      .values({
        id: doc.id,
        tenantId: d.tenantId,
        userName: String(d.userName || "Traveler").slice(0, 180),
        rating: Math.min(5, Math.max(1, Number(d.rating || 5))),
        comment: String(d.comment || ""),
        status: ["pending", "approved", "rejected"].includes(d.status) ? d.status : "approved",
        isVerified: Boolean(d.isVerified),
      })
      .onDuplicateKeyUpdate({ set: { status: ["pending", "approved", "rejected"].includes(d.status) ? d.status : "approved" } });
  }

  const waiverTplSnaps = await fsDb.collection("waiver_templates").get();
  for (const doc of waiverTplSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId)) continue;
    await mysql
      .insert(waiverTemplates)
      .values({
        id: doc.id,
        tenantId: d.tenantId,
        title: String(d.title || "Liability Waiver").slice(0, 200),
        termsContent: String(d.termsContent || ""),
        isDefault: Boolean(d.isDefault),
        active: d.active !== false,
      })
      .onDuplicateKeyUpdate({ set: { title: String(d.title || "Liability Waiver").slice(0, 200) } });
  }

  const signedWaiverSnaps = await fsDb.collection("signed_waivers").get();
  for (const doc of signedWaiverSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId)) continue;
    await mysql
      .insert(signedWaivers)
      .values({
        id: doc.id,
        tenantId: d.tenantId,
        signerName: String(d.signerName || "Guest").slice(0, 180),
        signerEmail: String(d.signerEmail || "guest@example.com").toLowerCase(),
        participantsJson: Array.isArray(d.participants) ? d.participants : [],
        consentsJson: d.consents || {},
        signatureUrl: String(d.signatureUrl || ""),
        signedAt: new Date(),
        status: "valid",
      })
      .onDuplicateKeyUpdate({ set: { status: "valid" } });
  }

  const invSnaps = await fsDb.collection("invoices").get();
  for (const doc of invSnaps.docs) {
    const d = doc.data();
    if (!d.tenantId || !validTenantIds.has(d.tenantId)) continue;
    await mysql
      .insert(invoices)
      .values({
        id: doc.id,
        tenantId: d.tenantId,
        scope: d.scope === "saas_subscription" ? "saas_subscription" : "tenant_customer",
        invoiceNumber: String(d.invoiceNumber || `INV-${doc.id.slice(0, 8)}`).slice(0, 64),
        issueDate: toDateStr(d.issueDate),
        dueDate: toDateStr(d.dueDate),
        currency: String(d.currency || "USD").slice(0, 10),
        status: ["draft", "unpaid", "paid", "overdue", "cancelled"].includes(d.status) ? d.status : "unpaid",
        totalAmount: toDec(d.totalAmount ?? 0),
        customerJson: d.customer || {},
        itemsJson: Array.isArray(d.items) ? d.items : [],
      })
      .onDuplicateKeyUpdate({ set: { status: ["draft", "unpaid", "paid", "overdue", "cancelled"].includes(d.status) ? d.status : "unpaid" } });
  }

  console.log("[Migrate] Firestore -> MySQL 8.0 migration finished cleanly.");
  await closeMysqlPool();
}

runMigration().catch((err) => {
  console.error("[Migrate] Fatal migration error:", err);
  process.exit(1);
});
