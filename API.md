# API.md — Tripbone SaaS REST, Webhook, OCTO & Realtime API Specification

## 1. Conventions, Auth & Error Envelope

- **Base Path:** `/api/v1/*` for all new MySQL-backed CRUD endpoints; legacy integration routes (`/api/octo/*`, `/api/gemini/*`, `/api/webhooks/*`, `/api/whatsapp/*`) preserved for backward compatibility.
- **Tenant Context:** Resolved automatically by `Host` / `X-Forwarded-Host` (or `X-Tenant-Slug` header in local dev/testing). Authenticated admin/staff calls must match `req.user.tenantId === req.tenant.id` unless `role === 'superadmin'`.
- **Authentication:**
  - `Authorization: Bearer <jwt_access_token>` (15m TTL) + `HttpOnly` refresh cookie (`tb_refresh`, 30d TTL).
  - OCTO OTA API uses `Authorization: Bearer <octo_tenant_api_key>`.
- **Validation:** Every `POST`/`PUT`/`PATCH` body and query string is validated with **Zod**.
- **Standard Response Envelope:**
  ```json
  // Success
  { "ok": true, "data": { ... }, "meta": { "page": 1, "limit": 20, "total": 142 } }

  // Error
  { "ok": false, "error": { "code": "INSUFFICIENT_CAPACITY", "message": "Only 2 spots remaining for 08:00 slot.", "details": {} } }
  ```
- **Standard HTTP Error Codes:**
  - `400 VALIDATION_ERROR` — Zod schema validation failed
  - `401 UNAUTHORIZED` — Missing/expired JWT or invalid webhook signature
  - `403 FORBIDDEN` — Role, `StaffPermissions`, or cross-tenant violation
  - `404 NOT_FOUND` — Resource does not exist in active tenant
  - `409 CONFLICT` — Duplicate email/slug or optimistic inventory conflict
  - `422 UNPROCESSABLE_ENTITY` — Cut-off time passed, coupon expired, or extraction failed
  - `429 RATE_LIMITED` — Redis sliding-window limit exceeded (`Retry-After` header included)
  - `500 INTERNAL_ERROR` — Unhandled server failure (logged with `requestId`)

---

## 2. Authentication & Session Endpoints (`/api/v1/auth`)

| Method & Route | Auth | Purpose & Key Payload |
|---|---|---|
| `POST /api/v1/auth/register` | Public | Register customer or tenant signup `{ email, password, displayName }` |
| `POST /api/v1/auth/login` | Public | Email + password login → returns `{ accessToken, user }` + sets `tb_refresh` cookie |
| `POST /api/v1/auth/refresh` | Cookie | Rotates `tb_refresh` cookie and returns new access token |
| `POST /api/v1/auth/logout` | Auth | Revokes refresh token family and clears cookie |
| `GET /api/v1/auth/me` | Auth | Returns current `UserProfile`, `permissions`, `wishlist`, and active tenant |
| `POST /api/v1/auth/verify-email` | Public | Verifies token `{ token }` sent via email |
| `POST /api/v1/auth/forgot-password` | Public | Sends time-limited OTP / reset token `{ email }` (always returns `200` to prevent enumeration) |
| `POST /api/v1/auth/reset-password` | Public | Resets password `{ email, otpOrToken, newPassword }` and revokes existing sessions |
| `POST /api/v1/auth/impersonate` | SuperAdmin | Mints scoped impersonation token for `{ tenantId }` (audit logged) |

---

## 3. Tenant, Settings & Custom Domain Endpoints

| Method & Route | Auth | Purpose |
|---|---|---|
| `GET /api/v1/tenant/resolve` | Public | Resolves active tenant branding, status (`trial`/`active`/`inactive`/`suspended`), `siteSettings`, and `globalSEO` for current host |
| `POST /api/v1/workspaces/provision` | Public/Auth | Provisions new tenant + admin account (returns `409` if email already exists without valid session) |
| `GET /api/v1/settings/site` / `PATCH /api/v1/settings/site` | Public / Admin | Read/update `SiteSettings`, theme presets, plugins, and `WebsiteBuilder` config |
| `GET /api/v1/settings/payments/public` | Public | Sanitized enabled gateways, publishable keys, bank/cash instructions |
| `GET /api/v1/settings/payments` / `PUT /api/v1/settings/payments` | Admin | Read masked credentials / save encrypted BYOPG secrets |
| `GET /api/v1/settings/communications` / `PUT /api/v1/settings/communications` | Admin | Read/update Email, WhatsApp, and BYOK Gemini configs (encrypted at rest) |
| `POST /api/v1/domains` | Admin | Save tenant custom domain `{ domain }`, trigger DNS CNAME/A verification |
| `GET /api/v1/domains/verify` | Admin | Performs live `dns.resolveCname` / `dns.resolve4` check against VPS IP |
| `DELETE /api/v1/domains` | Admin | Detaches custom domain and invalidates Redis host cache |
| `GET /api/internal/domains/tls-ask?domain=` | Internal (Localhost/Caddy) | Returns `200` only if `domain` matches a verified `tenants.custom_domain` or `*.tripbone.com` so Caddy On-Demand TLS issues SSL |

---

## 4. Storefront & Admin CRUD Endpoints (`/api/v1/*`)

### Tours & Catalog
- `GET /api/v1/tours` — Filter by `status`, `categoryId`, `locationId`, `search`, `popular`, `page`, `limit`
- `GET /api/v1/tours/:slugOrId` — Full tour detail + packages, tiers, add-ons, transports, approved reviews
- `POST /api/v1/tours` (`admin` / `staff:canEditTours` / `supplier`) — Create tour (validates unique `slug` per tenant)
- `PATCH /api/v1/tours/:id` / `DELETE /api/v1/tours/:id` — Update/delete tour
- `POST /api/v1/tours/import-json` & `GET /api/v1/tours/export-json` — Cross-tenant portable JSON import/export
- `GET /api/v1/tours/:id/availability?from=&to=` — Returns daily/slot remaining capacity + stop-sell + cut-off status
- `PUT /api/v1/inventory/bulk` (`admin`/`staff`) — Bulk capacity & stop-sell updates
- Taxonomy CRUD: `/api/v1/{categories,tour-types,locations,tour-labels,addons,transports,urgency-points}`

### Car Rental & Chauffeur Fleet
- `GET /api/v1/rentals/vehicles` / `POST` / `PATCH /:id` / `DELETE /:id` — Fleet CRUD (`rental_vehicles`)
- `POST /api/v1/rentals/quote` — Server-side price calculator for `self_drive` vs `with_driver`, delivery zone surcharge, add-ons, and security deposit
- `PATCH /api/v1/bookings/:id/rental-dispatch` — Driver assignment, vehicle plate, handover odometer/fuel, deposit status

### Bookings, Dispatch & Check-In
- `POST /api/v1/bookings` — Atomic MySQL transaction: validates cut-off & capacity (`SELECT ... FOR UPDATE`), recalculates authoritative price (including coupon & agent discount), creates `bookings` row, increments `tour_inventory.booked_count`, enqueues email/WA jobs
- `GET /api/v1/bookings` (`admin`/`staff`/`supplier`/`agent`/`customer` scoped) — Filter by date range, status, `bookingType`, `bookingSource`, `assignedGuideId`, search
- `GET /api/v1/bookings/:id` — Booking details + `booking_logs` + linked `signed_waivers`
- `PATCH /api/v1/bookings/:id` — Status change, date edit, guide assignment (`POST /:id/assign-guide` dispatches WhatsApp)
- `POST /api/v1/bookings/track` — Guest lookup by `{ bookingReference, email }` (rate-limited)
- `POST /api/v1/bookings/checkin` (`admin`/`staff`) — QR code or RFID/NFC tag lookup & check-in transition

### Waivers, Invoices, Proposals, Payouts & Reviews
- **Waivers:** `GET/POST/PATCH/DELETE /api/v1/waivers/templates`, `GET /api/v1/waivers/public/:bookingId`, `POST /api/v1/waivers/sign` (public customer signature capture), `GET /api/v1/waivers/signed` (`admin`)
- **Invoices:** `GET/POST/PATCH /api/v1/invoices`, `POST /api/v1/invoices/:id/send` (email/WhatsApp PDF link), `POST /api/v1/invoices/:id/mark-paid` (`admin`)
- **Inquiries & Proposals:** `POST /api/v1/inquiries` (public lead capture), `GET/POST/PATCH /api/v1/proposals`, `GET /api/v1/proposals/public/:id`
- **Payouts & Finance:** `GET /api/v1/reports/bookings`, `GET/POST/PATCH /api/v1/payouts`
- **Coupons & Reviews:** `POST /api/v1/coupons/validate`, `GET/POST/PATCH/DELETE /api/v1/coupons`, `GET /api/v1/reviews`, `POST /api/v1/reviews` (authenticated customer → `pending`), `PATCH /api/v1/reviews/:id/moderate`
- **CMS, Tickets & Users:** `/api/v1/{pages,posts,popups,tickets,guides,users,analytics/pageview,analytics/summary}`

---

## 5. Payments & Verified Webhooks

| Method & Route | Auth / Verification | Purpose |
|---|---|---|
| `POST /api/v1/payments/checkout` | Public (Booking Ref) | Creates gateway checkout session/intent via `PaymentGatewayRegistry` (Stripe, Midtrans, Xendit, Razorpay, Adyen, PayPal, Wise, Bank Transfer, Cash) |
| `POST /api/v1/payments/paypal/create-order` & `capture-order` | Public (Booking Ref) | PayPal v2/v6 order lifecycle |
| `POST /api/v1/payments/wise/verify` | Auth/Admin | Verifies Wise transfer status |
| `POST /api/payment/webhook/:provider/:tenantId` | **Mandatory Provider Signature** | Raw-body HMAC/SHA-512 verified settlement; idempotently marks booking `paid` + `confirmed` and triggers voucher dispatch |
| `GET /api/v1/webhooks/logs` / `POST /api/v1/webhooks/:id/retry` | Admin (Tenant-Scoped) | Inspect and replay failed webhooks |

---

## 6. AI (Gemini), TinyFish, Comms, OCTO OTA & SaaS Billing

### Gemini AI Endpoints (`/api/gemini/*`)
- `POST /api/gemini/chatbot` & `/api/gemini/ask-concierge` — Storefront 24/7 AI Concierge with server-side catalog tool execution
- `POST /api/gemini/generate-itinerary` — Catalog-grounded multi-day AI Trip Planner
- `POST /api/gemini/generate-tour` (`admin`/`staff`) — AI Tour Magic structured JSON generator
- `POST /api/gemini/extract-booking` (`admin`/`staff`) — AI Email Booking Extractor (parses OTA/partner emails)
- `POST /api/gemini/generate-blog` / `generate-proposal` / `generate-docs` / `fetch-external-reviews` / `test-connection` (`admin`)
- `POST /api/tinyfish/extract-tour` & `competitor-price` (`admin`, SSRF-guarded)

### Communication & WhatsApp CRM
- `POST /api/v1/comms/send-email` (`admin`/`staff`) — Enqueues BullMQ email job with optional PDF voucher/manifest
- `POST /api/v1/whatsapp/send` / `GET /api/v1/whatsapp/chats` / `GET /api/v1/whatsapp/messages` / `POST /api/v1/whatsapp/sync` / `GET /api/v1/whatsapp/qr` (`admin`/`staff`)
- `GET/POST /api/whatsapp/webhook` — Meta WABA verify handshake + `X-Hub-Signature-256` verified inbound messages (emits Socket.IO event to `tenant:{id}`)

### OCTO v1/v2 OTA Distribution (`/api/octo/*`) & iCal
- `GET /api/octo/:tenantId/supplier`, `/products`, `/products/:productId`
- `POST /api/octo/:tenantId/availability/calendar`, `/availability`, `/bookings`, `/bookings/:uuid/confirm`, `/bookings/:uuid/cancel`
- `GET /api/ical/:tenantId/:tourId.ics` — Live iCal calendar export

### Master SaaS Billing, AppSumo, Backup & Media
- `POST /api/billing/checkout` (Creem), `POST /api/billing/tripay-checkout`, `POST /api/billing/webhook` (HMAC verified)
- `GET /api/appsumo/verify-code`, `POST /api/appsumo/redeem`, `POST /api/appsumo/webhook` (HMAC verified)
- `POST /api/v1/uploads` (`auth`, MIME + magic-byte validated) & `GET /api/uploads/:id` (or R2 CDN redirect)
- `GET /api/v1/admin/backup` & `POST /api/v1/admin/restore` (`admin`, tenant-scoped)
- `GET /robots.txt`, `GET /sitemap.xml`, `GET /api/health` (checks MySQL + Redis liveness)
