import dotenv from "dotenv";
dotenv.config();

import { eq, and, isNull } from "drizzle-orm";
import { getMysqlDb, closeMysqlPool } from "../config/db.js";
import { serverEnv } from "../config/env.js";
import { billingPlans, globalSettings, users } from "./schema/index.js";
import { generateId, hashPassword } from "../services/crypto.js";

async function seed() {
  const db = getMysqlDb();

  console.log("[Seed] Seeding default SaaS billing plans...");
  const plans = [
    {
      id: "starter",
      name: "Starter",
      monthlyPrice: "29.00",
      annualPrice: "290.00",
      lifetimePrice: "499.00",
      maxTours: 15,
      maxBookingsPerMonth: 250,
      maxStaff: 3,
      sortOrder: 1,
      featuresJson: ["Direct Booking Engine", "BYOPG Gateways", "Custom Subdomain", "Email Vouchers"],
    },
    {
      id: "professional",
      name: "Professional",
      monthlyPrice: "79.00",
      annualPrice: "790.00",
      lifetimePrice: "999.00",
      maxTours: 100,
      maxBookingsPerMonth: 2500,
      maxStaff: 10,
      sortOrder: 2,
      featuresJson: ["Custom Domain + Auto SSL", "Car Rental Fleet", "Digital Waivers", "WhatsApp CRM", "Gemini AI Suite"],
    },
    {
      id: "business",
      name: "Business",
      monthlyPrice: "149.00",
      annualPrice: "1490.00",
      lifetimePrice: "1899.00",
      maxTours: 500,
      maxBookingsPerMonth: 10000,
      maxStaff: 30,
      sortOrder: 3,
      featuresJson: ["OCTO OTA Channel Manager", "B2B Partner & Supplier Portal", "RFID Check-In", "VIP Proposals"],
    },
    {
      id: "enterprise",
      name: "Enterprise",
      monthlyPrice: "299.00",
      annualPrice: "2990.00",
      lifetimePrice: null,
      maxTours: 99999,
      maxBookingsPerMonth: 999999,
      maxStaff: 250,
      sortOrder: 4,
      featuresJson: ["Unlimited Catalog", "Dedicated SLA", "Custom Integrations", "Multi-Branch Ops"],
    },
  ];

  for (const p of plans) {
    await db
      .insert(billingPlans)
      .values(p)
      .onDuplicateKeyUpdate({
        set: {
          name: p.name,
          monthlyPrice: p.monthlyPrice,
          annualPrice: p.annualPrice,
          lifetimePrice: p.lifetimePrice,
          maxTours: p.maxTours,
          maxBookingsPerMonth: p.maxBookingsPerMonth,
          maxStaff: p.maxStaff,
          featuresJson: p.featuresJson,
          sortOrder: p.sortOrder,
        },
      });
  }

  console.log("[Seed] Seeding global platform SEO & brand settings...");
  const globals: Array<{ key: string; valueJson: Record<string, unknown> }> = [
    {
      key: "globalSEO",
      valueJson: {
        title: "Tripbone - All-in-One AI Tour Operator & Car Rental OS",
        description:
          "White-label multi-tenant SaaS OS for tour operators, DMCs, and private car rental fleets.",
        siteName: "Tripbone SaaS",
      },
    },
    {
      key: "globalBrand",
      valueJson: {
        platformName: "Tripbone",
        tagline: "Direct bookings, fleet dispatch, waivers, and AI concierge on your own domain.",
        primaryColor: "#FF7A00",
        secondaryColor: "#1F3B1F",
      },
    },
  ];

  for (const g of globals) {
    await db
      .insert(globalSettings)
      .values(g)
      .onDuplicateKeyUpdate({ set: { valueJson: g.valueJson } });
  }

  if (serverEnv.SEED_SUPERADMIN_EMAIL && serverEnv.SEED_SUPERADMIN_PASSWORD) {
    const email = serverEnv.SEED_SUPERADMIN_EMAIL.trim().toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(and(isNull(users.tenantId), eq(users.email, email)))
      .limit(1);

    if (existing.length === 0) {
      const passwordHash = await hashPassword(serverEnv.SEED_SUPERADMIN_PASSWORD);
      await db.insert(users).values({
        id: generateId("usr"),
        tenantId: null,
        email,
        passwordHash,
        emailVerified: true,
        displayName: "Platform SuperAdmin",
        role: "superadmin",
        status: "active",
      });
      console.log(`[Seed] Created SuperAdmin account for ${email}`);
    } else {
      console.log(`[Seed] SuperAdmin account ${email} already exists; skipping password overwrite.`);
    }
  } else {
    console.log(
      "[Seed] SEED_SUPERADMIN_EMAIL / SEED_SUPERADMIN_PASSWORD not set — skipped SuperAdmin creation."
    );
  }

  console.log("[Seed] Completed successfully.");
}

seed()
  .catch((err) => {
    console.error("[Seed] Fatal error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeMysqlPool();
  });
