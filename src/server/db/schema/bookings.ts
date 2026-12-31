import {
  mysqlTable,
  varchar,
  boolean,
  datetime,
  date,
  mysqlEnum,
  json,
  text,
  mediumtext,
  int,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { users, guides } from "./users.js";
import { tours, rentalVehicles } from "./catalog.js";

export const payouts = mysqlTable(
  "payouts",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    supplierId: varchar("supplier_id", { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
    currency: varchar("currency", { length: 10 }).notNull().default("USD"),
    status: mysqlEnum("status", ["pending", "completed", "cancelled"])
      .notNull()
      .default("pending"),
    payoutMethodJson: json("payout_method_json").$type<Record<string, unknown>>(),
    referenceNumber: varchar("reference_number", { length: 120 }),
    notes: text("notes"),
    processedAt: datetime("processed_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [index("idx_payouts_tenant_supplier").on(table.tenantId, table.supplierId, table.status)]
);

export const bookings = mysqlTable(
  "bookings",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    bookingReference: varchar("booking_reference", { length: 32 }).notNull(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bookingType: mysqlEnum("booking_type", ["tour", "rental"]).notNull().default("tour"),
    tourId: varchar("tour_id", { length: 64 }).references(() => tours.id, {
      onDelete: "set null",
    }),
    tourTitle: varchar("tour_title", { length: 255 }).notNull(),
    vehicleId: varchar("vehicle_id", { length: 64 }).references(() => rentalVehicles.id, {
      onDelete: "set null",
    }),
    userId: varchar("user_id", { length: 64 }).references(() => users.id, {
      onDelete: "set null",
    }),
    supplierId: varchar("supplier_id", { length: 64 }).references(() => users.id, {
      onDelete: "set null",
    }),
    assignedGuideId: varchar("assigned_guide_id", { length: 64 }).references(() => guides.id, {
      onDelete: "set null",
    }),
    serviceDate: date("service_date", { mode: "string" }).notNull(),
    timeSlot: varchar("time_slot", { length: 32 }),
    customerName: varchar("customer_name", { length: 180 }).notNull(),
    customerEmail: varchar("customer_email", { length: 255 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 64 }).notNull().default(""),
    customerJson: json("customer_json").$type<Record<string, unknown>>(),
    adultsCount: int("adults_count").notNull().default(1),
    childrenCount: int("children_count").notNull().default(0),
    packageName: varchar("package_name", { length: 255 }),
    couponCode: varchar("coupon_code", { length: 64 }),
    subtotalAmount: decimal("subtotal_amount", { precision: 12, scale: 2 }).notNull().default("0.00"),
    discountAmount: decimal("discount_amount", { precision: 12, scale: 2 }).notNull().default("0.00"),
    agentDiscount: decimal("agent_discount", { precision: 12, scale: 2 }).notNull().default("0.00"),
    transportTotal: decimal("transport_total", { precision: 12, scale: 2 }).notNull().default("0.00"),
    merchantFee: decimal("merchant_fee", { precision: 12, scale: 2 }).notNull().default("0.00"),
    supplierEarnings: decimal("supplier_earnings", { precision: 12, scale: 2 }).notNull().default("0.00"),
    totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
    paidAmount: decimal("paid_amount", { precision: 12, scale: 2 }).notNull().default("0.00"),
    currency: varchar("currency", { length: 10 }).notNull().default("USD"),
    status: mysqlEnum("status", [
      "pending",
      "confirmed",
      "cancelled",
      "review_required",
      "completed",
    ])
      .notNull()
      .default("pending"),
    paymentMethod: varchar("payment_method", { length: 64 }).notNull().default("bank_transfer"),
    paymentStatus: mysqlEnum("payment_status", [
      "pending",
      "partial",
      "paid",
      "failed",
      "refunded",
    ])
      .notNull()
      .default("pending"),
    paymentId: varchar("payment_id", { length: 180 }),
    bookingSource: varchar("booking_source", { length: 64 }).notNull().default("Direct"),
    octoUuid: varchar("octo_uuid", { length: 64 }),
    rfidTag: varchar("rfid_tag", { length: 128 }),
    checkInStatus: mysqlEnum("check_in_status", ["pending", "checked_in", "attended"])
      .notNull()
      .default("pending"),
    checkedInAt: datetime("checked_in_at"),
    waiverStatus: mysqlEnum("waiver_status", ["pending", "signed", "exempt"])
      .notNull()
      .default("pending"),
    payoutId: varchar("payout_id", { length: 64 }).references(() => payouts.id, {
      onDelete: "set null",
    }),
    payoutStatus: mysqlEnum("payout_status", ["pending", "queued", "paid"])
      .notNull()
      .default("pending"),
    detailsJson: json("details_json").$type<Record<string, unknown>>(),
    internalNotes: text("internal_notes"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_bookings_tenant_ref").on(table.tenantId, table.bookingReference),
    uniqueIndex("uq_bookings_octo_uuid").on(table.octoUuid),
    index("idx_bookings_tenant_date").on(table.tenantId, table.serviceDate, table.status),
    index("idx_bookings_tracker").on(table.bookingReference, table.customerEmail),
    index("idx_bookings_rfid").on(table.tenantId, table.rfidTag),
    index("idx_bookings_supplier").on(table.tenantId, table.supplierId, table.payoutStatus),
    index("idx_bookings_payment").on(table.paymentId),
  ]
);

export const bookingLogs = mysqlTable(
  "booking_logs",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bookingId: varchar("booking_id", { length: 64 })
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    type: mysqlEnum("type", ["status_change", "note", "system", "assignment"]).notNull(),
    message: text("message").notNull(),
    actorId: varchar("actor_id", { length: 64 }),
    actorName: varchar("actor_name", { length: 180 }),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_booking_logs_booking").on(table.bookingId, table.createdAt)]
);

export const coupons = mysqlTable(
  "coupons",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    code: varchar("code", { length: 64 }).notNull(),
    discountType: mysqlEnum("discount_type", ["percentage", "fixed"]).notNull(),
    discountValue: decimal("discount_value", { precision: 12, scale: 2 }).notNull(),
    minBookingValue: decimal("min_booking_value", { precision: 12, scale: 2 })
      .notNull()
      .default("0.00"),
    expiryDate: date("expiry_date", { mode: "string" }),
    maxUses: int("max_uses"),
    usedCount: int("used_count").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex("uq_coupons_tenant_code").on(table.tenantId, table.code)]
);

export const waiverTemplates = mysqlTable(
  "waiver_templates",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    activityType: varchar("activity_type", { length: 40 }).notNull().default("adventure"),
    description: text("description"),
    termsContent: mediumtext("terms_content").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    active: boolean("active").notNull().default(true),
    requirementsJson: json("requirements_json").$type<Record<string, unknown>>(),
    appliedTourIdsJson: json("applied_tour_ids_json").$type<string[]>(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [index("idx_waiver_tpl_tenant").on(table.tenantId, table.active)]
);

export const signedWaivers = mysqlTable(
  "signed_waivers",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    bookingId: varchar("booking_id", { length: 64 }).references(() => bookings.id, {
      onDelete: "set null",
    }),
    tourId: varchar("tour_id", { length: 64 }),
    templateId: varchar("template_id", { length: 64 }).references(() => waiverTemplates.id, {
      onDelete: "set null",
    }),
    signerName: varchar("signer_name", { length: 180 }).notNull(),
    signerEmail: varchar("signer_email", { length: 255 }).notNull(),
    signerPhone: varchar("signer_phone", { length: 64 }).notNull().default(""),
    signerCountry: varchar("signer_country", { length: 100 }),
    participantsJson: json("participants_json").$type<unknown[]>().notNull(),
    consentsJson: json("consents_json").$type<Record<string, unknown>>().notNull(),
    signatureUrl: mediumtext("signature_url").notNull(),
    signedAt: datetime("signed_at").notNull(),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: varchar("user_agent", { length: 500 }),
    status: mysqlEnum("status", ["valid", "revoked"]).notNull().default("valid"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_signed_waivers_tenant_booking").on(table.tenantId, table.bookingId),
    index("idx_signed_waivers_email").on(table.tenantId, table.signerEmail),
  ]
);

export const invoices = mysqlTable(
  "invoices",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    scope: mysqlEnum("scope", ["saas_subscription", "tenant_customer"])
      .notNull()
      .default("tenant_customer"),
    bookingId: varchar("booking_id", { length: 64 }).references(() => bookings.id, {
      onDelete: "set null",
    }),
    invoiceNumber: varchar("invoice_number", { length: 64 }).notNull(),
    issueDate: date("issue_date", { mode: "string" }).notNull(),
    dueDate: date("due_date", { mode: "string" }).notNull(),
    currency: varchar("currency", { length: 10 }).notNull().default("USD"),
    status: mysqlEnum("status", ["draft", "unpaid", "paid", "overdue", "cancelled"])
      .notNull()
      .default("unpaid"),
    subtotal: decimal("subtotal", { precision: 12, scale: 2 }).notNull().default("0.00"),
    discountAmount: decimal("discount_amount", { precision: 12, scale: 2 }).notNull().default("0.00"),
    taxAmount: decimal("tax_amount", { precision: 12, scale: 2 }).notNull().default("0.00"),
    totalAmount: decimal("total_amount", { precision: 12, scale: 2 }).notNull(),
    paidAmount: decimal("paid_amount", { precision: 12, scale: 2 }).notNull().default("0.00"),
    balanceDue: decimal("balance_due", { precision: 12, scale: 2 }).notNull().default("0.00"),
    customerJson: json("customer_json").$type<Record<string, unknown>>().notNull(),
    itemsJson: json("items_json").$type<unknown[]>().notNull(),
    paymentMetaJson: json("payment_meta_json").$type<Record<string, unknown>>(),
    auditLogsJson: json("audit_logs_json").$type<unknown[]>(),
    sentAt: datetime("sent_at"),
    paidAt: datetime("paid_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_invoices_tenant_scope_num").on(table.tenantId, table.scope, table.invoiceNumber),
    index("idx_invoices_tenant_status").on(table.tenantId, table.status),
  ]
);
