# PLAN.md — Phased Implementation Roadmap (Firebase + Vercel → MySQL + VPS)

> Structured 7-phase execution plan designed to rebuild Tripbone SaaS onto **MySQL 8.0 + Redis + Caddy VPS** without regressions, breaking the migration into verifiable vertical slices.

---

## Timeline & Phase Summary

| Phase | Duration | Priority | Key Deliverable | Dependencies |
|---|---|---|---|---|
| **Phase 0: Infrastructure & Foundation** | Week 1 | P0 (Blocker) | Docker Compose (MySQL 8, Redis 7, Caddy 2), Drizzle schema, migrations, seed script, AES-256-GCM crypto utility | None |
| **Phase 1: Auth, RBAC & Multi-Tenant Core** | Week 2 | P0 (Blocker) | Self-hosted Argon2id + JWT/Cookie auth, RBAC middleware, `tenantResolver`, SuperAdmin impersonation, `TenantContext` + `AuthContext` ported | Phase 0 |
| **Phase 2: Catalog, Inventory & Car Fleet** | Week 3 | P0 (Core) | Tours CRUD, JSON Export/Import, Atomic `tour_inventory`, Taxonomy, Car Rental Fleet & Quote API, Storefront Home/Tours/TourDetail/CarRentals ported | Phase 1 |
| **Phase 3: Bookings, Checkout & BYOPG Payments** | Week 4 | P0 (Revenue) | Transactional booking engine, Coupons, 9 BYOPG gateways, raw-body verified Webhooks, Guest Tracker, BookingSuccess QR voucher | Phase 2 |
| **Phase 4: Operations, Finance, Waivers & CMS** | Week 5 | P1 (Ops) | Digital Waivers, PDF Invoices, Supplier Payouts, Guides, Reviews, CMS Pages/Blog/Popups, WebsiteBuilder, Support Tickets, BullMQ Email/WhatsApp workers | Phase 3 |
| **Phase 5: Real-Time, AI Agents, MCP & OTAs** | Week 6 | P1 (Diff) | Socket.IO (WhatsApp CRM, RFID Check-In, Live Inventory), Gemini AI suite + Domain MCP Server, TinyFish, OCTO v1/v2 API, iCal, SSR SEO Engine | Phase 4 |
| **Phase 6: SaaS Platform, Custom Domains & Media** | Week 7 | P1 (SaaS) | SuperAdmin Console ported, Creem/TriPay/AppSumo billing, Caddy On-Demand TLS domain verification, R2/S3 uploads, Backup/Restore | Phase 5 |
| **Phase 7: ETL Migration, QA & VPS Cutover** | Week 8 | P0 (Launch) | Firestore→MySQL ETL script, security & load testing, staging dress rehearsal, DNS cutover, remove Firebase & Vercel dependencies | Phase 6 |

---

## Detailed Task Breakdown

### Phase 0: Infrastructure & Database Foundation (P0)
- [ ] Create `Dockerfile`, `docker-compose.yml` (`mysql`, `redis`, `app`, `worker`, `caddy`), and `caddy/Caddyfile`.
- [ ] Configure `src/server/config/env.ts` (Zod env validation), `db.ts` (`mysql2` pool + Drizzle), `redis.ts` (`ioredis`).
- [ ] Implement split Drizzle schema files (`src/server/db/schema/*.ts`) matching `DATABASE.md`.
- [ ] Generate initial SQL migrations (`drizzle-kit generate`) and create idempotent `seed.ts`.
- [ ] Implement `crypto.ts` (AES-256-GCM encrypt/decrypt for tenant secrets) and Pino structured logger.

### Phase 1: Authentication, RBAC & Tenant Resolution (P0)
- [ ] Implement `auth.routes.ts` (register, login, refresh rotation + reuse detection, logout, verify-email, forgot/reset password, impersonate).
- [ ] Build `tenantResolver.ts` (Redis-cached `Host` → `tenants` lookup) and `rbac.ts` (`requireAuth`, `requireRole`, `requirePermission`, tenant boundary guard).
- [ ] Install `@tanstack/react-query` and create `src/api/client.ts` with automatic 401 token refresh interceptor.
- [ ] Refactor `TenantContext.tsx`, `AuthContext.tsx`, `Auth.tsx`, `SaaSHome.tsx`, `ForgotPassword.tsx`, `VerifyEmail.tsx` to use `/api/v1/auth/*` and `/api/v1/tenant/resolve`.

### Phase 2: Catalog, Inventory & Car Fleet (P0)
- [ ] Build `tours.routes.ts` (list, detail by slug, CRUD, JSON import/export, taxonomy CRUD, bulk availability/stop-sell).
- [ ] Build `rentals.routes.ts` (`rental_vehicles` CRUD, server-side quote calculator).
- [ ] Build `settings.routes.ts` (`site_settings`, `WebsiteBuilder`, theme presets, plugins).
- [ ] Port Storefront `Home.tsx`, `Tours.tsx`, `TourDetail.tsx` (`classic` + `package_modal`), `CarRentals.tsx`, `Destinations.tsx`, `PriceList.tsx` and Admin `TourListing`, `TourEditorForm`, `FleetManager`, `LiveInventoryManager`, `WebsiteBuilder` to React Query.

### Phase 3: Bookings, Checkout & BYOPG Payments (P0)
- [ ] Implement transactional `POST /api/v1/bookings` (`SELECT ... FOR UPDATE` on `tour_inventory`, server-side price recalculation, coupon validation, agent discount).
- [ ] Port `PaymentService.ts` and all 9 gateways in `src/services/payment/providers/*` to read decrypted secrets from MySQL `payment_settings`.
- [ ] Enforce mandatory raw-body cryptographic signature checks on `/api/payment/webhook/:provider/:tenantId` before settling bookings; log all attempts to `webhook_logs`.
- [ ] Port `Checkout.tsx`, `CheckoutModernFlow.tsx`, `BookingSuccess.tsx`, `BookingTracker.tsx`, `BookingManager.tsx`, `CreateManualBookingModal.tsx`, `PaymentManager.tsx`.

### Phase 4: Operations, Waivers, Invoices, CMS & Workers (P1)
- [ ] Build BullMQ worker (`src/server/worker.ts`) for async Email (+ PDF Voucher/Manifest), WhatsApp dispatch, and scheduled Car Rental pre-trip/post-trip automations.
- [ ] Build routes & port UI for: Waivers (`waivers.routes.ts`), Invoices (`invoices.routes.ts`), Payouts & Reports, Guides, Inquiries & VIP Proposals, Reviews, Coupons, CMS Pages/Blog/Popups, Support Tickets, and Customer Dashboard (`/customer/*`).

### Phase 5: Real-Time Socket.IO, Gemini AI, MCP & OCTO OTAs (P1)
- [ ] Add Socket.IO server with JWT handshake and `tenant:{tenantId}` rooms; wire live updates to WhatsApp CRM, `RFIDCheckInDesk`, and `LiveInventoryManager`.
- [ ] Port `src/server/routes/gemini.ts` and `chatbotHandler.ts` to MySQL (removing cross-tenant fallback) and mount Domain MCP tool registry (`src/server/mcp/`).
- [ ] Port `src/server/routes/octo.ts`, iCal feeds, SSRF-hardened TinyFish endpoints, and `src/server/seoEngine.ts` (with Redis SEO cache).

### Phase 6: Master SaaS, Custom Domains & Media (P1)
- [ ] Port `SaaSSuperAdmin.tsx`, `SaaSMarketing.tsx`, `SaaSShowcase.tsx`, `DocsPage.tsx`, `AppSumoRedeem.tsx`.
- [ ] Port Creem, TriPay, and AppSumo webhooks with strict HMAC verification; guard mock checkouts to `NODE_ENV !== 'production'`.
- [ ] Replace Vercel Domains API with DNS check (`domains.routes.ts`) + Caddy On-Demand TLS endpoint (`/api/internal/domains/tls-ask`).
- [ ] Port `/api/v1/uploads` to Cloudflare R2 / S3 (or persistent `/uploads` volume) + `media_assets` table; port tenant Backup/Restore (`mysqldump`/JSON).

### Phase 7: Data Migration, Verification & Production Cutover (P0)
- [ ] Run `scripts/migrate-firestore-to-mysql.ts` against staging; verify row counts, financial totals, and sample booking/tour integrity.
- [ ] Execute full test suite (`TESTING.md`): unit, API RBAC/tenant-isolation, webhook forgery tests, concurrency booking test, Playwright E2E.
- [ ] Remove `firebase`, `firebase-admin`, `vercel.json`, `api/ssr.ts`, `firebase-applet-config.json`, `firestore.rules`.
- [ ] Cut over DNS (`A`/`AAAA` for root + wildcard `*.tripbone.com` → VPS IP), verify Caddy SSL issuance, and monitor logs + slow queries for 72h.
