import {
  mysqlTable,
  varchar,
  boolean,
  datetime,
  mysqlEnum,
  json,
  text,
  mediumtext,
  longtext,
  int,
  bigint,
  tinyint,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { users } from "./users.js";
import { tours } from "./catalog.js";

export const reviews = mysqlTable(
  "reviews",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    tourId: varchar("tour_id", { length: 64 }).references(() => tours.id, {
      onDelete: "cascade",
    }),
    userId: varchar("user_id", { length: 64 }).references(() => users.id, {
      onDelete: "set null",
    }),
    userName: varchar("user_name", { length: 180 }).notNull(),
    userPhoto: varchar("user_photo", { length: 500 }),
    nationality: varchar("nationality", { length: 100 }),
    tourDate: varchar("tour_date", { length: 32 }),
    rating: tinyint("rating").notNull(),
    title: varchar("title", { length: 200 }),
    comment: text("comment").notNull(),
    imagesJson: json("images_json").$type<string[]>(),
    platform: varchar("platform", { length: 40 }).notNull().default("direct"),
    externalUrl: varchar("external_url", { length: 500 }),
    status: mysqlEnum("status", ["pending", "approved", "rejected"])
      .notNull()
      .default("pending"),
    isVerified: boolean("is_verified").notNull().default(false),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_reviews_tenant_tour_status").on(table.tenantId, table.tourId, table.status)]
);

export const pages = mysqlTable(
  "pages",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    slug: varchar("slug", { length: 180 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    content: mediumtext("content"),
    isLandingPage: boolean("is_landing_page").notNull().default(false),
    sectionsJson: json("sections_json").$type<unknown[]>(),
    seoJson: json("seo_json").$type<Record<string, unknown>>(),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [uniqueIndex("uq_pages_tenant_slug").on(table.tenantId, table.slug)]
);

export const blogPosts = mysqlTable(
  "blog_posts",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 }).references(() => tenants.id, {
      onDelete: "cascade",
    }),
    isSaas: boolean("is_saas").notNull().default(false),
    slug: varchar("slug", { length: 200 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    excerpt: text("excerpt"),
    content: mediumtext("content").notNull(),
    featuredImage: varchar("featured_image", { length: 500 }),
    category: varchar("category", { length: 100 }),
    tagsJson: json("tags_json").$type<string[]>(),
    author: varchar("author", { length: 120 }),
    status: mysqlEnum("status", ["draft", "published"]).notNull().default("draft"),
    seoJson: json("seo_json").$type<Record<string, unknown>>(),
    publishedAt: datetime("published_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_posts_tenant_slug").on(table.tenantId, table.slug),
    index("idx_posts_status").on(table.tenantId, table.isSaas, table.status),
  ]
);

export const popups = mysqlTable(
  "popups",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    content: text("content").notNull(),
    imageUrl: varchar("image_url", { length: 500 }),
    ctaText: varchar("cta_text", { length: 100 }),
    ctaLink: varchar("cta_link", { length: 500 }),
    isActive: boolean("is_active").notNull().default(false),
    displayDelay: int("display_delay").notNull().default(5),
    type: mysqlEnum("type", ["newsletter", "promotion", "info"]).notNull().default("promotion"),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [index("idx_popups_tenant_active").on(table.tenantId, table.isActive)]
);

export const inquiries = mysqlTable(
  "inquiries",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 64 }),
    userName: varchar("user_name", { length: 180 }).notNull(),
    userEmail: varchar("user_email", { length: 255 }).notNull(),
    userPhone: varchar("user_phone", { length: 64 }),
    planTitle: varchar("plan_title", { length: 255 }).notNull().default(""),
    summary: text("summary"),
    itineraryJson: json("itinerary_json").$type<Record<string, unknown>>(),
    formDataJson: json("form_data_json").$type<Record<string, unknown>>(),
    status: mysqlEnum("status", ["new", "followed_up", "converted", "cancelled"])
      .notNull()
      .default("new"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_inquiries_tenant_status").on(table.tenantId, table.status)]
);

export const proposals = mysqlTable(
  "proposals",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    inquiryId: varchar("inquiry_id", { length: 64 }).references(() => inquiries.id, {
      onDelete: "set null",
    }),
    title: varchar("title", { length: 255 }).notNull(),
    customerJson: json("customer_json").$type<Record<string, unknown>>().notNull(),
    contentJson: json("content_json").$type<Record<string, unknown>>().notNull(),
    status: mysqlEnum("status", ["draft", "sent", "accepted", "declined"])
      .notNull()
      .default("draft"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [index("idx_proposals_tenant").on(table.tenantId, table.status)]
);

export const supportTickets = mysqlTable(
  "support_tickets",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 64 }).references(() => users.id, {
      onDelete: "set null",
    }),
    userName: varchar("user_name", { length: 180 }).notNull(),
    userEmail: varchar("user_email", { length: 255 }).notNull(),
    subject: varchar("subject", { length: 255 }).notNull(),
    category: varchar("category", { length: 64 }).notNull().default("General Inquiry"),
    status: mysqlEnum("status", ["open", "replied", "pending", "closed"])
      .notNull()
      .default("open"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [index("idx_tickets_tenant_status").on(table.tenantId, table.status)]
);

export const supportTicketMessages = mysqlTable(
  "support_ticket_messages",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    ticketId: varchar("ticket_id", { length: 64 })
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    senderId: varchar("sender_id", { length: 64 }).notNull(),
    senderName: varchar("sender_name", { length: 180 }).notNull(),
    senderRole: mysqlEnum("sender_role", ["customer", "admin"]).notNull(),
    body: text("body").notNull(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_ticket_msgs_ticket").on(table.ticketId, table.createdAt)]
);

export const aiFaqs = mysqlTable(
  "ai_faqs",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    question: varchar("question", { length: 500 }).notNull(),
    answer: text("answer").notNull(),
    category: varchar("category", { length: 100 }).notNull().default("General"),
    isPublished: boolean("is_published").notNull().default(true),
    views: int("views").notNull().default(0),
    helpfulCount: int("helpful_count").notNull().default(0),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_ai_faqs_tenant").on(table.tenantId, table.isPublished)]
);

export const aiTips = mysqlTable(
  "ai_tips",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 255 }).notNull(),
    content: text("content").notNull(),
    category: varchar("category", { length: 100 }).notNull().default("General"),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_ai_tips_tenant").on(table.tenantId, table.isPublished)]
);

export const savedItineraries = mysqlTable(
  "saved_itineraries",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: 64 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planTitle: varchar("plan_title", { length: 255 }).notNull(),
    summary: text("summary"),
    itineraryJson: json("itinerary_json").$type<Record<string, unknown>>().notNull(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_saved_itin_user").on(table.tenantId, table.userId)]
);

export const whatsappChats = mysqlTable(
  "whatsapp_chats",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    chatId: varchar("chat_id", { length: 128 }).notNull(),
    contactName: varchar("contact_name", { length: 180 }).notNull(),
    sessionId: varchar("session_id", { length: 100 }),
    lastMessageJson: json("last_message_json").$type<Record<string, unknown>>(),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [uniqueIndex("uq_wa_chats_tenant_chat").on(table.tenantId, table.chatId)]
);

export const whatsappMessages = mysqlTable(
  "whatsapp_messages",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    chatId: varchar("chat_id", { length: 128 }).notNull(),
    externalMsgId: varchar("external_msg_id", { length: 128 }),
    fromNumber: varchar("from_number", { length: 64 }).notNull(),
    toNumber: varchar("to_number", { length: 64 }).notNull(),
    body: text("body").notNull(),
    direction: mysqlEnum("direction", ["incoming", "outgoing"]).notNull(),
    fromMe: boolean("from_me").notNull().default(false),
    msgTimestamp: bigint("msg_timestamp", { mode: "number" }).notNull(),
    sessionId: varchar("session_id", { length: 100 }),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_wa_msgs_chat_ts").on(table.tenantId, table.chatId, table.msgTimestamp)]
);

export const emailLogs = mysqlTable(
  "email_logs",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 }).references(() => tenants.id, {
      onDelete: "cascade",
    }),
    type: varchar("type", { length: 100 }).notNull(),
    recipient: varchar("recipient", { length: 255 }).notNull(),
    provider: varchar("provider", { length: 40 }).notNull(),
    status: varchar("status", { length: 32 }).notNull(),
    errorMessage: text("error_message"),
    metadataJson: json("metadata_json").$type<Record<string, unknown>>(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_email_logs_tenant_date").on(table.tenantId, table.createdAt)]
);

export const channelConnections = mysqlTable(
  "channel_connections",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    channel: varchar("channel", { length: 64 }).notNull(),
    apiKeyHash: varchar("api_key_hash", { length: 128 }).notNull(),
    configEncrypted: longtext("config_encrypted"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_channel_conn_tenant").on(table.tenantId, table.channel),
    uniqueIndex("uq_channel_key_hash").on(table.apiKeyHash),
  ]
);

export const webhookLogs = mysqlTable(
  "webhook_logs",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 }).references(() => tenants.id, {
      onDelete: "cascade",
    }),
    source: varchar("source", { length: 64 }).notNull(),
    eventType: varchar("event_type", { length: 120 }).notNull(),
    statusCode: int("status_code").notNull().default(200),
    signatureValid: boolean("signature_valid").notNull().default(false),
    payloadJson: json("payload_json").$type<Record<string, unknown>>(),
    responseJson: json("response_json").$type<Record<string, unknown>>(),
    retryCount: int("retry_count").notNull().default(0),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_webhook_logs_tenant_date").on(table.tenantId, table.createdAt)]
);

export const mediaAssets = mysqlTable(
  "media_assets",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 }).references(() => tenants.id, {
      onDelete: "cascade",
    }),
    uploadedBy: varchar("uploaded_by", { length: 64 }),
    originalName: varchar("original_name", { length: 255 }).notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: int("size_bytes").notNull(),
    storageKey: varchar("storage_key", { length: 500 }).notNull(),
    publicUrl: varchar("public_url", { length: 500 }).notNull(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_media_tenant_date").on(table.tenantId, table.createdAt)]
);

export const analyticsPageviews = mysqlTable(
  "analytics_pageviews",
  {
    id: bigint("id", { mode: "number" }).autoincrement().primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    path: varchar("path", { length: 500 }).notNull(),
    referrer: varchar("referrer", { length: 500 }),
    sessionId: varchar("session_id", { length: 100 }).notNull(),
    userAgent: varchar("user_agent", { length: 500 }),
    keywords: varchar("keywords", { length: 255 }),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_pv_tenant_date").on(table.tenantId, table.createdAt)]
);

export const appsumoCodes = mysqlTable(
  "appsumo_codes",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    code: varchar("code", { length: 120 }).notNull(),
    tier: int("tier").notNull().default(1),
    status: mysqlEnum("status", ["available", "redeemed", "revoked"])
      .notNull()
      .default("available"),
    redeemedTenantId: varchar("redeemed_tenant_id", { length: 64 }).references(() => tenants.id, {
      onDelete: "set null",
    }),
    redeemedEmail: varchar("redeemed_email", { length: 255 }),
    redeemedAt: datetime("redeemed_at"),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex("uq_appsumo_code").on(table.code)]
);

export const demoLeads = mysqlTable("demo_leads", {
  id: varchar("id", { length: 64 }).primaryKey(),
  name: varchar("name", { length: 180 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  createdAt: datetime("created_at")
    .notNull()
    .default(sql`CURRENT_TIMESTAMP`),
});
