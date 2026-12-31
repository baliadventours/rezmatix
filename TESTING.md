# TESTING.md — Unit, API Integration, E2E, Performance & Security QA Strategy

> Ensures the MySQL + VPS rebuild achieves full feature parity, zero multi-tenant data leaks, ACID inventory safety, and sub-200ms API latency.

---

## 1. Test Pyramid & Tooling

| Layer | Tooling | Scope & Target | When Run |
|---|---|---|---|
| **Static & Type Safety** | `tsc --noEmit`, ESLint, `drizzle-kit check` | Strict TypeScript, zero `any` regressions in API contracts, schema/migration parity | Every commit (pre-push / CI) |
| **Unit Tests** | **Vitest** | Pricing tier math, cut-off logic (`cutOffUtils`), rental quote calculator, AES-256-GCM encryption, Zod validators, webhook signature verifiers | Every commit (< 15s) |
| **API & DB Integration** | **Vitest + Supertest** against ephemeral **MySQL 8 + Redis** Docker test DB | All `/api/v1/*`, `/api/octo/*`, RBAC matrix, tenant isolation, transactional booking concurrency, webhook idempotency | Every PR (< 60s) |
| **End-to-End (Browser)** | **Playwright** | Critical multi-tenant storefront, checkout, admin, waiver, and SuperAdmin journeys (desktop + mobile 390px) | Pre-merge / nightly / pre-deploy |
| **Load & Concurrency** | **k6** | Storefront catalog bursts, concurrent bookings on last spot, webhook spikes | Pre-launch & major releases |
| **Security & Regression** | Automated security test suite + `npm audit` | All 9 legacy audit findings explicitly guarded as permanent automated regression tests | Every PR |

---

## 2. Critical Integration Test Suites (Must Pass 100%)

### A. Multi-Tenant Isolation Suite (`tests/integration/tenant-isolation.test.ts`)
- Seed two tenants (`tenantA`, `tenantB`) with separate admins, tours, bookings, payment secrets, waivers, and webhook logs.
- Assert `adminA` receives `403` or `404` when attempting to `GET`, `PATCH`, or `DELETE` any `tenantB` resource by direct ID across every table.
- Assert `GET /api/v1/settings/payments/public` NEVER exposes `secretKey`, `serverKey`, `webhookSecret`, or `smtpSettings.pass`.
- Assert `Chatbot` / MCP `tours.search` for `tenantA` NEVER leaks `tenantB` tours.

### B. Transactional Inventory & Pricing Integrity (`tests/integration/bookings.test.ts`)
- **Concurrency Race Test:** Fire 10 simultaneous `POST /api/v1/bookings` requests for a slot with `max_capacity = 2` (1 adult each) via `Promise.all`. Assert **exactly 2 succeed (`201`)** and **8 fail (`409 INSUFFICIENT_CAPACITY`)**, with final `booked_count === 2`.
- **Price Tampering Test:** Submit manipulated `totalAmount: 1` in request body → assert server ignores client total and stores authoritative package/tier/addon/coupon total.
- **Cut-Off Enforcement:** Booking inside `cut_off_hours` returns `422`.

### C. Auth, RBAC & Legacy Audit Regression Suite (`tests/security/audit-regressions.test.ts`)
Directly codifies tests for every confirmed finding from the v1 security audit:
1. Unauthenticated `POST /api/v1/workspaces/provision` with existing `adminEmail` → MUST return `409 Conflict` (no password overwrite, no token minted).
2. Unauthenticated `POST /api/tenant/pay-invoice` or mock checkout activation in `NODE_ENV=production` → MUST return `401`/`403`/`404`.
3. Payment webhook (`/api/payment/webhook/{stripe,midtrans,xendit,paypal,razorpay}`) with missing or invalid signature → MUST return `401` and leave booking `payment_status = 'pending'`.
4. Unauthenticated `POST /api/v1/comms/send-email` or `POST /api/v1/uploads` → MUST return `401`.
5. `POST /api/tinyfish/extract-tour` with `http://169.254.169.254/latest/meta-data` or `http://127.0.0.1:3306` → MUST return `400 SSRF_BLOCKED`.
6. Refresh token replay after rotation → MUST immediately revoke entire `family_id`.
7. Staff user without `finance` or `settings` flag → MUST receive `403` on `/api/v1/payouts` and `/api/v1/settings/payments`.

---

## 3. Playwright E2E Scenarios (`tests/e2e/`)

1. **`master-saas.spec.ts`:** Landing page renders → Sign up new tenant workspace → Verify redirect to `{slug}` Admin onboarding.
2. **`storefront-tour-checkout.spec.ts`:** Browse `/tours` → Open `classic` & `package_modal` tour detail → Apply coupon → Complete Bank Transfer & Stripe Test checkout → Verify `/booking-success/:id` QR voucher & `/track-booking` lookup.
3. **`car-rental-flow.spec.ts`:** Open `/rentals` → Toggle `with_driver` vs `self_drive` + delivery zone → Complete booking → Dispatch driver in `CarRentalBookingManager`.
4. **`waiver-and-checkin.spec.ts`:** Open `/waiver/:bookingId` → Draw signature on canvas → Submit → Verify Admin `RFIDCheckInDesk` shows waiver signed & completes check-in.
5. **`admin-catalog-and-builder.spec.ts`:** Create tour, export JSON, import JSON, switch storefront theme preset, verify zero console/page errors on desktop (`1440x900`) and mobile (`390x844`).

---

## 4. Performance Benchmarks (k6 Targets on 2 vCPU / 4 GB VPS)

| Endpoint | Target p95 Latency | Load Profile |
|---|---|---|
| `GET /` (SSR SEO + Cached Tenant) | `< 80 ms` | 100 concurrent VUs |
| `GET /api/v1/tours` (Indexed MySQL) | `< 60 ms` | 100 concurrent VUs |
| `POST /api/v1/bookings` (ACID Tx) | `< 200 ms` | 30 concurrent checkouts/s |
| `POST /api/payment/webhook/:provider` | `< 120 ms` | 50 webhooks/s |
| MySQL Slow Query Threshold | `0 queries > 250 ms` | Verified via `slow_query_log` & `EXPLAIN` |

---

## 5. CI Pipeline Gate

```bash
npm run lint           # TypeScript strict check
npm run test:unit      # Vitest unit suite
npm run test:int       # Vitest API + MySQL + Security regression suite
npm run build          # Vite SPA + esbuild Server bundle
npm run test:e2e       # Playwright smoke suite against production build
```
All 5 gates must pass before building/deploying the VPS Docker image.
