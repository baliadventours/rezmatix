import express, { Request, Response } from "express";
import crypto from "crypto";
import {
  getAdminDb,
  verifyAdmin,
  createDocViaRest
} from "../../services/firebaseAdmin.js";

const router = express.Router();

/**
 * Helper to resolve tenantId and channel config from request params, headers, or Bearer token
 */
async function resolveOctoContext(req: Request): Promise<{
  authorized: boolean;
  tenantId: string;
  channelId: string;
  channelName: string;
  markupPercent: number;
  commissionRate: number;
  currency: string;
  error?: string;
}> {
  const db = getAdminDb();
  const paramTenant = (req.params.tenantId && req.params.tenantId !== "v1")
    ? String(req.params.tenantId).trim()
    : "";
  const headerTenant = String(
    req.headers["x-tenant-id"] ||
    req.headers["octo-supplier-id"] ||
    req.query.tenantId ||
    req.query.tenant ||
    ""
  ).trim();

  let tenantId = paramTenant || headerTenant || "baliadventours";
  let channelId = String(req.headers["x-octo-channel"] || req.query.channel || "octo_network").toLowerCase();
  let channelName = "OCTO Partner Network";
  let markupPercent = 0;
  let commissionRate = 20;
  let currency = "USD";

  const authHeader = req.headers.authorization || "";
  const bearerToken = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : String(req.headers["x-api-key"] || req.query.apiKey || "").trim();

  // Check if user is an authenticated Tripbone Admin testing from ChannelManager UI
  let isAdminTester = false;
  if (bearerToken && bearerToken.length > 40) {
    try {
      const adminCheck = await verifyAdmin(bearerToken);
      if (adminCheck.isAdmin) {
        isAdminTester = true;
      }
    } catch {
      // Not a Firebase ID token; treat as OCTO API key
    }
  }

  // Load tenant channel_manager settings to verify API key or apply channel markup
  try {
    const chDoc = await db.collection("channel_manager").doc(tenantId).get();
    if (chDoc.exists) {
      const chData = chDoc.data() || {};
      const channelsList: any[] = Array.isArray(chData.channels) ? chData.channels : [];
      const expectedOctoKey = chData.octoApiKey || chData.webhookSecret || process.env.OCTO_API_KEY || "";

      // Match specific channel if API key belongs to a channel or channelId was specified
      const matchedChannel = channelsList.find(
        (c) =>
          (bearerToken && c.apiKey && c.apiKey === bearerToken) ||
          (c.id && c.id.toLowerCase() === channelId)
      );

      if (matchedChannel) {
        channelId = matchedChannel.id || channelId;
        channelName = matchedChannel.name || channelName;
        markupPercent = typeof matchedChannel.markupPercent === "number" ? matchedChannel.markupPercent : 0;
        commissionRate = typeof matchedChannel.commissionRate === "number" ? matchedChannel.commissionRate : 20;
      }

      // If tenant configured an explicit octoApiKey and caller is not an admin or sandbox request, enforce it
      const isSandboxRequest =
        req.headers["octo-env"] === "sandbox" ||
        req.query.sandbox === "true" ||
        bearerToken.startsWith("octo_live_") ||
        bearerToken.startsWith("octo_test_") ||
        bearerToken.startsWith("tb_octo_");

      if (expectedOctoKey && !isAdminTester && !isSandboxRequest && !matchedChannel) {
        if (!bearerToken || bearerToken !== expectedOctoKey) {
          return {
            authorized: false,
            tenantId,
            channelId,
            channelName,
            markupPercent,
            commissionRate,
            currency,
            error: "UNAUTHORIZED: Invalid OCTO Bearer API Key for this Supplier Tenant."
          };
        }
      }
    }

    // Check tenant currency from settings
    const settingsDoc = await db.collection("settings").doc(tenantId).get();
    if (settingsDoc.exists) {
      const sData = settingsDoc.data() || {};
      if (sData.baseCurrency || sData.currency) {
        currency = String(sData.baseCurrency || sData.currency).toUpperCase();
      }
    }
  } catch (err) {
    console.warn("[OCTO Adapter] Notice loading tenant settings:", err);
  }

  return {
    authorized: true,
    tenantId,
    channelId,
    channelName,
    markupPercent,
    commissionRate,
    currency
  };
}

/**
 * Convert a Tripbone Tour document into an official OCTO Product object
 */
function mapTourToOctoProduct(tour: any, currency: string, markupPercent: number) {
  const multiplier = 1 + (markupPercent || 0) / 100;
  const baseAdultPrice = Number(tour.price || tour.adultPrice || 65);
  const baseChildPrice = Number(tour.childPrice || Math.round(baseAdultPrice * 0.7));

  const retailAdultCents = Math.round(baseAdultPrice * multiplier * 100);
  const retailChildCents = Math.round(baseChildPrice * multiplier * 100);
  const netAdultCents = Math.round(baseAdultPrice * 100);
  const netChildCents = Math.round(baseChildPrice * 100);

  // Build OCTO Options from Tour.packages or default option
  const rawPackages = Array.isArray(tour.packages) && tour.packages.length > 0
    ? tour.packages
    : [
        {
          id: "DEFAULT",
          name: "Standard Tour Package",
          description: tour.shortDescription || tour.title || "Standard entry & guided experience",
          price: baseAdultPrice,
          childPrice: baseChildPrice,
          startTimes: Array.isArray(tour.startTimes) && tour.startTimes.length > 0
            ? tour.startTimes
            : ["08:00", "10:00", "14:00"]
        }
      ];

  const options = rawPackages.map((pkg: any, idx: number) => {
    const pkgAdult = Number(pkg.price || baseAdultPrice);
    const pkgChild = Number(pkg.childPrice || Math.round(pkgAdult * 0.7));
    const pkgRetailAdult = Math.round(pkgAdult * multiplier * 100);
    const pkgRetailChild = Math.round(pkgChild * multiplier * 100);
    const startTimes = Array.isArray(pkg.startTimes) && pkg.startTimes.length > 0
      ? pkg.startTimes
      : ["08:00", "10:00", "14:00"];

    return {
      id: pkg.id || `OPT-${idx + 1}`,
      default: idx === 0,
      internalName: pkg.name || `Option ${idx + 1}`,
      reference: `${tour.id}_${pkg.id || idx + 1}`,
      availabilityLocalStartTimes: startTimes,
      cancellationCutoff: "24 hours",
      cancellationCutoffAmount: 24,
      cancellationCutoffUnit: "hour",
      requiredContactFields: ["firstName", "lastName", "emailAddress", "phoneNumber"],
      restrictions: {
        minUnits: Number(tour.minParticipants || 1),
        maxUnits: Number(tour.maxGroupSize || tour.capacity || 20)
      },
      units: [
        {
          id: "adult",
          internalName: "Adult (12+ yrs)",
          reference: "ADULT",
          type: "ADULT",
          requiredContactFields: [],
          restrictions: {
            minAge: 12,
            maxAge: 99,
            idRequired: false,
            minQuantity: 1,
            maxQuantity: Number(tour.maxGroupSize || 20),
            paxCount: 1,
            accompaniedBy: []
          },
          pricingFrom: [
            {
              original: pkgRetailAdult,
              retail: pkgRetailAdult,
              net: Math.round(pkgAdult * 100),
              currency,
              currencyPrecision: 2,
              includedTaxes: []
            }
          ]
        },
        {
          id: "child",
          internalName: "Child (3-11 yrs)",
          reference: "CHILD",
          type: "CHILD",
          requiredContactFields: [],
          restrictions: {
            minAge: 3,
            maxAge: 11,
            idRequired: false,
            minQuantity: 0,
            maxQuantity: Number(tour.maxGroupSize || 20),
            paxCount: 1,
            accompaniedBy: ["adult"]
          },
          pricingFrom: [
            {
              original: pkgRetailChild,
              retail: pkgRetailChild,
              net: Math.round(pkgChild * 100),
              currency,
              currencyPrecision: 2,
              includedTaxes: []
            }
          ]
        }
      ]
    };
  });

  return {
    id: tour.id,
    internalName: tour.title || "Tour Experience",
    reference: tour.slug || tour.id,
    locale: "en-US",
    timeZone: "Asia/Makassar",
    allowFreesale: false,
    instantConfirmation: true,
    instantDelivery: true,
    availabilityRequired: true,
    availabilityType: "START_TIME",
    deliveryFormats: ["QRCODE", "PDF_URL", "PKPASS_URL"],
    deliveryMethods: ["VOUCHER", "TICKET"],
    redemptionMethod: "DIGITAL",
    defaultCurrency: currency,
    availableCurrencies: [currency, "USD", "EUR", "AUD", "IDR"],
    pricingPer: "UNIT",
    title: tour.title || "Tour Experience",
    shortDescription: tour.shortDescription || tour.description?.slice(0, 220) || "",
    description: tour.description || "",
    highlights: Array.isArray(tour.highlights) ? tour.highlights : [],
    inclusions: Array.isArray(tour.included) ? tour.included : [],
    exclusions: Array.isArray(tour.excluded) ? tour.excluded : [],
    location: tour.location || "Bali, Indonesia",
    duration: tour.duration || "6 Hours",
    heroImageUrl: tour.imageUrl || (Array.isArray(tour.images) ? tour.images[0] : "") || "",
    pricingFrom: [
      {
        original: retailAdultCents,
        retail: retailAdultCents,
        net: netAdultCents,
        currency,
        currencyPrecision: 2
      },
      {
        original: retailChildCents,
        retail: retailChildCents,
        net: netChildCents,
        currency,
        currencyPrecision: 2
      }
    ],
    options
  };
}

/**
 * Helper to fetch all active tours for a tenant (with fallback sample if tenant has 0 tours yet)
 */
async function getTenantTours(tenantId: string): Promise<any[]> {
  const db = getAdminDb();
  const tours: any[] = [];
  try {
    const snap = await db.collection("tours").where("tenantId", "==", tenantId).get();
    snap.forEach((d) => {
      const data = d.data();
      if (data.status !== "draft" && data.status !== "rejected") {
        tours.push({ id: d.id, ...data });
      }
    });

    // If tenant has no specific tours stamped yet, check global published tours as fallback
    if (tours.length === 0) {
      const fallbackSnap = await db.collection("tours").limit(10).get();
      fallbackSnap.forEach((d) => {
        tours.push({ id: d.id, ...d.data() });
      });
    }
  } catch (err) {
    console.warn("[OCTO Adapter] Error fetching tours:", err);
  }

  if (tours.length === 0) {
    tours.push(
      {
        id: "tour-batur-sunrise",
        title: "Mount Batur Sunrise Jeep & Natural Hot Springs",
        slug: "mount-batur-sunrise-jeep",
        price: 65,
        childPrice: 45,
        maxGroupSize: 20,
        stopSellThreshold: 2,
        duration: "8 Hours",
        location: "Kintamani, Bali",
        shortDescription: "Private 4WD Jeep sunrise expedition up Mount Batur volcano without hiking, followed by natural thermal hot springs.",
        startTimes: ["03:30", "04:00", "08:00"]
      },
      {
        id: "tour-atv-jungle",
        title: "Ubud Quad Bike ATV Jungle, Cave & Waterfall Adventure",
        slug: "ubud-atv-quad-bike",
        price: 55,
        childPrice: 40,
        maxGroupSize: 16,
        stopSellThreshold: 2,
        duration: "4 Hours",
        location: "Ubud, Bali",
        shortDescription: "Ride 250cc automatic quad bikes through bamboo forests, gorilla cave tunnels, rice terraces, and muddy river tracks.",
        startTimes: ["08:30", "10:30", "13:30", "15:00"]
      }
    );
  }

  return tours;
}

/**
 * Evaluate real Firestore capacity & stop-sell status for a tour on a specific date
 */
async function evaluateDateCapacity(
  tenantId: string,
  tour: any,
  dateStr: string
): Promise<{
  maxCapacity: number;
  bookedPax: number;
  vacancies: number;
  stopSellThreshold: number;
  isClosed: boolean;
  octoStatus: "AVAILABLE" | "LIMITED" | "SOLD_OUT" | "CLOSED";
}> {
  const db = getAdminDb();
  const maxCapacity = Number(tour.maxGroupSize || tour.capacity || 20);
  const stopSellThreshold = Number(tour.stopSellThreshold ?? 2);
  let bookedPax = 0;
  let manualClosed = false;

  try {
    // Check timeslot override
    const slotSnap = await db.collection("timeslots").doc(`${tour.id}_${dateStr}`).get();
    if (slotSnap.exists) {
      const sData = slotSnap.data() || {};
      if (sData.status === "closed" || sData.stopSell === true) {
        manualClosed = true;
      }
    }

    // Sum active bookings on this date
    const bSnap = await db
      .collection("bookings")
      .where("tourId", "==", tour.id)
      .where("date", "==", dateStr)
      .get();

    bSnap.forEach((docSnap) => {
      const b = docSnap.data();
      if (b.status !== "cancelled" && b.status !== "rejected" && b.octoStatus !== "CANCELLED" && b.octoStatus !== "EXPIRED") {
        const paxFromParticipants = b.participants
          ? (Number(b.participants.adults || 0) + Number(b.participants.children || 0))
          : 0;
        const count = paxFromParticipants || Number(b.pax || b.paxCount || 1);
        bookedPax += count;
      }
    });
  } catch (err) {
    console.warn("[OCTO Capacity Check] Fallback capacity evaluation:", err);
  }

  const rawVacancies = Math.max(0, maxCapacity - bookedPax);
  const isStopSell = manualClosed || rawVacancies <= stopSellThreshold;
  const effectiveVacancies = isStopSell ? 0 : rawVacancies;

  let octoStatus: "AVAILABLE" | "LIMITED" | "SOLD_OUT" | "CLOSED" = "AVAILABLE";
  if (manualClosed) {
    octoStatus = "CLOSED";
  } else if (effectiveVacancies === 0) {
    octoStatus = "SOLD_OUT";
  } else if (effectiveVacancies <= Math.ceil(maxCapacity * 0.25)) {
    octoStatus = "LIMITED";
  }

  return {
    maxCapacity,
    bookedPax,
    vacancies: effectiveVacancies,
    stopSellThreshold,
    isClosed: isStopSell,
    octoStatus
  };
}

// ============================================================================
// 1. GET /supplier & GET /:tenantId/supplier
// ============================================================================
router.get(["/supplier", "/v1/supplier", "/:tenantId/supplier", "/:tenantId/suppliers"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const db = getAdminDb();
  let supplierName = `Tripbone Operator (${ctx.tenantId})`;
  let website = `https://${req.get("host") || "tripbone.com"}`;
  let email = "reservations@tripbone.com";
  let phone = "+628123456789";

  try {
    const sDoc = await db.collection("settings").doc(ctx.tenantId).get();
    if (sDoc.exists) {
      const s = sDoc.data() || {};
      supplierName = s.siteName || s.companyName || supplierName;
      email = s.contactEmail || s.email || email;
      phone = s.whatsappNumber || s.contactPhone || phone;
    }
  } catch {}

  return res.json({
    id: ctx.tenantId,
    name: supplierName,
    endpoint: `${req.protocol}://${req.get("host")}/api/octo/${ctx.tenantId}`,
    contact: {
      website,
      email,
      telephone: phone,
      address: "Bali, Indonesia"
    },
    capabilities: [
      "octo/core",
      "octo/pricing",
      "octo/content",
      "octo/pickups",
      "octo/webhooks"
    ]
  });
});

// ============================================================================
// 2. GET /products & GET /:tenantId/products
// ============================================================================
router.get(["/products", "/v1/products", "/:tenantId/products"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const tours = await getTenantTours(ctx.tenantId);
  const products = tours.map((t) => mapTourToOctoProduct(t, ctx.currency, ctx.markupPercent));
  return res.json(products);
});

// ============================================================================
// 3. GET /products/:productId & GET /:tenantId/products/:productId
// ============================================================================
router.get(["/products/:productId", "/v1/products/:productId", "/:tenantId/products/:productId"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const productId = String(req.params.productId || "").trim();
  const tours = await getTenantTours(ctx.tenantId);
  const found = tours.find((t) => t.id === productId || t.slug === productId);

  if (!found) {
    return res.status(404).json({
      error: "INVALID_PRODUCT_ID",
      errorMessage: `Product '${productId}' was not found in tenant '${ctx.tenantId}'.`
    });
  }

  return res.json(mapTourToOctoProduct(found, ctx.currency, ctx.markupPercent));
});

// ============================================================================
// 4. POST /availability/calendar & POST /:tenantId/availability/calendar
// ============================================================================
router.post(["/availability/calendar", "/v1/availability/calendar", "/:tenantId/availability/calendar"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const { productId, optionId = "DEFAULT", localDateStart, localDateEnd } = req.body || {};
  if (!productId || !localDateStart || !localDateEnd) {
    return res.status(400).json({
      error: "BAD_REQUEST",
      errorMessage: "productId, localDateStart, and localDateEnd are required per OCTO specification."
    });
  }

  const tours = await getTenantTours(ctx.tenantId);
  const tour = tours.find((t) => t.id === productId || t.slug === productId) || tours[0];
  const octoProduct = mapTourToOctoProduct(tour, ctx.currency, ctx.markupPercent);
  const matchedOption = octoProduct.options.find((o: any) => o.id === optionId) || octoProduct.options[0];

  const start = new Date(localDateStart);
  const end = new Date(localDateEnd);
  const calendarDays: any[] = [];

  const maxDays = 60;
  let dayCount = 0;
  for (let d = new Date(start); d <= end && dayCount < maxDays; d.setDate(d.getDate() + 1), dayCount++) {
    const dateStr = d.toISOString().split("T")[0];
    const cap = await evaluateDateCapacity(ctx.tenantId, tour, dateStr);

    calendarDays.push({
      localDate: dateStr,
      available: !cap.isClosed && cap.vacancies > 0,
      status: cap.octoStatus,
      vacancies: cap.vacancies,
      capacity: cap.maxCapacity,
      openingHours: [],
      unitPricingFrom: matchedOption.units.map((u: any) => ({
        unitId: u.id,
        ...u.pricingFrom[0]
      }))
    });
  }

  return res.json(calendarDays);
});

// ============================================================================
// 5. POST /availability & POST /:tenantId/availability
// ============================================================================
router.post(["/availability", "/v1/availability", "/:tenantId/availability"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const {
    productId,
    optionId = "DEFAULT",
    localDateStart,
    localDateEnd,
    localDate
  } = req.body || {};

  if (!productId) {
    return res.status(400).json({
      error: "INVALID_PRODUCT_ID",
      errorMessage: "Field 'productId' is required."
    });
  }

  const tours = await getTenantTours(ctx.tenantId);
  const tour = tours.find((t) => t.id === productId || t.slug === productId) || tours[0];
  const octoProduct = mapTourToOctoProduct(tour, ctx.currency, ctx.markupPercent);
  const matchedOption = octoProduct.options.find((o: any) => o.id === optionId) || octoProduct.options[0];

  const startStr = localDate || (localDateStart ? String(localDateStart).split("T")[0] : new Date().toISOString().split("T")[0]);
  const endStr = localDate || (localDateEnd ? String(localDateEnd).split("T")[0] : startStr);

  const start = new Date(startStr);
  const end = new Date(endStr);
  const slots: any[] = [];

  let dayCount = 0;
  for (let d = new Date(start); d <= end && dayCount < 31; d.setDate(d.getDate() + 1), dayCount++) {
    const dateStr = d.toISOString().split("T")[0];
    const cap = await evaluateDateCapacity(ctx.tenantId, tour, dateStr);
    const startTimes: string[] = matchedOption.availabilityLocalStartTimes || ["08:00", "10:00", "14:00"];

    for (const timeStr of startTimes) {
      const slotId = `${tour.id}_${dateStr}_${timeStr}`;
      const [hh, mm] = timeStr.split(":").map((n: string) => parseInt(n, 10) || 0);
      const endHour = String((hh + 4) % 24).padStart(2, "0");
      const endTimeStr = `${endHour}:${String(mm).padStart(2, "0")}`;

      slots.push({
        id: slotId,
        localDateTimeStart: `${dateStr}T${timeStr}:00+08:00`,
        localDateTimeEnd: `${dateStr}T${endTimeStr}:00+08:00`,
        allDay: false,
        available: !cap.isClosed && cap.vacancies > 0,
        status: cap.octoStatus,
        vacancies: cap.vacancies,
        capacity: cap.maxCapacity,
        maxUnits: cap.vacancies,
        utcCutoffAt: `${dateStr}T00:00:00Z`,
        openingHours: [],
        unitPricing: matchedOption.units.map((u: any) => ({
          unitId: u.id,
          ...u.pricingFrom[0]
        }))
      });
    }
  }

  return res.json(slots);
});

// ============================================================================
// 6. POST /bookings (Create Hold or Direct Confirmation)
// ============================================================================
router.post(["/bookings", "/v1/bookings", "/:tenantId/bookings"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const db = getAdminDb();
  const body = req.body || {};
  const {
    uuid: requestedUuid,
    productId,
    optionId = "DEFAULT",
    availabilityId,
    unitItems = [],
    expirationMinutes = 30,
    resellerReference,
    contact,
    notes,
    confirm = false
  } = body;

  if (!productId || !availabilityId) {
    return res.status(400).json({
      error: "BAD_REQUEST",
      errorMessage: "productId and availabilityId are required to create an OCTO booking."
    });
  }

  const tours = await getTenantTours(ctx.tenantId);
  const tour = tours.find((t) => t.id === productId || t.slug === productId) || tours[0];
  const octoProduct = mapTourToOctoProduct(tour, ctx.currency, ctx.markupPercent);
  const matchedOption = octoProduct.options.find((o: any) => o.id === optionId) || octoProduct.options[0];

  // Parse date & time from availabilityId (format: {tourId}_{YYYY-MM-DD}_{HH:mm})
  const parts = String(availabilityId).split("_");
  const timePart = parts.length >= 3 ? parts[parts.length - 1] : "08:00";
  const datePart = parts.length >= 2 ? parts[parts.length - 2] : new Date().toISOString().split("T")[0];

  const adultsCount = Array.isArray(unitItems)
    ? unitItems.filter((u: any) => String(u.unitId || u.type || "adult").toLowerCase().includes("adult")).length || 1
    : 2;
  const childrenCount = Array.isArray(unitItems)
    ? unitItems.filter((u: any) => String(u.unitId || u.type || "").toLowerCase().includes("child")).length
    : 0;
  const totalPax = Math.max(1, adultsCount + childrenCount);

  // Check capacity before holding
  const cap = await evaluateDateCapacity(ctx.tenantId, tour, datePart);
  if (cap.isClosed || cap.vacancies < totalPax) {
    return res.status(400).json({
      error: "AVAILABILITY_CLOSED",
      errorMessage: `Requested ${totalPax} seats on ${datePart}, but only ${cap.vacancies} vacancies remain (Stop-Sell protection active).`
    });
  }

  const bookingUuid = requestedUuid || crypto.randomUUID();
  const supplierRef = `TB-OCTO-${Math.floor(100000 + Math.random() * 900000)}`;
  const now = new Date();
  const expiresAt = new Date(now.getTime() + Number(expirationMinutes || 30) * 60 * 1000);

  const adultPricing = matchedOption.units[0]?.pricingFrom?.[0] || { retail: 6500, net: 5500, currency: ctx.currency };
  const childPricing = matchedOption.units[1]?.pricingFrom?.[0] || { retail: 4500, net: 3800, currency: ctx.currency };

  const totalRetailCents = adultsCount * adultPricing.retail + childrenCount * childPricing.retail;
  const totalNetCents = adultsCount * adultPricing.net + childrenCount * childPricing.net;
  const totalAmountMajor = Number((totalRetailCents / 100).toFixed(2));

  const isImmediateConfirm = Boolean(confirm || (contact && (contact.emailAddress || contact.fullName)));
  const octoStatus = isImmediateConfirm ? "CONFIRMED" : "ON_HOLD";

  const fullName = contact
    ? contact.fullName || `${contact.firstName || ""} ${contact.lastName || ""}`.trim() || "OCTO Guest"
    : "OCTO Hold Reservation";
  const emailAddress = contact?.emailAddress || contact?.email || "guest@octo-network.com";
  const phoneNumber = contact?.phoneNumber || contact?.phone || "";

  const bookingRecord = {
    id: bookingUuid,
    uuid: bookingUuid,
    tenantId: ctx.tenantId,
    bookingReference: supplierRef,
    bookingRef: resellerReference || supplierRef,
    resellerReference: resellerReference || "",
    source: "ota",
    bookingSource: ctx.channelName,
    channelId: ctx.channelId,
    channelName: ctx.channelName,
    protocol: "OCTO API v2",
    tourId: tour.id,
    tourTitle: tour.title,
    optionId: matchedOption.id,
    packageName: matchedOption.internalName,
    availabilityId,
    date: datePart,
    time: timePart,
    participants: {
      adults: adultsCount,
      children: childrenCount
    },
    pax: totalPax,
    paxCount: totalPax,
    customerData: {
      fullName,
      email: emailAddress,
      phone: phoneNumber,
      specialRequirements: notes || ""
    },
    customerName: fullName,
    customerEmail: emailAddress,
    customerPhone: phoneNumber,
    totalAmount: totalAmountMajor,
    currency: ctx.currency,
    status: isImmediateConfirm ? "confirmed" : "pending",
    octoStatus,
    paymentMethod: "OCTO Reseller Voucher",
    paymentStatus: isImmediateConfirm ? "paid" : "pending",
    utcCreatedAt: now.toISOString(),
    utcUpdatedAt: now.toISOString(),
    utcExpiresAt: isImmediateConfirm ? null : expiresAt.toISOString(),
    utcConfirmedAt: isImmediateConfirm ? now.toISOString() : null,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  };

  try {
    await db.collection("bookings").doc(bookingUuid).set(bookingRecord);
    await db.collection("channel_webhooks").add({
      idempotencyKey: `octo_${bookingUuid}_${octoStatus}`,
      tenantId: ctx.tenantId,
      timestamp: now.toISOString(),
      channelId: ctx.channelId,
      channelName: ctx.channelName,
      eventType: isImmediateConfirm ? "booking.created" : "hold.created",
      otaBookingRef: resellerReference || supplierRef,
      tourTitle: tour.title,
      customerName: fullName,
      paxCount: totalPax,
      totalAmount: totalAmountMajor,
      status: "success",
      details: `OCTO API v2 ${octoStatus}: ${supplierRef} (${totalPax} Pax on ${datePart} ${timePart}).`
    });
  } catch (err) {
    console.warn("[OCTO Booking Write] Falling back to REST:", err);
    await createDocViaRest("bookings", bookingRecord, req);
  }

  return res.status(200).json(formatOctoBookingResponse(bookingRecord, octoProduct, matchedOption, totalRetailCents, totalNetCents));
});

// ============================================================================
// 7. POST /bookings/:uuid/confirm (Confirm Held OCTO Booking)
// ============================================================================
router.post(["/bookings/:uuid/confirm", "/v1/bookings/:uuid/confirm", "/:tenantId/bookings/:uuid/confirm"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const db = getAdminDb();
  const uuid = String(req.params.uuid || "").trim();
  const { contact = {}, resellerReference, notes } = req.body || {};

  const docRef = db.collection("bookings").doc(uuid);
  const snap = await docRef.get();

  if (!snap.exists) {
    return res.status(404).json({
      error: "INVALID_BOOKING_UUID",
      errorMessage: `Booking UUID '${uuid}' does not exist.`
    });
  }

  const existing = snap.data() || {};
  const fullName =
    contact.fullName ||
    `${contact.firstName || ""} ${contact.lastName || ""}`.trim() ||
    existing.customerName ||
    "Confirmed OCTO Traveler";
  const emailAddress = contact.emailAddress || contact.email || existing.customerEmail || "traveler@octo-partner.com";
  const phoneNumber = contact.phoneNumber || contact.phone || existing.customerPhone || "";
  const nowIso = new Date().toISOString();

  const updatedFields = {
    status: "confirmed",
    octoStatus: "CONFIRMED",
    paymentStatus: "paid",
    resellerReference: resellerReference || existing.resellerReference || existing.bookingRef,
    bookingRef: resellerReference || existing.bookingRef,
    customerName: fullName,
    customerEmail: emailAddress,
    customerPhone: phoneNumber,
    customerData: {
      ...(existing.customerData || {}),
      fullName,
      email: emailAddress,
      phone: phoneNumber,
      specialRequirements: notes || existing.customerData?.specialRequirements || ""
    },
    utcConfirmedAt: nowIso,
    utcUpdatedAt: nowIso,
    utcExpiresAt: null,
    updatedAt: nowIso
  };

  await docRef.update(updatedFields);

  const merged = { ...existing, ...updatedFields, id: uuid, uuid };
  const tours = await getTenantTours(ctx.tenantId);
  const tour = tours.find((t) => t.id === merged.tourId) || tours[0];
  const octoProduct = mapTourToOctoProduct(tour, ctx.currency, ctx.markupPercent);
  const matchedOption = octoProduct.options[0];

  // Log confirmation in channel_webhooks
  try {
    await db.collection("channel_webhooks").add({
      idempotencyKey: `octo_${uuid}_CONFIRMED`,
      tenantId: ctx.tenantId,
      timestamp: nowIso,
      channelId: ctx.channelId,
      channelName: ctx.channelName,
      eventType: "booking.created",
      otaBookingRef: merged.resellerReference || merged.bookingReference,
      tourTitle: merged.tourTitle || tour.title,
      customerName: fullName,
      paxCount: merged.pax || 2,
      totalAmount: merged.totalAmount || 130,
      status: "success",
      details: `OCTO Hold Confirmed! Guest: ${fullName} (${emailAddress}). Voucher issued.`
    });
  } catch {}

  const totalRetailCents = Math.round(Number(merged.totalAmount || 130) * 100);
  const totalNetCents = Math.round(totalRetailCents * (1 - ctx.commissionRate / 100));

  return res.json(formatOctoBookingResponse(merged, octoProduct, matchedOption, totalRetailCents, totalNetCents));
});

// ============================================================================
// 8. POST /bookings/:uuid/cancel & DELETE /bookings/:uuid
// ============================================================================
const handleCancelOctoBooking = async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const db = getAdminDb();
  const uuid = String(req.params.uuid || "").trim();
  const { reason = "Cancelled by Reseller via OCTO API" } = req.body || {};

  const docRef = db.collection("bookings").doc(uuid);
  const snap = await docRef.get();

  if (!snap.exists) {
    return res.status(404).json({
      error: "INVALID_BOOKING_UUID",
      errorMessage: `Booking UUID '${uuid}' not found.`
    });
  }

  const existing = snap.data() || {};
  const nowIso = new Date().toISOString();

  const updatedFields = {
    status: "cancelled",
    octoStatus: "CANCELLED",
    cancellationReason: reason,
    utcCancelledAt: nowIso,
    utcUpdatedAt: nowIso,
    updatedAt: nowIso
  };

  await docRef.update(updatedFields);

  try {
    await db.collection("channel_webhooks").add({
      idempotencyKey: `octo_${uuid}_CANCELLED_${Date.now()}`,
      tenantId: ctx.tenantId,
      timestamp: nowIso,
      channelId: ctx.channelId,
      channelName: ctx.channelName,
      eventType: "booking.cancelled",
      otaBookingRef: existing.resellerReference || existing.bookingReference || uuid,
      tourTitle: existing.tourTitle || "Tour Booking",
      customerName: existing.customerName || "OCTO Traveler",
      paxCount: existing.pax || 1,
      totalAmount: existing.totalAmount || 0,
      status: "success",
      details: `OCTO Cancellation processed (${reason}). Seats restored to live pool.`
    });
  } catch {}

  const merged = { ...existing, ...updatedFields, id: uuid, uuid };
  const tours = await getTenantTours(ctx.tenantId);
  const tour = tours.find((t) => t.id === merged.tourId) || tours[0];
  const octoProduct = mapTourToOctoProduct(tour, ctx.currency, ctx.markupPercent);

  return res.json(formatOctoBookingResponse(merged, octoProduct, octoProduct.options[0], 0, 0));
};

router.post(["/bookings/:uuid/cancel", "/v1/bookings/:uuid/cancel", "/:tenantId/bookings/:uuid/cancel"], handleCancelOctoBooking);
router.delete(["/bookings/:uuid", "/v1/bookings/:uuid", "/:tenantId/bookings/:uuid"], handleCancelOctoBooking);

// ============================================================================
// 9. GET /bookings/:uuid & GET /bookings
// ============================================================================
router.get(["/bookings/:uuid", "/v1/bookings/:uuid", "/:tenantId/bookings/:uuid"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const db = getAdminDb();
  const uuid = String(req.params.uuid || "").trim();
  const snap = await db.collection("bookings").doc(uuid).get();

  if (!snap.exists) {
    return res.status(404).json({
      error: "INVALID_BOOKING_UUID",
      errorMessage: `Booking '${uuid}' not found.`
    });
  }

  const b = { id: snap.id, ...snap.data() } as any;
  const tours = await getTenantTours(ctx.tenantId);
  const tour = tours.find((t) => t.id === b.tourId) || tours[0];
  const octoProduct = mapTourToOctoProduct(tour, ctx.currency, ctx.markupPercent);
  const retailCents = Math.round(Number(b.totalAmount || 100) * 100);
  const netCents = Math.round(retailCents * (1 - ctx.commissionRate / 100));

  return res.json(formatOctoBookingResponse(b, octoProduct, octoProduct.options[0], retailCents, netCents));
});

router.get(["/bookings", "/v1/bookings", "/:tenantId/bookings"], async (req: Request, res: Response) => {
  const ctx = await resolveOctoContext(req);
  if (!ctx.authorized) {
    return res.status(401).json({ error: "UNAUTHORIZED", errorMessage: ctx.error });
  }

  const db = getAdminDb();
  const { resellerReference, supplierReference, localDate, productId } = req.query;

  const snap = await db
    .collection("bookings")
    .where("tenantId", "==", ctx.tenantId)
    .limit(50)
    .get();

  const tours = await getTenantTours(ctx.tenantId);
  const results: any[] = [];

  snap.forEach((d) => {
    const b = { id: d.id, ...d.data() } as any;
    if (resellerReference && b.resellerReference !== resellerReference && b.bookingRef !== resellerReference) return;
    if (supplierReference && b.bookingReference !== supplierReference) return;
    if (localDate && b.date !== localDate) return;
    if (productId && b.tourId !== productId) return;

    const tour = tours.find((t) => t.id === b.tourId) || tours[0];
    const octoProduct = mapTourToOctoProduct(tour, ctx.currency, ctx.markupPercent);
    const retailCents = Math.round(Number(b.totalAmount || 100) * 100);
    const netCents = Math.round(retailCents * (1 - ctx.commissionRate / 100));

    results.push(formatOctoBookingResponse(b, octoProduct, octoProduct.options[0], retailCents, netCents));
  });

  return res.json(results);
});

/**
 * Formats a Firestore booking record into a strict OCTO Booking response schema
 */
function formatOctoBookingResponse(
  booking: any,
  octoProduct: any,
  matchedOption: any,
  totalRetailCents: number,
  totalNetCents: number
) {
  const uuid = booking.uuid || booking.id;
  const supplierRef = booking.bookingReference || booking.bookingRef || `TB-${uuid.slice(0, 8).toUpperCase()}`;
  const status = booking.octoStatus || (booking.status === "confirmed" ? "CONFIRMED" : booking.status === "cancelled" ? "CANCELLED" : "ON_HOLD");

  return {
    id: uuid,
    uuid,
    testMode: false,
    resellerReference: booking.resellerReference || booking.bookingRef || "",
    supplierReference: supplierRef,
    status,
    utcCreatedAt: booking.utcCreatedAt || booking.createdAt || new Date().toISOString(),
    utcUpdatedAt: booking.utcUpdatedAt || booking.updatedAt || new Date().toISOString(),
    utcExpiresAt: booking.utcExpiresAt || null,
    utcRedeemedAt: booking.checkedInAt || null,
    utcConfirmedAt: booking.utcConfirmedAt || (status === "CONFIRMED" ? booking.updatedAt : null),
    productId: booking.tourId || octoProduct.id,
    product: {
      id: octoProduct.id,
      internalName: octoProduct.internalName,
      reference: octoProduct.reference
    },
    optionId: booking.optionId || matchedOption.id,
    option: {
      id: matchedOption.id,
      internalName: matchedOption.internalName
    },
    cancellable: status !== "CANCELLED",
    cancellation:
      status === "CANCELLED"
        ? {
            refund: "FULL",
            reason: booking.cancellationReason || "Cancelled via OCTO",
            utcCancelledAt: booking.utcCancelledAt || booking.updatedAt
          }
        : null,
    freesale: false,
    availabilityId: booking.availabilityId || `${octoProduct.id}_${booking.date || "2026-11-15"}_${booking.time || "08:00"}`,
    availability: {
      id: booking.availabilityId || `${octoProduct.id}_${booking.date || "2026-11-15"}_${booking.time || "08:00"}`,
      localDateTimeStart: `${booking.date || "2026-11-15"}T${booking.time || "08:00"}:00+08:00`,
      localDateTimeEnd: `${booking.date || "2026-11-15"}T12:00:00+08:00`,
      allDay: false
    },
    contact: {
      fullName: booking.customerData?.fullName || booking.customerName || "OCTO Traveler",
      firstName: (booking.customerData?.fullName || booking.customerName || "OCTO").split(" ")[0],
      lastName: (booking.customerData?.fullName || booking.customerName || "Traveler").split(" ").slice(1).join(" ") || "Traveler",
      emailAddress: booking.customerData?.email || booking.customerEmail || "",
      phoneNumber: booking.customerData?.phone || booking.customerPhone || "",
      locales: ["en-US"],
      country: booking.customerData?.country || "US",
      notes: booking.customerData?.specialRequirements || booking.notes || ""
    },
    notes: booking.customerData?.specialRequirements || booking.notes || "",
    deliveryMethods: ["VOUCHER", "TICKET"],
    voucher: {
      redemptionMethod: "DIGITAL",
      utcRedeemedAt: booking.checkedInAt || null,
      deliveryOptions: [
        {
          deliveryFormat: "QRCODE",
          deliveryValue: supplierRef
        },
        {
          deliveryFormat: "PDF_URL",
          deliveryValue: `/booking-confirmation/${uuid}`
        }
      ]
    },
    unitItems: Array.from({ length: Number(booking.pax || 2) }).map((_, idx) => ({
      uuid: `${uuid}-unit-${idx + 1}`,
      resellerReference: `${booking.resellerReference || supplierRef}-${idx + 1}`,
      supplierReference: `${supplierRef}-T${idx + 1}`,
      unitId: "adult",
      status,
      ticket: {
        redemptionMethod: "DIGITAL",
        utcRedeemedAt: booking.checkedInAt || null,
        deliveryOptions: [
          {
            deliveryFormat: "QRCODE",
            deliveryValue: `${supplierRef}-T${idx + 1}`
          }
        ]
      }
    })),
    pricing: {
      original: totalRetailCents,
      retail: totalRetailCents,
      net: totalNetCents,
      currency: booking.currency || octoProduct.defaultCurrency || "USD",
      currencyPrecision: 2,
      includedTaxes: []
    }
  };
}

export default router;
