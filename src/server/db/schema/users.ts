import {
  mysqlTable,
  varchar,
  boolean,
  datetime,
  mysqlEnum,
  json,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";

export interface StaffPermissionsMap {
  bookings?: boolean;
  canCreateBookings?: boolean;
  canEditBookings?: boolean;
  canAssignGuides?: boolean;
  canDeleteBookings?: boolean;
  tours?: boolean;
  canEditTours?: boolean;
  carRental?: boolean;
  inquiries?: boolean;
  tickets?: boolean;
  guides?: boolean;
  reviews?: boolean;
  analytics?: boolean;
  coupons?: boolean;
  marketing?: boolean;
  websiteBuilder?: boolean;
  finance?: boolean;
  settings?: boolean;
  userManagement?: boolean;
}

export const users = mysqlTable(
  "users",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 }).references(() => tenants.id, {
      onDelete: "cascade",
    }),
    email: varchar("email", { length: 255 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }),
    emailVerified: boolean("email_verified").notNull().default(false),
    displayName: varchar("display_name", { length: 180 }).notNull(),
    photoUrl: varchar("photo_url", { length: 500 }),
    role: mysqlEnum("role", [
      "superadmin",
      "admin",
      "staff",
      "supplier",
      "agent",
      "customer",
    ])
      .notNull()
      .default("customer"),
    status: mysqlEnum("status", ["active", "pending", "suspended"])
      .notNull()
      .default("active"),
    permissionsJson: json("permissions_json").$type<StaffPermissionsMap>(),
    commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }),
    discountRate: decimal("discount_rate", { precision: 5, scale: 2 }),
    companyName: varchar("company_name", { length: 180 }),
    taxId: varchar("tax_id", { length: 100 }),
    phoneNumber: varchar("phone_number", { length: 64 }),
    country: varchar("country", { length: 100 }),
    profileMetaJson: json("profile_meta_json").$type<Record<string, unknown>>(),
    lastLoginAt: datetime("last_login_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_users_tenant_email").on(table.tenantId, table.email),
    index("idx_users_email").on(table.email),
    index("idx_users_tenant_role").on(table.tenantId, table.role),
  ]
);

export const refreshTokens = mysqlTable(
  "refresh_tokens",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    familyId: varchar("family_id", { length: 64 }).notNull(),
    expiresAt: datetime("expires_at").notNull(),
    revokedAt: datetime("revoked_at"),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: varchar("user_agent", { length: 500 }),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("uq_refresh_token_hash").on(table.tokenHash),
    index("idx_refresh_family").on(table.familyId),
    index("idx_refresh_user").on(table.userId),
  ]
);

export const verificationTokens = mysqlTable(
  "verification_tokens",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    userId: varchar("user_id", { length: 64 }).references(() => users.id, {
      onDelete: "cascade",
    }),
    email: varchar("email", { length: 255 }).notNull(),
    purpose: mysqlEnum("purpose", ["email_verify", "password_reset", "otp"]).notNull(),
    tokenHash: varchar("token_hash", { length: 128 }).notNull(),
    expiresAt: datetime("expires_at").notNull(),
    consumedAt: datetime("consumed_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_verif_token_hash").on(table.tokenHash),
    index("idx_verif_email_purpose").on(table.email, table.purpose),
  ]
);

export const guides = mysqlTable(
  "guides",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    supplierId: varchar("supplier_id", { length: 64 }).references(() => users.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 180 }).notNull(),
    whatsapp: varchar("whatsapp", { length: 64 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_guides_tenant_active").on(table.tenantId, table.isActive)]
);
