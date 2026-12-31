# ARCHITECTURE.md — Tripbone SaaS (MySQL + Self-Hosted VPS)

## 1. Architectural Shift Overview

| Layer | Legacy v1 Architecture | Target v2 Rebuild (MySQL + VPS) |
|---|---|---|
| **Database** | Firebase Firestore (client-direct + `firebase-admin` + REST proxy fallback) | **MySQL 8.0** (InnoDB, `utf8mb4_unicode_ci`) accessed exclusively via Express API using **Drizzle ORM** + `mysql2` connection pool |
| **Authentication** | Firebase Auth + ID tokens | Self-hosted **Auth Service** (Argon2id passwords, short-lived JWT access tokens + HttpOnly `SameSite=Lax` rotating refresh cookies stored in MySQL/Redis) |
| **Authorization** | `firestore.rules` (807 lines) + mixed server checks | Centralized **Express RBAC & Tenant-Scope Middleware** (`requireAuth`, `requireTenant`, `requireRole`, `requireStaffPermission`) |
| **Real-Time** | 142 client `onSnapshot()` Firestore listeners | **TanStack Query** (HTTP fetch + cache invalidation) + **Socket.IO / SSE** (Redis-backed) only for WhatsApp CRM, RFID Check-In, and Live Inventory |
| **Hosting & SSL** | Vercel Serverless (`api/ssr.ts`, `vercel.json`, Vercel Domains API) | Self-hosted **Linux VPS** with **Caddy** (Reverse Proxy + On-Demand TLS for unlimited custom tenant domains) + **Node.js 22 (PM2 / Docker)** |
| **Caching & Queues** | In-memory `Map` rate limiters | **Redis 7** (distributed rate limiting, tenant/SEO cache, session revocation, Socket.IO pub/sub, BullMQ background jobs for emails/WhatsApp/webhooks) |
| **File Storage** | Local `/uploads` + `.json` sidecars + Firebase Storage / ImgBB | **Cloudflare R2 / S3-compatible bucket** (or persistent VPS volume served directly by Caddy) + metadata in MySQL `media_assets` table |

---

## 2. Target Technology Stack

### Frontend (SPA + Server-Injected SEO)
- **Framework:** React 19 + TypeScript 5.8 + Vite 6
- **Routing:** React Router v7
- **Styling:** Tailwind CSS v4 + `@tailwindcss/typography` + `lucide-react` + `motion`
- **Data Fetching & State:** `@tanstack/react-query` (replaces direct Firestore calls & `onSnapshot`), React Context (`TenantContext`, `AuthContext`, `SettingsContext`, `CurrencyContext`)
- **Rich Text & Documents:** TipTap v3, Recharts v3, `jspdf`, `react-qr-code`, `react-helmet-async`

### Backend (VPS API + SSR SEO Shell)
- **Runtime:** Node.js 22 LTS + Express 4 + TypeScript (`tsx` in dev, `esbuild` bundle in prod)
- **Database & ORM:** MySQL 8.0 + `mysql2` + **Drizzle ORM** (`drizzle-kit` migrations)
- **Validation:** `zod` for every API request body, query param, and webhook payload
- **Security:** `argon2`, `jsonwebtoken`, `helmet`, `cookie-parser`, AES-256-GCM encryption for tenant gateway secrets, Redis-backed rate limiting
- **Background Jobs:** `bullmq` (Redis) for transactional emails, PDF voucher generation, WhatsApp dispatch, webhook retries, and scheduled car-rental reminders
- **Real-Time:** `socket.io` + `@socket.io/redis-adapter` (authenticated rooms scoped by `tenant:{tenantId}`)
- **AI Engine:** `@google/genai` (Gemini 2.5 Flash / Pro) + Model Context Protocol (MCP) tool servers

### Infrastructure (VPS)
- **Edge / Reverse Proxy:** **Caddy 2** — automatic HTTPS for root domain, `*.tripbone.com`, and **On-Demand TLS** (`ask http://app:3000/api/internal/domains/verify`) for custom tenant domains
- **Orchestration:** Docker Compose (or bare-metal Ubuntu 24.04 + systemd/PM2)
- **Observability:** Structured JSON logging (`pino`), Prometheus/health metrics, daily encrypted `mysqldump` to off-server R2/S3

---

## 3. System Topology & Request Data Flow

```text
                        Internet (HTTPS 443)
          ┌──────────────────────────────────────────────┐
          │  tripbone.com / *.tripbone.com / custom.com  │
          └──────────────────────┬───────────────────────┘
                                 ▼
                  ┌─────────────────────────────┐
                  │   Caddy 2 (Reverse Proxy)   │
                  │  • Auto HTTPS / Let's Encrypt│
                  │  • On-Demand TLS Ask Check  │
                  │  • Static /assets & /uploads│
                  └──────────────┬──────────────┘
                                 │ HTTP/1.1 + WebSocket (X-Forwarded-Host/For)
                                 ▼
         ┌───────────────────────────────────────────────┐
         │      Node.js Express App (PM2 / Docker)       │
         │                                               │
         │  1. Host/Tenant Resolver Middleware           │
         │  2. Security Headers & Redis Rate Limiter     │
         │  3. Auth (JWT/Cookie) & RBAC Middleware       │
         │  4. Modular API Routers (/api/v1/*, /api/octo)│
         │  5. Webhook Verifiers (HMAC/SHA512 raw body)  │
         │  6. Socket.IO Gateway (/ws)                   │
         │  7. SSR SEO HTML Injector (seoEngine -> SPA)  │
         └──────────┬─────────────────────┬──────────────┘
                    │                     │
       ┌────────────▼──────────┐   ┌──────▼─────────────────┐
       │   MySQL 8.0 (InnoDB)  │   │        Redis 7         │
       │ • Relational Tables   │   │ • Rate Limit Counters  │
       │ • tenant_id Isolation │   │ • Tenant/SEO Cache     │
       │ • ACID Transactions   │   │ • BullMQ Job Queues    │
       └───────────────────────┘   │ • Socket.IO Pub/Sub    │
                                   └──────┬─────────────────┘
                                          ▼
                            ┌───────────────────────────┐
                            │   BullMQ Worker Process   │
                            │ • Email + PDF Vouchers    │
                            │ • WhatsApp Dispatch       │
                            │ • Payment/OTA Retries     │
                            │ • Rental Auto-Reminders   │
                            └───────────────────────────┘
```

### Tenant Resolution Flow (Every Request)
1. Client connects to `customoperator.com`, `bali-tours.tripbone.com`, or `tripbone.com`.
2. Caddy forwards `Host` / `X-Forwarded-Host` to Express (`app.set('trust proxy', 1)`).
3. `tenantResolverMiddleware` checks Redis cache (`host:{hostname}` TTL 5 min), falling back to MySQL query on `tenants(custom_domain)` or `tenants(slug)`.
4. Attaches `req.tenant` and `req.isMaster` to the request lifecycle.
5. For HTML page requests (`GET *`), `seoEngine` injects tenant/tour/blog OpenGraph, Twitter, JSON-LD, favicon, and `<title>` directly into `dist/index.html`.
6. For API requests (`/api/v1/*`), controllers enforce `WHERE tenant_id = req.tenant.id` automatically via a scoped repository helper.

---

## 4. Target Folder Structure (Modular Monolith)

```text
/
├── caddy/
│   └── Caddyfile                     # Reverse proxy + On-Demand TLS config
├── docker-compose.yml                # app, worker, mysql, redis, caddy
├── Dockerfile                        # Multi-stage Node 22 build
├── drizzle.config.ts                 # Drizzle Kit MySQL migration config
├── src/
│   ├── client/ (or existing src/)    # React 19 SPA
│   │   ├── api/                      # Typed API client & TanStack Query hooks
│   │   │   ├── client.ts             # Fetch wrapper with auto token refresh
│   │   │   ├── tours.api.ts
│   │   │   ├── bookings.api.ts
│   │   │   ├── rentals.api.ts
│   │   │   └── ...
│   │   ├── components/               # Storefront, Admin, SaaS UI components
│   │   ├── config/                   # pluginsRegistry.ts, themesRegistry.ts
│   │   ├── hooks/                    # useTenantSEO, useRealtimeSocket, etc.
│   │   ├── lib/                      # AuthContext, TenantContext, CurrencyContext
│   │   ├── pages/                    # Master SaaS + Storefront + Admin + Customer
│   │   └── types/                    # Shared TypeScript domain contracts
│   └── server/                       # Modular Express Backend (replaces 6,547-line server.ts)
│       ├── index.ts                  # HTTP server boot + graceful shutdown
│       ├── app.ts                    # Express app assembly & middleware stack
│       ├── worker.ts                 # BullMQ background worker entrypoint
│       ├── config/
│       │   ├── env.ts                # Zod-validated environment config
│       │   ├── db.ts                 # mysql2 pool + Drizzle instance
│       │   └── redis.ts              # ioredis client
│       ├── db/
│       │   ├── schema/               # Split Drizzle MySQL schema modules
│       │   │   ├── tenants.ts
│       │   │   ├── users.ts
│       │   │   ├── tours.ts
│       │   │   ├── bookings.ts
│       │   │   ├── rentals.ts
│       │   │   ├── finance.ts        # invoices, payouts, payment_settings
│       │   │   ├── waivers.ts
│       │   │   ├── cms.ts            # pages, posts, popups, reviews, docs
│       │   │   ├── comms.ts          # whatsapp, email_logs, tickets
│       │   │   └── channels.ts       # octo, webhooks, appsumo
│       │   ├── migrations/           # Versioned SQL migrations
│       │   └── seed.ts               # Idempotent initial SuperAdmin & plans seed
│       ├── middleware/
│       │   ├── tenantResolver.ts     # Host/subdomain/custom-domain resolution
│       │   ├── auth.ts               # JWT + refresh cookie verification
│       │   ├── rbac.ts               # Role & StaffPermissions enforcement
│       │   ├── rateLimit.ts          # Redis sliding-window rate limits
│       │   ├── validate.ts           # Zod schema validator
│       │   └── errorHandler.ts       # Unified JSON error envelope
│       ├── routes/                   # Domain-scoped Express routers
│       │   ├── auth.routes.ts
│       │   ├── tenants.routes.ts
│       │   ├── tours.routes.ts
│       │   ├── bookings.routes.ts
│       │   ├── rentals.routes.ts
│       │   ├── payments.routes.ts
│       │   ├── webhooks.routes.ts    # Raw-body verified payment/OTA/WA webhooks
│       │   ├── waivers.routes.ts
│       │   ├── invoices.routes.ts
│       │   ├── proposals.routes.ts
│       │   ├── cms.routes.ts
│       │   ├── comms.routes.ts       # Email + WhatsApp CRM
│       │   ├── gemini.routes.ts      # AI endpoints
│       │   ├── octo.routes.ts        # OCTO v1/v2 OTA API
│       │   ├── appsumo.routes.ts
│       │   ├── billing.routes.ts     # SaaS subscriptions (Creem / TriPay)
│       │   ├── domains.routes.ts     # Custom domain DNS + Caddy TLS verify
│       │   ├── uploads.routes.ts
│       │   └── superadmin.routes.ts
│       ├── services/                 # Business logic, encryption, PDF, AI, gateways
│       ├── jobs/                     # BullMQ queues & processors
│       ├── realtime/                 # Socket.IO server & room auth
│       └── seo/                      # seoEngine.ts, sitemap, robots.txt
└── scripts/
    └── migrate-firestore-to-mysql.ts # One-time ETL migration script
```

---

## 5. Security Boundaries & Hardening (Addressing Legacy Audit Findings)

Based on the codebase security audit, the MySQL + VPS rebuild enforces strict security boundaries by construction:

1. **Zero Client Database Access:** The browser never holds DB credentials or executes arbitrary queries. Every read/write passes through Zod validation + RBAC middleware.
2. **Server-Derived Tenant Scoping:** All tenant API routes read `tenantId` from the verified host (`req.tenant.id`) and cross-check it against `req.user.tenantId` for authenticated admin/staff writes. Cross-tenant ID guessing returns `403 Forbidden`.
3. **Mandatory Webhook Signature Verification:**
   - Capture raw request buffer (`express.raw`) on `/api/webhooks/*` and `/api/payment/webhook/*`.
   - Reject unverified Stripe (`Stripe-Signature`), Midtrans (SHA-512 `signature_key`), Xendit (`x-callback-token`), PayPal (cert/header verify), Razorpay (HMAC-SHA256), Adyen (HMAC), Creem (`creem-signature`), TriPay (HMAC-SHA256), and Meta WABA (`X-Hub-Signature-256`) webhooks with `401` before any DB state change.
4. **Encrypted Secrets at Rest:** Tenant BYOPG keys, SMTP passwords, WhatsApp API tokens, and Gemini BYOK keys are encrypted with AES-256-GCM (`ENCRYPTION_MASTER_KEY` env var) before writing to MySQL and never serialized to public API responses.
5. **Provisioning & Billing Protection:**
   - Workspace signup rejects existing emails (`409 Conflict`) unless called with a verified authenticated session—preventing password overwrite/account takeover.
   - Mock billing checkout endpoints are strictly disabled when `NODE_ENV=production`.
   - Invoice settlement and plan upgrades require verified webhook signatures or `superadmin` role.
6. **SSRF & Email Relay Prevention:**
   - URL extractors (`/api/tinyfish/*`, `/api/image-proxy`) validate DNS resolution against private/loopback CIDR ranges (`10.0.0.0/8`, `127.0.0.0/8`, `169.254.0.0/16`, `192.168.0.0/16`, `::1`).
   - Outbound email/WhatsApp endpoints require authentication and tenant ownership—never acting as an open relay.
7. **ACID Inventory & Double-Booking Prevention:** Booking creation and inventory decrements execute inside a MySQL `SELECT ... FOR UPDATE` transaction, eliminating race-condition overbookings.
