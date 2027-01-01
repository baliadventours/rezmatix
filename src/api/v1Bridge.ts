import { v1Api } from "./index";

export interface CompatDocSnapshot {
  id: string;
  exists: () => boolean;
  data: () => Record<string, any> | undefined;
}

export interface CompatQuerySnapshot {
  docs: CompatDocSnapshot[];
  empty: boolean;
  size: number;
  forEach: (cb: (doc: CompatDocSnapshot) => void) => void;
}

function makeDocSnap(row: Record<string, any> | null | undefined, fallbackId = ""): CompatDocSnapshot {
  if (!row) {
    return {
      id: fallbackId,
      exists: () => false,
      data: () => undefined,
    };
  }
  const normalized = normalizeRowForLegacyUi(row);
  const id = String(normalized.id || normalized.uid || fallbackId);
  return {
    id,
    exists: () => true,
    data: () => normalized,
  };
}

function makeQuerySnap(rows: Record<string, any>[]): CompatQuerySnapshot {
  const docs = (Array.isArray(rows) ? rows : []).map((r) => makeDocSnap(r));
  return {
    docs,
    empty: docs.length === 0,
    size: docs.length,
    forEach: (cb) => docs.forEach(cb),
  };
}

/**
 * Translates camelCase MySQL / Drizzle columns into the exact field names expected
 * by existing Storefront & Admin UI components so every screen renders cleanly.
 */
function normalizeRowForLegacyUi(row: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = { ...row };

  // Coerce MySQL DECIMAL string columns to real numbers so .toFixed() and math never crash
  const numericFields = [
    "rating",
    "reviewCount",
    "regularPrice",
    "discountPrice",
    "basePrice",
    "price",
    "totalAmount",
    "totalPrice",
    "subtotal",
    "discountAmount",
    "paidAmount",
    "discountRate",
    "commissionRate",
    "monthlyPrice",
    "annualPrice",
    "lifetimePrice",
    "maxTours",
    "maxBookings",
    "maxBookingsPerMonth",
  ];
  for (const field of numericFields) {
    if (field in out && out[field] !== null && out[field] !== undefined && out[field] !== "") {
      const n = Number(out[field]);
      if (!Number.isNaN(n)) {
        out[field] = n;
      }
    }
  }

  // Tour normalization
  if ("regularPrice" in row && !("price" in row)) {
    out.price = Number(row.discountPrice ?? row.regularPrice ?? 0);
  } else if ("basePrice" in row && !("price" in row)) {
    out.price = Number(row.basePrice || 0);
  }
  const content = (row.contentJson && typeof row.contentJson === "object" ? row.contentJson : {}) as Record<string, any>;
  if (!("images" in row)) {
    out.images = Array.isArray(row.imagesJson) ? row.imagesJson : Array.isArray(content.images) ? content.images : [];
  }
  if (!("highlights" in row)) {
    out.highlights = Array.isArray(row.highlightsJson) ? row.highlightsJson : Array.isArray(content.highlights) ? content.highlights : [];
  }
  if (!("included" in row)) {
    out.included = Array.isArray(row.includedJson) ? row.includedJson : Array.isArray(content.included) ? content.included : [];
  }
  if (!("excluded" in row)) {
    out.excluded = Array.isArray(row.excludedJson) ? row.excludedJson : Array.isArray(content.excluded) ? content.excluded : [];
  }
  if ("itineraryJson" in row && !("itinerary" in row)) {
    out.itinerary = Array.isArray(row.itineraryJson)
      ? row.itineraryJson
      : Array.isArray((row.itineraryJson as any)?.items)
        ? (row.itineraryJson as any).items
        : [];
  }
  if ("packagesJson" in row && !("packages" in row)) {
    out.packages = Array.isArray(row.packagesJson) ? row.packagesJson : [];
  }

  // Booking normalization
  if ("serviceDate" in row && !("date" in row)) {
    out.date = row.serviceDate;
  }
  if ("totalAmount" in row && !("totalPrice" in row)) {
    out.totalPrice = Number(row.totalAmount || 0);
  }
  if ("customerEmail" in row && !("customerData" in row)) {
    out.customerData = {
      fullName: row.customerName || "",
      email: row.customerEmail || "",
      phone: row.customerPhone || "",
      ...(row.customerJson || {}),
    };
  }
  if ("adultsCount" in row && !("participants" in row)) {
    out.participants = {
      adults: Number(row.adultsCount ?? 1),
      children: Number(row.childrenCount ?? 0),
    };
  }

  // User normalization
  if ("id" in row && "email" in row && !("uid" in row)) {
    out.uid = row.id;
  }
  if ("photoUrl" in row && !("photoURL" in row)) {
    out.photoURL = row.photoUrl;
  }
  if ("permissionsJson" in row && !("permissions" in row)) {
    out.permissions = row.permissionsJson;
  }

  // Billing plan normalization
  if ("maxBookingsPerMonth" in row && !("maxBookings" in row)) {
    out.maxBookings = Number(row.maxBookingsPerMonth ?? 100);
  }
  if ("featuresJson" in row && !("features" in row)) {
    out.features = Array.isArray(row.featuresJson) ? row.featuresJson : [];
  }
  if ("monthlyPrice" in row && !("price" in row)) {
    out.price = Number(row.monthlyPrice ?? 0);
  }

  return out;
}

function getCollectionRoot(path: string): string {
  return String(path || "")
    .replace(/^\/+/, "")
    .split("/")[0];
}

function getDocId(path: string): string | null {
  const parts = String(path || "")
    .replace(/^\/+/, "")
    .split("/");
  return parts.length >= 2 ? parts[1] : null;
}

export async function bridgeGetCollection(path: string): Promise<CompatQuerySnapshot> {
  const col = getCollectionRoot(path);
  try {
    switch (col) {
      case "tours":
        return makeQuerySnap(await v1Api.tours.list());
      case "bookings":
      case "rental_bookings":
      case "rentalBookings":
        return makeQuerySnap(await v1Api.bookings.list());
      case "rental_vehicles":
      case "rentalVehicles":
        return makeQuerySnap(await v1Api.rentals.listVehicles());
      case "coupons":
        try {
          return makeQuerySnap(await v1Api.coupons.list());
        } catch {
          return makeQuerySnap(await v1Api.superadmin.listCollection("coupons"));
        }
      case "reviews":
        return makeQuerySnap(await v1Api.reviews.list());
      case "pages":
        return makeQuerySnap(await v1Api.cms.listPages());
      case "posts":
      case "blogs":
      case "blog_posts":
        return makeQuerySnap(await v1Api.cms.listBlog(false));
      case "popups":
        return makeQuerySnap(await v1Api.cms.listPopups());
      case "inquiries":
        return makeQuerySnap(await v1Api.crm.listInquiries());
      case "supportTickets":
        try {
          return makeQuerySnap(await v1Api.crm.listTickets());
        } catch {
          return makeQuerySnap(await v1Api.superadmin.listTickets());
        }
      case "guides":
        return makeQuerySnap(await v1Api.team.listGuides());
      case "users":
        try {
          return makeQuerySnap(await v1Api.team.listStaff());
        } catch {
          return makeQuerySnap(await v1Api.superadmin.listUsers());
        }
      case "staff":
        return makeQuerySnap(await v1Api.team.listStaff());
      case "waiver_templates":
        return makeQuerySnap(await v1Api.waivers.listTemplates());
      case "signed_waivers":
        return makeQuerySnap(await v1Api.waivers.listSigned());
      case "invoices":
        try {
          return makeQuerySnap(await v1Api.invoices.list());
        } catch {
          return makeQuerySnap(await v1Api.superadmin.listCollection("invoices"));
        }
      case "tenant_invoices":
        return makeQuerySnap(await v1Api.superadmin.listCollection("tenant_invoices"));
      case "payouts":
        return makeQuerySnap(await v1Api.payouts.list());
      case "media":
        return makeQuerySnap(await v1Api.media.list());
      case "tenants":
        return makeQuerySnap(await v1Api.superadmin.listTenants());
      case "billingPlans":
        return makeQuerySnap(await v1Api.billingPlans.list());
      case "clientShowcase":
        return makeQuerySnap(await v1Api.publicCollections.list("clientShowcase"));
      case "announcements":
        return makeQuerySnap(await v1Api.publicCollections.list("announcements"));
      case "demoLeads":
        return makeQuerySnap(await v1Api.superadmin.listCollection("demoLeads"));
      default:
        return makeQuerySnap([]);
    }
  } catch {
    return makeQuerySnap([]);
  }
}

export async function bridgeGetDoc(path: string): Promise<CompatDocSnapshot> {
  const col = getCollectionRoot(path);
  const id = getDocId(path);
  if (!id) return makeDocSnap(null);

  try {
    switch (col) {
      case "tours": {
        const tour = await v1Api.tours.getBySlugOrId(id);
        return makeDocSnap(tour, id);
      }
      case "proposals": {
        const prop = await v1Api.crm.getProposal(id);
        return makeDocSnap(prop, id);
      }
      case "settings": {
        if (id.startsWith("payment_")) {
          const pub = await v1Api.tenant.getPublicPaymentConfig();
          return makeDocSnap(pub, id);
        }
        const resolved = await v1Api.tenant.resolve();
        if (id === "globalSEO") return makeDocSnap(resolved.globalSettings?.globalSEO || null, id);
        if (id === "globalBrand") return makeDocSnap(resolved.globalSettings?.globalBrand || null, id);
        if (id === "general" && !resolved.siteSettings) return makeDocSnap(resolved.globalSettings?.general || null, id);
        return makeDocSnap(resolved.siteSettings || null, id);
      }
      case "communicationSettings": {
        if (id === "global") {
          const data = await v1Api.superadmin.getGlobalSetting("communicationSettings_global");
          return makeDocSnap(data || null, id);
        }
        return makeDocSnap(null, id);
      }
      case "paymentSettings": {
        const pub = await v1Api.tenant.getPublicPaymentConfig();
        return makeDocSnap(pub, id);
      }
      default: {
        const snap = await bridgeGetCollection(col);
        const match = snap.docs.find((d) => d.id === id);
        return match || makeDocSnap(null, id);
      }
    }
  } catch {
    return makeDocSnap(null, id);
  }
}

export async function bridgeAddDoc(path: string, data: Record<string, any>): Promise<{ id: string; path: string }> {
  const col = getCollectionRoot(path);
  let created: any = null;

  switch (col) {
    case "billingPlans":
      created = await v1Api.superadmin.createPlan(data);
      break;
    case "clientShowcase":
      created = await v1Api.superadmin.addCollectionItem("clientShowcase", data);
      break;
    case "announcements":
      created = await v1Api.superadmin.addCollectionItem("announcements", data);
      break;
    case "demoLeads":
      created = await v1Api.publicCollections.submitDemoLead(data);
      break;
    case "tours":
      created = await v1Api.tours.create(data);
      break;
    case "bookings":
      created = await v1Api.bookings.create(data);
      break;
    case "rental_vehicles":
    case "rentalVehicles":
      created = await v1Api.rentals.createVehicle(data);
      break;
    case "coupons":
      try {
        created = await v1Api.coupons.create(data);
      } catch {
        created = await v1Api.superadmin.addCollectionItem("coupons", data);
      }
      break;
    case "reviews":
      created = await v1Api.reviews.submit(data);
      break;
    case "inquiries":
      created = await v1Api.crm.submitInquiry(data);
      break;
    case "proposals":
      created = await v1Api.crm.createProposal(data);
      break;
    case "supportTickets":
      created = await v1Api.crm.createTicket({
        subject: String(data.subject || "Support Request"),
        category: data.category,
        body: String(data.body || data.message || ""),
      });
      break;
    case "guides":
      created = await v1Api.team.createGuide(data);
      break;
    case "waiver_templates":
      created = await v1Api.waivers.createTemplate(data);
      break;
    case "signed_waivers":
      created = await v1Api.waivers.sign(data);
      break;
    case "invoices":
      try {
        created = await v1Api.invoices.create(data);
      } catch {
        created = await v1Api.superadmin.addCollectionItem("invoices", data);
      }
      break;
    case "payouts":
      created = await v1Api.payouts.create(data);
      break;
    case "posts":
    case "blogs":
    case "blog_posts":
      created = await v1Api.cms.createBlogPost(data);
      break;
    case "analytics_pageviews":
      await v1Api.analytics.trackPageview({
        path: String(data.path || "/"),
        referrer: data.referrer,
        sessionId: String(data.sessionId || "anon"),
        keywords: data.keywords,
      });
      return { id: `pv_${Date.now()}`, path: `${col}/pv_${Date.now()}` };
    default:
      throw new Error(`Unsupported MySQL v1 bridge write for collection '${col}'.`);
  }

  const id = String(created?.id || `v1_${Date.now()}`);
  return { id, path: `${col}/${id}` };
}

export async function bridgeUpdateDoc(path: string, data: Record<string, any>): Promise<void> {
  const col = getCollectionRoot(path);
  const id = getDocId(path);
  if (!id) throw new Error(`Missing document ID for update on '${path}'.`);

  switch (col) {
    case "billingPlans":
      await v1Api.superadmin.updatePlan(id, data);
      return;
    case "clientShowcase":
    case "announcements":
    case "demoLeads":
    case "tenant_invoices":
      await v1Api.superadmin.upsertCollectionItem(col, id, data);
      return;
    case "coupons":
      await v1Api.superadmin.upsertCollectionItem("coupons", id, data);
      return;
    case "invoices":
      await v1Api.superadmin.upsertCollectionItem("invoices", id, data);
      return;
    case "supportTickets":
      await v1Api.superadmin.updateTicket(id, data);
      return;
    case "users":
      await v1Api.superadmin.updateUser(id, data);
      return;
    case "tours":
      await v1Api.tours.update(id, data);
      return;
    case "bookings":
      await v1Api.bookings.update(id, data);
      return;
    case "rental_vehicles":
    case "rentalVehicles":
      await v1Api.rentals.updateVehicle(id, data);
      return;
    case "reviews":
      await v1Api.reviews.moderate(id, data);
      return;
    case "waiver_templates":
      await v1Api.waivers.updateTemplate(id, data);
      return;
    case "payouts":
      await v1Api.payouts.update(id, data);
      return;
    case "tenants":
      await v1Api.superadmin.updateTenant(id, data);
      return;
    case "pages":
      await v1Api.cms.savePage(id, data);
      return;
    case "communicationSettings":
      if (id === "global") {
        await v1Api.superadmin.saveGlobalSetting("communicationSettings_global", data);
      }
      return;
    case "settings":
      if (id === "globalSEO" || id === "globalBrand" || id === "general") {
        await v1Api.superadmin.saveGlobalSetting(id, data);
      } else if (id.startsWith("payment_")) {
        await v1Api.tenant.updatePaymentSettings(data);
      } else {
        await v1Api.tenant.updateSiteSettings(data);
      }
      return;
    case "paymentSettings":
      await v1Api.tenant.updatePaymentSettings(data);
      return;
    default:
      throw new Error(`Unsupported MySQL v1 bridge update for '${col}/${id}'.`);
  }
}

export async function bridgeDeleteDoc(path: string): Promise<void> {
  const col = getCollectionRoot(path);
  const id = getDocId(path);
  if (!id) throw new Error(`Missing document ID for delete on '${path}'.`);

  switch (col) {
    case "billingPlans":
      await v1Api.superadmin.deletePlan(id);
      return;
    case "clientShowcase":
    case "announcements":
    case "demoLeads":
      await v1Api.superadmin.deleteCollectionItem(col, id);
      return;
    case "tenants":
      await v1Api.superadmin.deleteTenant(id);
      return;
    case "users":
      await v1Api.superadmin.deleteUser(id);
      return;
    case "tours":
      await v1Api.tours.remove(id);
      return;
    case "rental_vehicles":
    case "rentalVehicles":
      await v1Api.rentals.deleteVehicle(id);
      return;
    case "coupons":
      try {
        await v1Api.coupons.remove(id);
      } catch {
        await v1Api.superadmin.deleteCollectionItem("coupons", id);
      }
      return;
    case "reviews":
      await v1Api.reviews.remove(id);
      return;
    case "waiver_templates":
      await v1Api.waivers.deleteTemplate(id);
      return;
    case "media":
      await v1Api.media.remove(id);
      return;
    default:
      throw new Error(`Unsupported MySQL v1 bridge delete for '${col}/${id}'.`);
  }
}
