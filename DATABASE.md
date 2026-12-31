# DATABASE.md (BACKEND.md) — MySQL 8.0 Relational Schema, Indexing & Migrations

> Consolidates all ~45 legacy Firestore collections (`TENANT_SPECIFIC_COLLECTIONS`, `firebase-blueprint.json`, `firestore.rules`, `src/types.ts`) into a clean, multi-tenant **MySQL 8.0 (InnoDB, `utf8mb4_unicode_ci`)** relational schema managed with **Drizzle ORM** (`drizzle-kit`).

---

## 1. Schema Design Principles

1. **Logical Multi-Tenancy with Strict FK Integrity:** Every tenant-owned table includes `tenant_id CHAR(36) NOT NULL` with a foreign key to `tenants(id)` (`ON DELETE CASCADE`) and composite indexes starting with `tenant_id` (`(tenant_id, ...)`).
2. **Primary Keys:** Use time-sortable **ULIDs** or **UUIDv7** stored as `CHAR(36)` (or `VARCHAR(36)`), preserving legacy Firestore document IDs (`VARCHAR(64)`) during ETL migration where helpful.
3. **Hybrid Relational + JSON Columns:** Normalize all filterable, joinable, aggregatable, and financial columns (`status`, `date`, `total_amount`, `email`, `slug`, `supplier_id`, `assigned_guide_id`). Store deeply nested document structures (tour itineraries, pricing tiers, `WebsiteBuilder` layout configs, `SiteSettings`, `rentalDetails`) in typed MySQL `JSON` columns.
4. **Money Precision:** Use `DECIMAL(12, 2)` for all currency amounts (never `FLOAT`/`DOUBLE`).
5. **No Dual-Path Duplication:** Consolidates legacy Firestore duplicates (`paymentSettings` + `settings/payment_*` → `payment_settings`; `rental_vehicles` + `rentalVehicles` → `rental_vehicles`; `tours/{id}/reviews` + `reviews` → `reviews`).
6. **Secret Encryption:** Columns named `*_encrypted` store AES-256-GCM ciphertext (`iv:authTag:ciphertext`) encrypted at the service layer.

---

## 2. Core Entity-Relationship Overview

```text
tenants (1) ──┬── (N) users ── (N) refresh_tokens / auth_tokens
              ├── (1) site_settings
              ├── (1) payment_settings
              ├── (1) communication_settings
              ├── (N) tours ──┬── (N) tour_inventory
              │               ├── (N) reviews
              │               └── (N) bookings
              ├── (N) rental_vehicles ── (N) bookings (booking_type='rental')
              ├── (N) bookings ──┬── (N) booking_logs
              │                  ├── (N) signed_waivers
              │                  └── (N) invoices (optional link)
              ├── (N) guides
              ├── (N) payouts ── (N) payout_bookings (M:N)
              ├── (N) waiver_templates ── (N) signed_waivers
              ├── (N) invoices (customer & SaaS)
              ├── (N) proposals / inquiries
              ├── (N) coupons / categories / tour_types / locations / tour_labels / addons / transports / urgency_points
              ├── (N) pages / blog_posts / popups / ai_faqs / ai_tips / saved_itineraries / support_tickets
              ├── (N) whatsapp_chats ── (N) whatsapp_messages
              ├── (N) channel_connections / webhook_logs / email_logs / media_assets / analytics_pageviews
```

---

## 3. Detailed Table Specifications

### A. Platform & Multi-Tenancy

#### `tenants`
| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `VARCHAR(64)` | `PRIMARY KEY` |
| `company_name` | `VARCHAR(180)` | `NOT NULL` |
| `slug` | `VARCHAR(100)` | `NOT NULL UNIQUE` (subdomain `{slug}.tripbone.com`) |
| `custom_domain` | `VARCHAR(255)` | `NULL UNIQUE` (normalized lowercase, no protocol) |
| `custom_domain_verified` | `BOOLEAN` | `DEFAULT FALSE` (checked by Caddy On-Demand TLS) |
| `is_saas` | `BOOLEAN` | `DEFAULT FALSE` |
| `plan` | `VARCHAR(40)` | `NOT NULL DEFAULT 'starter'` (`starter`, `professional`, `business`, `agency`, `enterprise`) |
| `billing_interval` | `ENUM('monthly','annual','lifetime')` | `DEFAULT 'monthly'` |
| `status` | `ENUM('trial','active','pending','inactive','suspended')` | `NOT NULL DEFAULT 'trial'` |
| `trial_ends_at` | `DATETIME` | `NULL` |
| `subscription_id` | `VARCHAR(128)` | `NULL` (Creem / TriPay / AppSumo ref) |
| `admin_email` | `VARCHAR(255)` | `NOT NULL` |
| `primary_color` | `VARCHAR(20)` | `DEFAULT '#FF7A00'` |
| `secondary_color` | `VARCHAR(20)` | `DEFAULT '#1F3B1F'` |
| `currency` | `VARCHAR(10)` | `DEFAULT 'USD'` |
| `language` | `VARCHAR(10)` | `DEFAULT 'en'` |
| `timezone` | `VARCHAR(64)` | `DEFAULT 'Asia/Makassar'` |
| `logo_url`, `favicon_url` | `VARCHAR(500)` | `NULL` |
| `contact_json` | `JSON` | `{ email, phone, address }` |
| `manual_payment_json` | `JSON` | Manual transfer proof metadata |
| `created_at`, `updated_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` |

#### `users`
| Column | Type | Constraints / Notes |
|---|---|---|
| `id` | `VARCHAR(64)` | `PRIMARY KEY` |
| `tenant_id` | `VARCHAR(64)` | `NULL` (`NULL` for Master SuperAdmins; FK → `tenants.id`) |
| `email` | `VARCHAR(255)` | `NOT NULL` |
| `password_hash` | `VARCHAR(255)` | `NULL` (Argon2id hash; `NULL` if OAuth-only) |
| `email_verified` | `BOOLEAN` | `NOT NULL DEFAULT FALSE` |
| `display_name` | `VARCHAR(180)` | `NOT NULL` |
| `photo_url` | `VARCHAR(500)` | `NULL` |
| `role` | `ENUM('superadmin','admin','staff','supplier','agent','customer')` | `NOT NULL DEFAULT 'customer'` |
| `status` | `ENUM('active','pending','suspended')` | `NOT NULL DEFAULT 'active'` |
| `permissions_json` | `JSON` | `StaffPermissions` (19 granular flags for `staff`) |
| `commission_rate` | `DECIMAL(5,2)` | `NULL` (suppliers) |
| `discount_rate` | `DECIMAL(5,2)` | `NULL` (agents) |
| `company_name`, `tax_id`, `phone_number`, `country` | `VARCHAR(180)` | `NULL` |
| `profile_meta_json` | `JSON` | Social URLs, bio, DOB, `payoutMethod`, `wishlist` array |
| `last_login_at`, `created_at`, `updated_at` | `DATETIME` | Timestamps |
- **Unique Index:** `UNIQUE KEY uq_users_tenant_email (tenant_id, email)` (plus unique email guard for `tenant_id IS NULL` superadmins).

#### `refresh_tokens` & `verification_tokens`
- `refresh_tokens(id, user_id, token_hash, family_id, expires_at, revoked_at, ip_address, user_agent, created_at)` — supports refresh token rotation and reuse detection.
- `verification_tokens(id, user_id, email, purpose ENUM('email_verify','password_reset','otp'), token_hash, expires_at, consumed_at, created_at)`.

---

### B. Settings & Configuration (1-to-1 per Tenant)

- **`site_settings`**: `tenant_id PK`, `site_name`, `site_description`, `support_email`, `support_phone`, `whatsapp_number`, `branding_preset`, `mobile_preset`, `theme_mode`, `default_cut_off_hours`, `plugins_json` (`Record<string, boolean>`), `seo_json` (GA4, GTM, Google Ads, title formats, AI crawlers), `external_reviews_json`, `car_rental_module_json`, `joytime_customization_json`, `android_app_json`, `section_styles_json`, `updated_at`.
- **`payment_settings`**: `tenant_id PK`, `active_provider_id`, `public_config_json` (safe publishable keys, enabled flags, bank transfer instructions, cash instructions), `secrets_encrypted LONGTEXT` (AES-256-GCM JSON of Stripe secret/webhook keys, Midtrans server key, Xendit keys, PayPal secret, Razorpay secret, Adyen API key, Wise API token), `updated_at`.
- **`communication_settings`**: `tenant_id PK`, `email_provider`, `whatsapp_provider`, `whatsapp_enabled`, `sender_email`, `sender_name`, `admin_notification_email`, `admin_notification_phone`, `templates_json` (email + WA templates), `secrets_encrypted LONGTEXT` (email API keys, SMTP creds, WABA/OpenWA/Whapi/WAutomation tokens, BYOK Gemini key, ImgBB key), `updated_at`.

---

### C. Catalog: Tours, Taxonomy, Inventory & Car Fleet

#### `tours`
| Column | Type | Notes |
|---|---|---|
| `id` | `VARCHAR(64)` | `PRIMARY KEY` |
| `tenant_id` | `VARCHAR(64)` | `NOT NULL`, FK → `tenants.id` |
| `supplier_id` | `VARCHAR(64)` | `NULL`, FK → `users.id` |
| `slug` | `VARCHAR(200)` | `NOT NULL` |
| `title` | `VARCHAR(255)` | `NOT NULL` |
| `description` | `MEDIUMTEXT` | `NOT NULL` |
| `location` | `VARCHAR(180)` | `NOT NULL` |
| `location_id`, `category_id`, `tour_type_id` | `VARCHAR(64)` | `NULL` |
| `duration` | `VARCHAR(80)` | `NOT NULL` |
| `tour_duration_type` | `ENUM('single_day','multi_day')` | `DEFAULT 'single_day'` |
| `booking_flow_style` | `ENUM('classic','package_modal')` | `DEFAULT 'classic'` |
| `regular_price`, `discount_price` | `DECIMAL(12,2)` | `regular_price NOT NULL` |
| `cut_off_hours` | `INT` | `DEFAULT 0` |
| `max_capacity`, `slot_capacity` | `INT` | `NULL` |
| `featured_image` | `VARCHAR(500)` | `NULL` |
| `status` | `ENUM('published','pending','draft','rejected')` | `DEFAULT 'draft'` |
| `is_popular` | `BOOLEAN` | `DEFAULT FALSE` |
| `rating` | `DECIMAL(3,2)` | `DEFAULT 0.00` |
| `reviews_count` | `INT` | `DEFAULT 0` |
| `packages_json` | `JSON` | `TourPackage[]` with `PricingTier[]` |
| `itinerary_json` | `JSON` | Single-day & `multiDayItinerary` |
| `content_json` | `JSON` | `highlights`, `inclusions`, `exclusions`, `infoSections`, `faqs`, `languages`, `gallery`, `timeSlots`, `accommodations`, `multiDayGuides`, `customAddOns`, `addOnIds`, `transportIds`, `labelIds`, `urgencyPointIds`, `meetingPoint`, `pickupAreas` |
| `seo_json` | `JSON` | `{ title, description, keywords, ogImage }` |
| `created_at`, `updated_at` | `DATETIME` | Timestamps |
- **Indexes:** `UNIQUE (tenant_id, slug)`, `INDEX idx_tours_tenant_status (tenant_id, status, is_popular)`, `INDEX idx_tours_supplier (tenant_id, supplier_id)`.

#### `tour_inventory`
- `(id, tenant_id, tour_id, date DATE, time_slot VARCHAR(32), booked_count INT DEFAULT 0, max_capacity INT NOT NULL, is_stop_sold BOOLEAN DEFAULT FALSE, updated_at)`
- **Unique Index:** `UNIQUE (tenant_id, tour_id, date, time_slot)` — enables atomic `SELECT ... FOR UPDATE` capacity checks.

#### `rental_vehicles`
- `(id, tenant_id, name, model, brand, category, featured_image, images_json, passenger_capacity, luggage_capacity, doors, transmission, fuel_type, has_ac, license_plate, year, status ENUM('available','maintenance','booked','hidden'), description, features_json, inclusions_json, exclusions_json, pricing_json, custom_zones_json, addons_json, rating, reviews_count, is_popular, sort_order, created_at, updated_at)`
- **Index:** `(tenant_id, status, category, sort_order)`.

#### Taxonomy & Reusable Catalog Tables
- `categories(id, tenant_id, name, slug, icon)`
- `tour_types(id, tenant_id, name)`
- `locations(id, tenant_id, name, featured_image, description)`
- `tour_labels(id, tenant_id, name, color)`
- `global_addons(id, tenant_id, name, description, price DECIMAL(12,2), unit ENUM('per person','per booking'))`
- `global_transports(id, tenant_id, name, type ENUM('meet','shared','private'), car_type, price DECIMAL(12,2), price_type ENUM('per_car','per_person'), max_capacity, description)`
- `urgency_points(id, tenant_id, title, description, icon)`

---

### D. Bookings, Dispatch, Waivers, Finance & Payouts

#### `bookings`
| Column | Type | Notes |
|---|---|---|
| `id` | `VARCHAR(64)` | `PRIMARY KEY` |
| `booking_reference` | `VARCHAR(32)` | `NOT NULL` (e.g., `TB-2026-8412`) |
| `tenant_id` | `VARCHAR(64)` | `NOT NULL`, FK → `tenants.id` |
| `booking_type` | `ENUM('tour','rental')` | `NOT NULL DEFAULT 'tour'` |
| `tour_id` | `VARCHAR(64)` | `NULL`, FK → `tours.id` |
| `vehicle_id` | `VARCHAR(64)` | `NULL`, FK → `rental_vehicles.id` |
| `user_id` | `VARCHAR(64)` | `NULL`, FK → `users.id` (nullable for guest checkout) |
| `supplier_id` | `VARCHAR(64)` | `NULL`, FK → `users.id` |
| `assigned_guide_id` | `VARCHAR(64)` | `NULL`, FK → `guides.id` |
| `service_date` | `DATE` | `NOT NULL` |
| `time_slot` | `VARCHAR(32)` | `NULL` |
| `customer_name`, `customer_email`, `customer_phone` | `VARCHAR(255)` | Indexed for tracker/search |
| `customer_json` | `JSON` | Country, nationality, pickupAddress, specialRequirements |
| `adults_count`, `children_count` | `INT` | `DEFAULT 1`, `DEFAULT 0` |
| `package_name` | `VARCHAR(255)` | `NULL` |
| `coupon_code` | `VARCHAR(64)` | `NULL` |
| `subtotal_amount`, `discount_amount`, `agent_discount`, `transport_total`, `merchant_fee`, `supplier_earnings`, `total_amount`, `paid_amount` | `DECIMAL(12,2)` | Financial breakdown |
| `currency` | `VARCHAR(10)` | `DEFAULT 'USD'` |
| `status` | `ENUM('pending','confirmed','cancelled','review_required','completed')` | `NOT NULL DEFAULT 'pending'` |
| `payment_method` | `VARCHAR(64)` | `NOT NULL` |
| `payment_status` | `ENUM('pending','partial','paid','failed','refunded')` | `NOT NULL DEFAULT 'pending'` |
| `payment_id` | `VARCHAR(180)` | External gateway transaction/order ID |
| `booking_source` | `VARCHAR(64)` | `Direct`, `Klook`, `Viator`, `GetYourGuide`, `Manual`, `Agent`, `OCTO` |
| `octo_uuid` | `VARCHAR(64)` | `NULL UNIQUE` (for OTA OCTO bookings) |
| `rfid_tag` | `VARCHAR(128)` | `NULL` |
| `check_in_status` | `ENUM('pending','checked_in','attended')` | `DEFAULT 'pending'` |
| `checked_in_at` | `DATETIME` | `NULL` |
| `waiver_status` | `ENUM('pending','signed','exempt')` | `DEFAULT 'pending'` |
| `payout_id` | `VARCHAR(64)` | `NULL`, FK → `payouts.id` |
| `payout_status` | `ENUM('pending','queued','paid')` | `DEFAULT 'pending'` |
| `details_json` | `JSON` | `selectedAddOns`, `selectedTransport`, `selectedAccommodation`, `selectedGuideOption`, `rentalDetails`, `pricingBreakdown`, `bookedBy` |
| `internal_notes` | `TEXT` | `NULL` |
| `created_at`, `updated_at` | `DATETIME` | Timestamps |
- **Indexes:** `UNIQUE (tenant_id, booking_reference)`, `INDEX idx_bookings_tenant_date (tenant_id, service_date, status)`, `INDEX idx_bookings_tracker (booking_reference, customer_email)`, `INDEX idx_bookings_rfid (tenant_id, rfid_tag)`, `INDEX idx_bookings_supplier (tenant_id, supplier_id, payout_status)`, `INDEX idx_bookings_payment (payment_id)`.

#### Supporting Operations & Finance Tables
- `booking_logs(id, tenant_id, booking_id, type ENUM('status_change','note','system','assignment'), message, actor_id, actor_name, created_at)`
- `guides(id, tenant_id, supplier_id, name, whatsapp, is_active, created_at)`
- `coupons(id, tenant_id, code, discount_type ENUM('percentage','fixed'), discount_value DECIMAL(12,2), min_booking_value DECIMAL(12,2), expiry_date DATE, max_uses INT, used_count INT, is_active BOOLEAN)` — `UNIQUE (tenant_id, code)`
- `waiver_templates(id, tenant_id, title, activity_type, description, terms_content MEDIUMTEXT, is_default, active, requirements_json, medical_questions_json, applied_tour_ids_json, created_at, updated_at)`
- `signed_waivers(id, tenant_id, booking_id, tour_id, template_id, signer_name, signer_email, signer_phone, signer_country, participants_json, consents_json, signature_url, signed_at, ip_address, user_agent, status ENUM('valid','revoked'), created_at)`
- `invoices(id, tenant_id, scope ENUM('saas_subscription','tenant_customer'), booking_id, invoice_number, issue_date, due_date, currency, status ENUM('draft','unpaid','paid','overdue','cancelled'), subtotal, discount_amount, tax_amount, total_amount, paid_amount, balance_due, customer_json, items_json, payment_button_json, bank_details_json, audit_logs_json, sent_at, paid_at, created_at, updated_at)` — `UNIQUE (tenant_id, scope, invoice_number)`
- `payouts(id, tenant_id, supplier_id, amount DECIMAL(12,2), currency, status ENUM('pending','completed','cancelled'), payout_method_json, reference_number, notes, processed_at, created_at, updated_at)`

---

### E. CMS, Marketing, CRM, AI, OTA Channels & SaaS Platform Tables

- **Reviews:** `reviews(id, tenant_id, tour_id, user_id, user_name, user_photo, nationality, tour_date, rating TINYINT, title, comment TEXT, images_json, platform, external_url, status ENUM('pending','approved','rejected'), is_verified, created_at)` — `INDEX (tenant_id, tour_id, status)`.
- **CMS & Marketing:** `pages(id, tenant_id, slug, title, content MEDIUMTEXT, is_landing_page, sections_json, seo_json, updated_at)`, `blog_posts(id, tenant_id, is_saas BOOLEAN, slug, title, excerpt, content MEDIUMTEXT, featured_image, category, tags_json, author, status, seo_json, published_at, created_at, updated_at)`, `popups(id, tenant_id, title, content, image_url, cta_text, cta_link, is_active, display_delay, type, updated_at)`.
- **Inquiries, Proposals & Support:** `inquiries(id, tenant_id, user_id, user_name, user_email, user_phone, plan_title, summary, itinerary_json, form_data_json, status, created_at)`, `proposals(id, tenant_id, inquiry_id, slug, title, customer_json, days_json, pricing_json, status, created_at, updated_at)`, `support_tickets(id, tenant_id, user_id, subject, category, status, created_at, updated_at)` + `support_ticket_messages(id, ticket_id, sender_id, sender_name, sender_role, body, created_at)`.
- **AI Hub & Plans:** `ai_faqs(id, tenant_id, question, answer TEXT, category, is_published, views, helpful_count, created_at)`, `ai_tips(id, tenant_id, title, content TEXT, category, is_published, created_at)`, `saved_itineraries(id, tenant_id, user_id, plan_title, summary, itinerary_json, created_at)`.
- **WhatsApp CRM & Comms Logs:** `whatsapp_chats(id, tenant_id, chat_id, contact_name, session_id, last_message_json, updated_at)` — `UNIQUE (tenant_id, chat_id)`; `whatsapp_messages(id, tenant_id, chat_id, external_msg_id, from_number, to_number, body TEXT, direction ENUM('incoming','outgoing'), from_me, msg_timestamp BIGINT, session_id, created_at)`; `email_logs(id, tenant_id, type, recipient, provider, status, error_message, metadata_json, created_at)`.
- **OTA Channels & Webhooks:** `channel_connections(id, tenant_id, channel, api_key_hash, config_encrypted, is_active, created_at)`, `webhook_logs(id, tenant_id, source, event_type, status_code, payload_json, response_json, signature_valid BOOLEAN, retry_count, created_at)`, `channel_stop_sell_logs(id, tenant_id, tour_id, date, reason, created_at)`.
- **Media & Analytics:** `media_assets(id, tenant_id, uploaded_by, original_name, mime_type, size_bytes, storage_key, public_url, created_at)`, `analytics_pageviews(id BIGINT AUTO_INCREMENT, tenant_id, path, referrer, session_id, user_agent, keywords, created_at)` — partitioned/indexed by `(tenant_id, created_at)`.
- **Master SaaS Tables:** `billing_plans`, `appsumo_codes`, `appsumo_webhook_logs`, `demo_leads`, `client_showcase`, `documentation_categories`, `documentation_articles`, `knowledge_base`, `global_settings` (`globalSEO`, `globalBrand`, `announcements`).

---

## 4. Migrations Strategy (`drizzle-kit`)

1. All schema files live in `src/server/db/schema/*.ts`.
2. Generate SQL migration diffs with `npx drizzle-kit generate`.
3. Apply migrations deterministically on boot or deploy via `npx drizzle-kit migrate` (never run destructive `push` in production).
4. Keep every migration backward-compatible (expand → backfill → contract) to allow zero-downtime VPS rolling restarts.

---

## 5. Seed Data (`src/server/db/seed.ts`)

Running `npm run db:seed` idempotently (`ON DUPLICATE KEY UPDATE`) creates:
1. **Default SaaS Billing Plans:** `starter`, `professional`, `business`, `agency`, `enterprise` (monthly/annual/lifetime pricing + feature quotas).
2. **Global Platform Settings:** `globalSEO` & `globalBrand` rows in `global_settings`.
3. **Initial Platform SuperAdmin:** Uses `SEED_SUPERADMIN_EMAIL` & `SEED_SUPERADMIN_PASSWORD` from `.env` (hashed with Argon2id; never hardcoded default passwords like `admin123` in production).
4. **Optional Demo Tenant (`demo`):** Sample tours, 2 rental vehicles, default waiver template, urgency points, and JoyTime preset for staging/local verification.
