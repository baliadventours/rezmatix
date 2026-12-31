import {
  mysqlTable,
  varchar,
  boolean,
  datetime,
  mysqlEnum,
  json,
  longtext,
  int,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";

export const tenants = mysqlTable(
  "tenants",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    companyName: varchar("company_name", { length: 180 }).notNull(),
    slug: varchar("slug", { length: 100 }).notNull(),
    customDomain: varchar("custom_domain", { length: 255 }),
    customDomainVerified: boolean("custom_domain_verified").notNull().default(false),
    isSaas: boolean("is_saas").notNull().default(false),
    plan: varchar("plan", { length: 40 }).notNull().default("starter"),
    billingInterval: mysqlEnum("billing_interval", ["monthly", "annual", "lifetime"])
      .notNull()
      .default("monthly"),
    status: mysqlEnum("status", ["trial", "active", "pending", "inactive", "suspended"])
      .notNull()
      .default("trial"),
    trialEndsAt: datetime("trial_ends_at"),
    subscriptionId: varchar("subscription_id", { length: 128 }),
    adminEmail: varchar("admin_email", { length: 255 }).notNull(),
    primaryColor: varchar("primary_color", { length: 20 }).notNull().default("#FF7A00"),
    secondaryColor: varchar("secondary_color", { length: 20 }).notNull().default("#1F3B1F"),
    currency: varchar("currency", { length: 10 }).notNull().default("USD"),
    language: varchar("language", { length: 10 }).notNull().default("en"),
    timezone: varchar("timezone", { length: 64 }).notNull().default("Asia/Makassar"),
    logoUrl: varchar("logo_url", { length: 500 }),
    faviconUrl: varchar("favicon_url", { length: 500 }),
    contactJson: json("contact_json").$type<{
      email?: string;
      phone?: string;
      address?: string;
    }>(),
    manualPaymentJson: json("manual_payment_json").$type<Record<string, unknown>>(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_tenants_slug").on(table.slug),
    uniqueIndex("uq_tenants_custom_domain").on(table.customDomain),
    index("idx_tenants_status").on(table.status),
  ]
);

export const siteSettings = mysqlTable("site_settings", {
  tenantId: varchar("tenant_id", { length: 64 })
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  siteName: varchar("site_name", { length: 180 }).notNull().default(""),
  siteDescription: varchar("site_description", { length: 1000 }).notNull().default(""),
  supportEmail: varchar("support_email", { length: 255 }),
  supportPhone: varchar("support_phone", { length: 64 }),
  whatsappNumber: varchar("whatsapp_number", { length: 64 }),
  brandingPreset: varchar("branding_preset", { length: 64 }).notNull().default("default"),
  mobilePreset: varchar("mobile_preset", { length: 64 }).notNull().default("joytime-special"),
  themeMode: mysqlEnum("theme_mode", ["default", "custom"]).notNull().default("default"),
  defaultCutOffHours: int("default_cut_off_hours").notNull().default(12),
  pluginsJson: json("plugins_json").$type<Record<string, boolean>>(),
  seoJson: json("seo_json").$type<Record<string, unknown>>(),
  externalReviewsJson: json("external_reviews_json").$type<Record<string, unknown>>(),
  carRentalModuleJson: json("car_rental_module_json").$type<Record<string, unknown>>(),
  joytimeCustomizationJson: json("joytime_customization_json").$type<Record<string, unknown>>(),
  androidAppJson: json("android_app_json").$type<Record<string, unknown>>(),
  sectionStylesJson: json("section_styles_json").$type<Record<string, unknown>>(),
  heroAndBrandingJson: json("hero_and_branding_json").$type<Record<string, unknown>>(),
  updatedAt: datetime("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`)
    .$onUpdateFn(() => new Date()),
});

export const paymentSettings = mysqlTable("payment_settings", {
  tenantId: varchar("tenant_id", { length: 64 })
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  activeProviderId: varchar("active_provider_id", { length: 40 }).default("bank_transfer"),
  publicConfigJson: json("public_config_json").$type<Record<string, unknown>>(),
  secretsEncrypted: longtext("secrets_encrypted"),
  updatedAt: datetime("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`)
    .$onUpdateFn(() => new Date()),
});

export const communicationSettings = mysqlTable("communication_settings", {
  tenantId: varchar("tenant_id", { length: 64 })
    .primaryKey()
    .references(() => tenants.id, { onDelete: "cascade" }),
  emailProvider: varchar("email_provider", { length: 40 }).notNull().default("none"),
  whatsappProvider: varchar("whatsapp_provider", { length: 40 }).notNull().default("openwa"),
  whatsappEnabled: boolean("whatsapp_enabled").notNull().default(false),
  senderEmail: varchar("sender_email", { length: 255 }),
  senderName: varchar("sender_name", { length: 180 }),
  adminNotificationEmail: varchar("admin_notification_email", { length: 255 }),
  adminNotificationPhone: varchar("admin_notification_phone", { length: 64 }),
  templatesJson: json("templates_json").$type<Record<string, unknown>>(),
  secretsEncrypted: longtext("secrets_encrypted"),
  updatedAt: datetime("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`)
    .$onUpdateFn(() => new Date()),
});

export const globalSettings = mysqlTable("global_settings", {
  key: varchar("setting_key", { length: 100 }).primaryKey(),
  valueJson: json("value_json").$type<Record<string, unknown>>().notNull(),
  updatedAt: datetime("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`)
    .$onUpdateFn(() => new Date()),
});

export const billingPlans = mysqlTable("billing_plans", {
  id: varchar("id", { length: 40 }).primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  monthlyPrice: decimal("monthly_price", { precision: 12, scale: 2 }).notNull().default("0.00"),
  annualPrice: decimal("annual_price", { precision: 12, scale: 2 }).notNull().default("0.00"),
  lifetimePrice: decimal("lifetime_price", { precision: 12, scale: 2 }),
  currency: varchar("currency", { length: 10 }).notNull().default("USD"),
  maxTours: int("max_tours").notNull().default(20),
  maxBookingsPerMonth: int("max_bookings_per_month").notNull().default(500),
  maxStaff: int("max_staff").notNull().default(5),
  featuresJson: json("features_json").$type<string[]>(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: int("sort_order").notNull().default(0),
  updatedAt: datetime("updated_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`)
    .$onUpdateFn(() => new Date()),
});
