# FEATURES.md — Per-Feature Full-Stack Implementation Guide

> Maps every core Tripbone SaaS module across **Frontend → Express API → MySQL Schema → Automated Tests** so engineers can rebuild module-by-module cleanly.

---

## 1. Multi-Tenant Host Resolution & Workspace Lifecycle
- **Frontend:** `src/lib/TenantContext.tsx`, `src/lib/SettingsContext.tsx`, `src/App.tsx` (status enforcement: `trial` → 7d `inactive` grace banner → `suspended` lock screen).
- **Backend:** `tenantResolver.ts` middleware (Redis cache `host:{hostname}`), `GET /api/v1/tenant/resolve`, `POST /api/v1/workspaces/provision`, `domains.routes.ts` + `/api/internal/domains/tls-ask`.
- **Database:** `tenants`, `site_settings`, `global_settings`.
- **Tests:** Subdomain resolution, verified custom domain resolution, unknown host `404` workspace screen, trial→inactive→suspended state transitions, Caddy TLS ask rejects unverified domains (`403`).

---

## 2. Tour Catalog, Pricing Tiers & Dual Tour Detail Flows
- **Frontend:** `Tours.tsx`, `TourDetail.tsx` (`classic` `BookingForm.tsx` vs `package_modal` `TourDetailPackageModalView.tsx`, `PackageDetailsModal.tsx`, `BookingOptionsModal.tsx`), Admin `TourListing.tsx` (JSON Export/Import, TinyFish Import), `TourEditorForm.tsx`, `AdminAiModal.tsx`, `CopyTourModal.tsx`.
- **Backend:** `tours.routes.ts` (`GET/POST/PATCH/DELETE /api/v1/tours`, `/tours/import-json`, `/tours/export-json`, `/tours/:id/availability`, `/inventory/bulk`).
- **Database:** `tours`, `tour_inventory`, `categories`, `tour_types`, `locations`, `tour_labels`, `global_addons`, `global_transports`, `urgency_points`.
- **Tests:** Unique `(tenant_id, slug)` enforcement; cross-tenant JSON import strips old `id`/`tenant_id` and mints unique slug; group pricing tier math (min/max pax adult+child); cut-off hours (`cutOffUtils.ts`) blocks bookings inside cut-off window.

---

## 3. Car Rental & Chauffeur Fleet Module
- **Frontend:** `CarRentals.tsx`, `RentalVehicleCard.tsx`, `RentalBookingModal.tsx`, `CarRentalShowcase.tsx`, `DualHeroSearch.tsx`, Admin `FleetManager.tsx`, `CarRentalBookingManager.tsx`, `RentalAutomations.tsx`, `RentalModuleSettings.tsx`.
- **Backend:** `rentals.routes.ts` (`rental_vehicles` CRUD, `POST /api/v1/rentals/quote`, `PATCH /api/v1/bookings/:id/rental-dispatch`), BullMQ scheduled jobs for pre-trip and post-trip WhatsApp/email reminders.
- **Database:** `rental_vehicles`, `bookings` (`booking_type='rental'`, `vehicle_id`, `details_json.rentalDetails`), `site_settings.car_rental_module_json`.
- **Tests:** `self_drive` minimum days + deposit math vs `with_driver` half-day/full-day/hourly + zone surcharge; handover odometer/fuel & deposit refund state transitions.

---

## 4. Transactional Booking Engine, Coupons & Universal BYOPG Checkout
- **Frontend:** `Checkout.tsx`, `CheckoutModernFlow.tsx`, `PayPalV6Container.tsx`, `BookingSuccess.tsx`, `BookingTracker.tsx`, Admin `BookingManager.tsx`, `BookingDetailModal.tsx`, `CreateManualBookingModal.tsx`, `PaymentManager.tsx`, `PaymentHealthDashboard.tsx`, `WebhookMonitor.tsx`, `CouponManager.tsx`.
- **Backend:** `bookings.routes.ts` (ACID `SELECT ... FOR UPDATE` inventory reservation + server-side authoritative price calculation), `payments.routes.ts` (`PaymentGatewayRegistry` for 9 providers), `webhooks.routes.ts` (raw-body signature validation + idempotent settlement).
- **Database:** `bookings`, `booking_logs`, `tour_inventory`, `coupons`, `payment_settings` (encrypted secrets + public config), `webhook_logs`.
- **Tests:** Concurrent checkout race condition test (2 guests racing for last 1 spot → exactly 1 succeeds, 1 receives `409`); tampered client price ignored in favor of server calculation; invalid webhook signature returns `401` and does NOT mark booking paid; duplicate webhook replay is idempotent.

---

## 5. Dispatch, Guides, QR E-Tickets & RFID/NFC Check-In
- **Frontend:** `AssignGuideModal.tsx`, `GuideManager.tsx`, `ScheduleCalendar.tsx`, `RFIDCheckInDesk.tsx`, `BookingSuccess.tsx` (QR voucher).
- **Backend:** `POST /api/v1/bookings/:id/assign-guide` (updates `assigned_guide_id`, logs assignment, enqueues WhatsApp dispatch), `POST /api/v1/bookings/checkin` (matches QR booking ref or `rfid_tag`, updates `check_in_status` & `checked_in_at`, emits Socket.IO event).
- **Database:** `guides`, `bookings` (`assigned_guide_id`, `rfid_tag`, `check_in_status`, `checked_in_at`), `booking_logs`.
- **Tests:** Guide assignment logs audit event; duplicate QR/RFID check-in handled gracefully with timestamp; cross-tenant RFID tag lookup returns `404`.

---

## 6. Digital Liability Waivers
- **Frontend:** `WaiverSigningPage.tsx` (`/waiver/:bookingId`, `/sign-waiver/:templateId`), `SignaturePad.tsx`, Admin `WaiverManager.tsx`, `WaiverTemplateEditorModal.tsx`, `WaiverViewerModal.tsx`.
- **Backend:** `waivers.routes.ts` — public template/booking lookup, `POST /api/v1/waivers/sign` (stores signature image in R2/local storage instead of giant base64 DB strings, records IP + User-Agent + timestamp, updates `bookings.waiver_status='signed'`).
- **Database:** `waiver_templates`, `signed_waivers`, `bookings`.
- **Tests:** Public signing links cleanly to booking; unsigned/revoked waiver flagged on check-in desk; other customers cannot read someone else's signed waiver PII.

---

## 7. PDF Invoicing, VIP Proposals, Supplier Payouts & Reports
- **Frontend:** `InvoiceManager.tsx`, `InvoiceGeneratorModal.tsx`, `InvoiceViewerModal.tsx`, `ProposalGenerator.tsx`, `ProposalView.tsx`, `InquiryManager.tsx`, `PayoutManager.tsx`, `BookingReports.tsx`.
- **Backend:** `invoices.routes.ts`, `proposals.routes.ts`, `payouts.routes.ts`, `reports.routes.ts` (SQL `SUM`/`GROUP BY` revenue, net supplier earnings, conversion funnel), BullMQ PDF invoice email sender.
- **Database:** `invoices`, `inquiries`, `proposals`, `payouts`, `bookings` (`payout_id`, `payout_status`, `merchant_fee`, `supplier_earnings`).
- **Tests:** Invoice subtotal/discount/tax/balance calculations; supplier payout locks linked `bookings.payout_status='paid'` inside transaction preventing double payout; `BookingReports` SQL totals match ledger.

---

## 8. Communication Hub (Email + WhatsApp CRM)
- **Frontend:** `CommunicationManager.tsx`, `MailjetTester.tsx`, `TicketManager.tsx`, `Dashboard/Tickets.tsx`.
- **Backend:** `comms.routes.ts`, `whatsapp.routes.ts`, BullMQ `email` & `whatsapp` queues, Socket.IO room broadcasts on inbound Meta WABA / Whapi / OpenWA / WAutomation webhooks.
- **Database:** `communication_settings`, `email_logs`, `whatsapp_chats`, `whatsapp_messages`, `support_tickets`, `support_ticket_messages`.
- **Tests:** Webhook signature verification; inbound message persists and emits Socket.IO event only to owning `tenant:{id}` room; failed SMTP retries 3 times and logs error in `email_logs`.

---

## 9. Website Builder, Themes, CMS, SEO & Analytics
- **Frontend:** `WebsiteBuilder.tsx`, `ThemeManager.tsx`, `JoyTimeCustomizer.tsx`, `LandingPageGenerator.tsx`, `PageManager.tsx`, `PopupManager.tsx`, `BlogArchive.tsx`, `BlogPostDetail.tsx`, `CustomPageView.tsx`, `AndroidAppBuilder.tsx`, `SimpleAnalyticsDashboard.tsx`, `AnalyticsManager.tsx`, `ConversionFunnelTracker.tsx`.
- **Backend:** `cms.routes.ts`, `analytics.routes.ts`, `src/server/seoEngine.ts` (SSR `<title>`, OpenGraph, JSON-LD, `/sitemap.xml`, `/robots.txt` backed by MySQL + Redis cache).
- **Database:** `site_settings`, `pages`, `blog_posts`, `popups`, `analytics_pageviews`.
- **Tests:** SSR HTML contains exact tour `og:title`/`og:image` for curl/crawlers; custom landing page slug renders enabled sections; GA/GTM `dataLayer` resets on tenant switch.

---

## 10. AI Suite, OCTO OTA Distribution & Master SaaS Admin
- **Frontend:** `AIPlanner.tsx`, `Chatbot.tsx`, `SaaSChatbot.tsx`, `ImportBooking.tsx`, `AIHub.tsx`, `AIHubManager.tsx`, `ChannelManager.tsx`, `SaaSSuperAdmin.tsx`, `BillingView.tsx`, `AppSumoRedeem.tsx`, `BackupManager.tsx`, `DisasterRecoveryBackup.tsx`.
- **Backend:** `gemini.routes.ts` + `src/server/mcp/`, `octo.routes.ts`, `appsumo.routes.ts`, `billing.routes.ts`, `superadmin.routes.ts`, `backup.routes.ts`.
- **Database:** `ai_faqs`, `ai_tips`, `saved_itineraries`, `channel_connections`, `channel_stop_sell_logs`, `billing_plans`, `appsumo_codes`, `appsumo_webhook_logs`, `demo_leads`, `client_showcase`, `documentation_*`.
- **Tests:** OCTO booking → confirm → cancel lifecycle decrements/restores `tour_inventory`; AppSumo license code cannot be redeemed twice; AI Concierge never returns tours belonging to another tenant; tenant backup JSON only exports owning `tenant_id` rows.
