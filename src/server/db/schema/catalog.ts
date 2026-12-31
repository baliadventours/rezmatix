import {
  mysqlTable,
  varchar,
  boolean,
  datetime,
  date,
  mysqlEnum,
  json,
  mediumtext,
  int,
  decimal,
  index,
  uniqueIndex,
} from "drizzle-orm/mysql-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants.js";
import { users } from "./users.js";

export const tours = mysqlTable(
  "tours",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    supplierId: varchar("supplier_id", { length: 64 }).references(() => users.id, {
      onDelete: "set null",
    }),
    slug: varchar("slug", { length: 200 }).notNull(),
    title: varchar("title", { length: 255 }).notNull(),
    description: mediumtext("description").notNull(),
    location: varchar("location", { length: 180 }).notNull(),
    locationId: varchar("location_id", { length: 64 }),
    categoryId: varchar("category_id", { length: 64 }),
    tourTypeId: varchar("tour_type_id", { length: 64 }),
    duration: varchar("duration", { length: 80 }).notNull(),
    tourDurationType: mysqlEnum("tour_duration_type", ["single_day", "multi_day"])
      .notNull()
      .default("single_day"),
    bookingFlowStyle: mysqlEnum("booking_flow_style", ["classic", "package_modal"])
      .notNull()
      .default("classic"),
    regularPrice: decimal("regular_price", { precision: 12, scale: 2 }).notNull(),
    discountPrice: decimal("discount_price", { precision: 12, scale: 2 }),
    cutOffHours: int("cut_off_hours").notNull().default(0),
    maxCapacity: int("max_capacity"),
    slotCapacity: int("slot_capacity"),
    featuredImage: varchar("featured_image", { length: 500 }),
    status: mysqlEnum("status", ["published", "pending", "draft", "rejected"])
      .notNull()
      .default("draft"),
    isPopular: boolean("is_popular").notNull().default(false),
    rating: decimal("rating", { precision: 3, scale: 2 }).notNull().default("0.00"),
    reviewsCount: int("reviews_count").notNull().default(0),
    packagesJson: json("packages_json").$type<unknown[]>(),
    itineraryJson: json("itinerary_json").$type<Record<string, unknown>>(),
    contentJson: json("content_json").$type<Record<string, unknown>>(),
    seoJson: json("seo_json").$type<Record<string, unknown>>(),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_tours_tenant_slug").on(table.tenantId, table.slug),
    index("idx_tours_tenant_status").on(table.tenantId, table.status, table.isPopular),
    index("idx_tours_supplier").on(table.tenantId, table.supplierId),
  ]
);

export const tourInventory = mysqlTable(
  "tour_inventory",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    tourId: varchar("tour_id", { length: 64 })
      .notNull()
      .references(() => tours.id, { onDelete: "cascade" }),
    serviceDate: date("service_date", { mode: "string" }).notNull(),
    timeSlot: varchar("time_slot", { length: 32 }).notNull().default("daily"),
    bookedCount: int("booked_count").notNull().default(0),
    maxCapacity: int("max_capacity").notNull().default(20),
    isStopSold: boolean("is_stop_sold").notNull().default(false),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("uq_inventory_tour_date_slot").on(
      table.tenantId,
      table.tourId,
      table.serviceDate,
      table.timeSlot
    ),
  ]
);

export const rentalVehicles = mysqlTable(
  "rental_vehicles",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 180 }).notNull(),
    model: varchar("model", { length: 120 }).notNull().default(""),
    brand: varchar("brand", { length: 100 }).notNull().default(""),
    category: varchar("category", { length: 64 }).notNull().default("standard_mpv"),
    featuredImage: varchar("featured_image", { length: 500 }),
    imagesJson: json("images_json").$type<string[]>(),
    passengerCapacity: int("passenger_capacity").notNull().default(4),
    luggageCapacity: int("luggage_capacity").notNull().default(2),
    doors: int("doors").notNull().default(4),
    transmission: mysqlEnum("transmission", ["automatic", "manual"]).notNull().default("automatic"),
    fuelType: mysqlEnum("fuel_type", ["petrol", "diesel", "hybrid", "electric"])
      .notNull()
      .default("petrol"),
    hasAc: boolean("has_ac").notNull().default(true),
    licensePlate: varchar("license_plate", { length: 40 }),
    year: int("year"),
    status: mysqlEnum("status", ["available", "maintenance", "booked", "hidden"])
      .notNull()
      .default("available"),
    description: mediumtext("description"),
    featuresJson: json("features_json").$type<string[]>(),
    inclusionsJson: json("inclusions_json").$type<string[]>(),
    exclusionsJson: json("exclusions_json").$type<string[]>(),
    pricingJson: json("pricing_json").$type<Record<string, unknown>>().notNull(),
    customZonesJson: json("custom_zones_json").$type<unknown[]>(),
    addonsJson: json("addons_json").$type<unknown[]>(),
    rating: decimal("rating", { precision: 3, scale: 2 }).notNull().default("0.00"),
    reviewsCount: int("reviews_count").notNull().default(0),
    isPopular: boolean("is_popular").notNull().default(false),
    sortOrder: int("sort_order").notNull().default(0),
    createdAt: datetime("created_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`),
    updatedAt: datetime("updated_at")
      .notNull()
      .default(sql`CURRENT_TIMESTAMP`)
      .$onUpdateFn(() => new Date()),
  },
  (table) => [index("idx_rentals_tenant_status").on(table.tenantId, table.status, table.sortOrder)]
);

export const categories = mysqlTable(
  "categories",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
    slug: varchar("slug", { length: 140 }),
    icon: varchar("icon", { length: 255 }),
  },
  (table) => [index("idx_categories_tenant").on(table.tenantId)]
);

export const tourTypes = mysqlTable(
  "tour_types",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 120 }).notNull(),
  },
  (table) => [index("idx_tour_types_tenant").on(table.tenantId)]
);

export const locations = mysqlTable(
  "locations",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    featuredImage: varchar("featured_image", { length: 500 }),
    description: varchar("description", { length: 1000 }),
  },
  (table) => [index("idx_locations_tenant").on(table.tenantId)]
);

export const tourLabels = mysqlTable(
  "tour_labels",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 100 }).notNull(),
    color: varchar("color", { length: 20 }),
  },
  (table) => [index("idx_tour_labels_tenant").on(table.tenantId)]
);

export const globalAddons = mysqlTable(
  "global_addons",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    description: varchar("description", { length: 500 }),
    price: decimal("price", { precision: 12, scale: 2 }).notNull(),
    unit: mysqlEnum("unit", ["per person", "per booking"]).notNull().default("per person"),
  },
  (table) => [index("idx_global_addons_tenant").on(table.tenantId)]
);

export const globalTransports = mysqlTable(
  "global_transports",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    type: mysqlEnum("type", ["meet", "shared", "private"]).notNull().default("private"),
    carType: varchar("car_type", { length: 100 }),
    price: decimal("price", { precision: 12, scale: 2 }).notNull().default("0.00"),
    priceType: mysqlEnum("price_type", ["per_car", "per_person"]).notNull().default("per_car"),
    maxCapacity: int("max_capacity"),
    description: varchar("description", { length: 500 }),
  },
  (table) => [index("idx_global_transports_tenant").on(table.tenantId)]
);

export const urgencyPoints = mysqlTable(
  "urgency_points",
  {
    id: varchar("id", { length: 64 }).primaryKey(),
    tenantId: varchar("tenant_id", { length: 64 })
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 160 }).notNull(),
    description: varchar("description", { length: 500 }),
    icon: varchar("icon", { length: 64 }),
  },
  (table) => [index("idx_urgency_points_tenant").on(table.tenantId)]
);
