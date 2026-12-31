# PRD.md — Tripbone SaaS OS (MySQL + VPS Rebuild)

## 1. Executive Summary & Problem Statement

**Tripbone SaaS** is a multi-tenant, white-label Operating System for tour operators, Destination Management Companies (DMCs), activity providers, and private car-rental / chauffeur fleets.

### Core Problems Solved
1. **OTA Commission Leakage & Fragmented Tools:** Tour and fleet operators lose 15%–30% to OTAs (Viator, GetYourGuide, Klook) while juggling disconnected website builders, spreadsheets, WhatsApp messages, paper waivers, and manual invoicing.
2. **Payment & Regional Friction:** Operators in Southeast Asia, India, Europe, and the US need local + global gateways (Stripe, PayPal, Midtrans/QRIS, Xendit, Razorpay, Adyen, Wise, Bank Transfer, Cash on Arrival) without per-booking SaaS commissions (**BYOPG — Bring Your Own Payment Gateway**).
3. **Cloud Lock-In & Variable NoSQL Costs (Rebuild Motivation):** The v1 codebase runs on Firebase Firestore + Firebase Auth + Vercel Serverless Functions. Moving to **MySQL 8.0 + self-hosted VPS (Caddy + Node.js + Redis)** eliminates vendor lock-in, stops Firestore per-read billing spikes, unlocks real relational joins/reporting, enables persistent server-side security boundaries, and provides zero-cost custom domain SSL via Caddy On-Demand TLS.

---

## 2. Operating Modes (Dual-Context SaaS Architecture)

Tripbone operates in two strictly isolated runtime contexts resolved by request hostname:

| Mode | Host Resolution | Purpose |
|---|---|---|
| **Master SaaS Mode (`isMaster = true`)** | Primary root domain (`tripbone.com`), `app.*`, `docs.*`, or local dev root | B2B SaaS marketing site, pricing, directory showcase, tenant signup/onboarding, AppSumo license redemption, documentation hub, and **Platform SuperAdmin Console**. |
| **Tenant Storefront Mode (`isMaster = false`)** | Tenant subdomain (`{slug}.tripbone.com`), custom domain (`tours.operator.com`), or preview (`?tenant={slug}`) | Operator's public white-label storefront (Tours, Car Rentals, AI Trip Planner, Checkout, Booking Tracker, Waivers, Proposals) + **Tenant Admin / Supplier / Agent / Customer Portals**. |

---

## 3. Target Users & Roles

| Role | Scope | Primary Goals | Key Permissions |
|---|---|---|---|
| **Platform SuperAdmin** (`superadmin`) | Master SaaS | Manage tenants, plans, billing invoices, AppSumo codes, SaaS blog/docs, showcase directory, impersonation, and system health. | Full cross-tenant read/write, tenant provisioning/suspension/deletion, impersonation. |
| **Tenant Admin** (`admin`) | Single Tenant | Run the entire travel/fleet business: catalog, bookings, payments, fleet, waivers, invoices, website builder, custom domain, staff, reports. | Full CRUD within `tenant_id`; manage staff permissions and payment credentials. |
| **Operations Staff** (`staff`) | Single Tenant | Daily dispatch, booking confirmation, guide/driver assignment, WhatsApp/ticket replies, check-ins. | Granular RBAC via 19 boolean flags (`StaffPermissions`: `bookings`, `canCreateBookings`, `canEditBookings`, `canAssignGuides`, `canDeleteBookings`, `tours`, `canEditTours`, `carRental`, `inquiries`, `tickets`, `guides`, `reviews`, `analytics`, `coupons`, `marketing`, `websiteBuilder`, `finance`, `settings`, `userManagement`). |
| **Supplier / Vendor** (`supplier`) | Single Tenant | Submit & manage own tour inventory, view bookings for own products, track merchant fees and payouts. | Own tours (`supplier_id = user.id`), own bookings, own guides, payout ledger. |
| **B2B Agent / Concierge** (`agent`) | Single Tenant | Book tours/rentals for hotel/villa guests at contracted net rates (`discount_rate`). | Create bookings with automatic agent discount, view own booked reservations. |
| **End Customer / Traveler** (`customer`) | Single Tenant | Browse tours & vehicles, plan itineraries with AI, pay deposits/full amounts, sign waivers, download QR vouchers, track bookings. | Guest checkout or authenticated `/customer/*` dashboard (bookings, wishlist, saved AI plans, support tickets, profile). |

---

## 4. Core User Journeys

### Journey A: Tenant Onboarding & Go-Live (B2B SaaS)
1. Operator visits Master SaaS `/` or `/pricing` (or `/redeem` for AppSumo lifetime codes) and signs up at `/signup`.
2. Backend provisions `tenants` row, default `site_settings`, `payment_settings`, `communication_settings`, and the tenant `admin` user (7-day free trial + 7-day inactive grace window before auto-suspension).
3. Operator logs into `{slug}.tripbone.com/admin`, completes the Fundamental Onboarding checklist: brand/theme preset (`WebsiteBuilder`), BYOPG keys (`PaymentManager`), first tours (manual, JSON import, TinyFish OTA URL import, or AI Tour Magic), and custom domain DNS (`CustomDomainSettings` → Caddy On-Demand TLS).

### Journey B: Direct Tour Discovery & Booking (B2C Storefront)
1. Traveler lands on storefront `/` (rendered with tenant's active desktop/mobile theme preset), searches via `DualHeroSearch`, or asks the 24/7 AI Concierge (`Chatbot`) or `/planner` (`AIPlanner`).
2. Opens `/tour/:slug` (supports both `classic` sidebar flow and `package_modal` carousel + modal flow). Selects package, group-tiered participants (adult/child), date, time slot (respecting `cutOffHours` and `inventory` capacity), transport, accommodation/guide (for `multi_day` tours), and add-ons.
3. Proceeds to `/checkout/:tourId`: applies coupon code, selects full or split deposit payment, chooses any enabled tenant gateway (Stripe, PayPal, Midtrans, Xendit, Razorpay, Adyen, Wise, Bank Transfer, Pay on Arrival).
4. Upon payment/webhook confirmation: booking transitions to `confirmed`/`paid`, inventory decrements atomically in MySQL, PDF voucher + QR code email & WhatsApp notifications fire, and customer lands on `/booking-success/:id` (with link to `/waiver/:bookingId` if required).

### Journey C: Car Rental & Chauffeur Booking
1. Traveler visits `/rentals` (or switches Hero search tab to Car Rental).
2. Chooses `with_driver` (hourly, half-day, full-day) or `self_drive` (multi-day + refundable security deposit), delivery zone surcharge, and rental add-ons.
3. Completes unified checkout; operator dispatches driver/vehicle via `CarRentalBookingManager` with automated WhatsApp reminders and handover inspection (odometer, fuel, deposit refund).

### Journey D: Operator Fulfillment, Dispatch & Check-In
1. Booking arrives from Direct checkout, Manual entry, AI Email Booking Extractor (`ImportBooking`), or OCTO v1/v2 OTA API (`Viator`/`GYG`/`Klook`).
2. Operations assigns a Guide/Driver (`AssignGuideModal`), triggering one-click WhatsApp dispatch.
3. Guest signs digital waiver at `/waiver/:bookingId` (`WaiverSigningPage`).
4. On arrival day, staff scans QR voucher or taps NFC/RFID wristband (`RFIDCheckInDesk`) to mark `checked_in` / `attended`.
5. Finance generates B2B/VIP PDF invoices (`InvoiceManager`), settles supplier payouts (`PayoutManager`), and reviews ledger exports (`BookingReports`).

---

## 5. Complete Page & Route Inventory

### Master SaaS Pages (`isMaster = true`)
- **Marketing & Conversion:** `/` (`SaaSMarketing`), `/directory` (`SaaSShowcase`), `/features` + `/features/{ai,operations,sales,design,infrastructure}`, `/industries/:slug`, `/plugins`, `/compare/:slug`, `/pricing`, `/about`, `/contact`, `/blog`, `/blog/:slug`, `/terms`, `/privacy`, `/cookies`.
- **Onboarding & Docs:** `/login`, `/signup`, `/forgot-password`, `/verify-email`, `/redeem` (`AppSumoRedeem`), `/docs/:slug`, `/storyboard`, `/slides`.
- **Platform Admin:** `/superadmin/*` & `/admin/*` (`SaaSSuperAdmin` — tenants, billing plans, SaaS invoices, AppSumo codes, SaaS blog, knowledge base, global SEO/brand, site editor).

### Tenant Storefront Pages (`isMaster = false`)
- **Storefront Public:** `/`, `/tours`, `/tour/:slug` (alias `/tours/:slug`), `/rentals` (alias `/car-rental`), `/destinations`, `/price-list`, `/checkout/:tourId`, `/booking-success/:id`, `/track-booking`, `/planner` (`AIPlanner`), `/ai-hub`, `/proposal/:id`, `/waiver/:bookingId`, `/sign-waiver/:templateId`, `/blog`, `/blog/:slug`, `/about`, `/contact`, `/terms`, `/privacy`, `/page/:slug`, `/landing/:slug`.
- **Customer Portal (`/customer/*`):** `dashboard`, `bookings`, `wishlist`, `my-plans`, `profile`, `tickets`, `google-analytics`.
- **Tenant Admin / Partner Console (`/admin/*`, `/supplier/*`, `/agent/*`):** 35+ modular views covering Overview, Analytics, Bookings, Manual Booking, AI Email Import, Schedule Calendar, Live Inventory, RFID Check-In, Tours, Car Fleet & Rentals, Guides, Inquiries & VIP Proposals, Waivers, Invoices, Payouts, Payments (BYOPG + Health + Webhooks), Channel Manager (OCTO + iCal + Stop-Sell), Website Builder, Themes, Landing Pages, CMS Pages, Blog, Popups, Coupons, Reviews, Communication (Email + WhatsApp CRM), AI Hub, Users & Roles, Plugins Registry, Custom Domain, PWA Android App Builder, General Settings, Billing, and Disaster Recovery Backup/Restore.

---

## 6. Feature Catalog & Modular Plugin Matrix

Tripbone ships 35+ toggleable modules (`src/config/pluginsRegistry.ts`):
- **Sales:** Direct Tour Booking Engine, Car Rental & Chauffeur Fleet, Promo Coupons, VIP Web Proposals (`/proposal/:id`), B2B Partner/Agent Portal, Split/Deposit Payments.
- **Operations & Hardware:** Digital Liability Waivers, QR E-Ticket Scanner, RFID/NFC Wristband Check-In, Driver/Guide Dispatch, POS Thermal Ticket Printing, Live Inventory & Cut-Off Rules.
- **AI & Automation:** AI Tour Magic, Catalog-Grounded AI Trip Planner, 24/7 Storefront AI Concierge (with function calling), AI Email Booking Extractor, AI Blog/Proposal/Docs/FAQ Generators, TinyFish OTA Catalog & Competitor Price Importer.
- **Payments (BYOPG):** Stripe, PayPal (v2 & v6), Midtrans (QRIS/VA/Cards), Xendit, Razorpay, Adyen, Wise, Bank Transfer, Pay on Arrival.
- **Distribution:** OCTO v1/v2 OTA API Adapter (`/api/octo/*`), iCal availability feeds (`/api/ical/*`), Stop-Sell engine, Inbound OTA webhooks.
- **Communication:** Multi-provider Email (Resend, Mailjet, Brevo, SendGrid, EngineMailer, SMTP/Gmail) with PDF Vouchers & Manifests; Multi-provider WhatsApp (Meta WABA Cloud API, OpenWA, Whapi, WAutomation) with live CRM inbox.
- **Website, Analytics & Distribution:** 8+ built-in Theme Presets + 12 Mobile Presets (`joytime-special`, `klook-explorer`, etc.), Visual CMS & Landing Page Generator, SSR SEO Engine (`/sitemap.xml`, `/robots.txt`, dynamic OpenGraph), Custom Domains, PWA Builder, GA4/GTM/Meta Pixel/PostHog/Simple Analytics.

---

## 7. Rebuild Scope & Phased MVP Boundary

### Phase 1 — Core Rebuild MVP (Production Parity for Revenue & Operations)
- Multi-tenant MySQL 8.0 schema + Drizzle ORM + VPS Docker/Caddy infrastructure (On-Demand TLS custom domains).
- Self-hosted Auth (JWT + HttpOnly refresh cookies, RBAC middleware, password reset, email verification, SuperAdmin impersonation).
- Core CRUD APIs & Frontend migration: Tenants, Site/Theme Settings, Tours (packages, tiers, add-ons, transports, inventory), Bookings, Checkout + BYOPG Payments (with mandatory webhook signature verification), Car Rentals, Waivers, Invoices, Guides, Coupons, Reviews.
- SSR SEO Engine (`seoEngine.ts` on MySQL), Email + PDF Voucher pipeline, and Local/R2 Media Uploads.

### Phase 2 — Intelligence, Distribution & Real-Time Operations
- Gemini AI suite (Concierge, Planner, Tour Magic, Booking Extractor, Proposal/Blog/FAQ generators) + MCP server connections.
- Real-time WebSockets/SSE (WhatsApp CRM inbox, Live Inventory, RFID Check-In Desk, Booking notifications).
- OCTO v1/v2 OTA Channel Manager, iCal sync, TinyFish importer, AppSumo & Creem/TriPay SaaS billing.

### Phase 3 — Scale, Compliance & Migration Cutover
- One-time Firestore + Firebase Auth → MySQL ETL migration tool with integrity checks.
- Automated backups, Redis-backed rate limiting & pub/sub, Playwright E2E suite, and zero-downtime DNS cutover.
