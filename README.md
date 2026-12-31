# Tripbone SaaS OS — MySQL + Self-Hosted VPS Edition

**Tripbone SaaS** is a multi-tenant, white-label Operating System for tour operators, Destination Management Companies (DMCs), activity providers, and private car-rental / chauffeur fleets.

It combines a visual multi-theme booking storefront, unified tour & vehicle checkout, Bring-Your-Own-Payment-Gateway (BYOPG) engine (9 gateways), digital liability waivers, PDF tax invoicing, WhatsApp & Email CRM, QR/RFID check-in, OCTO v1/v2 OTA distribution, and Google Gemini AI workflows—engineered to run cleanly on **MySQL 8.0 + Redis + Node.js + Caddy on your own VPS** with zero cloud vendor lock-in.

---

## Architecture at a Glance

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, TanStack Query, React Router v7
- **Backend:** Node.js 22 LTS, Express 4, Drizzle ORM (`mysql2`), Zod, Socket.IO, BullMQ
- **Data & Cache:** MySQL 8.0 (InnoDB, `tenant_id` isolated) + Redis 7 (rate limits, sessions, queues, pub/sub)
- **Reverse Proxy & Custom Domain SSL:** Caddy 2 with On-Demand TLS (automatic Let's Encrypt SSL for unlimited tenant custom domains)
- **AI Engine:** Google Gemini (`@google/genai`) + Model Context Protocol (MCP)

---

## Documentation Index

| Document | Contents |
|---|---|
| [`PRD.md`](./PRD.md) | Product vision, dual-mode architecture, user roles, journeys, pages, plugin catalog, MVP scope |
| [`DESIGN.md`](./DESIGN.md) | Enterprise UI/UX system, color tokens, 8 themes, typography, components, accessibility |
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Tech stack, topology diagram, modular folder structure, security boundaries |
| [`DATABASE.md`](./DATABASE.md) | MySQL 8.0 relational schema (all tables & indexes), encryption, Drizzle migrations, seeds |
| [`API.md`](./API.md) | Complete REST, Auth, Payment Webhook, AI, WhatsApp, OCTO, and Domain API spec |
| [`AUTHENTICATION.md`](./AUTHENTICATION.md) | Self-hosted Argon2id + JWT/Refresh Cookie auth, RBAC matrix, impersonation, security |
| [`AGENTS.md`](./AGENTS.md) | In-product Gemini AI agents, tool access, guardrails, handoffs + engineering guardrails |
| [`MCP.md`](./MCP.md) | Model Context Protocol servers (dev & runtime), tool schemas, security rules |
| [`INTEGRATIONS.md`](./INTEGRATIONS.md) | 9 BYOPG gateways, Creem/TriPay/AppSumo, Email, WhatsApp, OCTO, R2/S3, Caddy TLS |
| [`PLAN.md`](./PLAN.md) | Phased 8-week rebuild timeline, task dependencies, critical path, migration cutover |
| [`SETUP.md`](./SETUP.md) | Prerequisites, Docker/local install, `.env` reference, migrations, VPS deploy, troubleshooting |
| [`FEATURES.md`](./FEATURES.md) | Per-feature full-stack implementation blueprint (Frontend + API + MySQL + Tests) |
| [`TESTING.md`](./TESTING.md) | Unit, API integration, Playwright E2E, load/concurrency, and security testing strategy |
| [`DEBUGGING.md`](./DEBUGGING.md) | Diagnostic playbooks for Frontend, Express API, MySQL, Redis, Webhooks, and Caddy SSL |

---

## Quick Start (Local Development)

```bash
# 1. Start MySQL 8.0 and Redis 7 locally via Docker
docker compose up -d mysql redis

# 2. Configure environment variables
cp .env.example .env
# Edit .env with MYSQL_URL, REDIS_URL, JWT_SECRET, ENCRYPTION_MASTER_KEY, GEMINI_API_KEY

# 3. Install dependencies, run migrations & seed initial plans/superadmin
npm install
npm run db:migrate
npm run db:seed

# 4. Run full-stack dev server (Express API + Vite frontend on port 3000)
npm run dev
```

See [`SETUP.md`](./SETUP.md) for full VPS production deployment instructions with Caddy On-Demand TLS.

---

## Core Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NODE_ENV` / `PORT` | Yes | `development` or `production`; server port (`3000`) |
| `PRIMARY_DOMAIN` | Yes | Master SaaS root domain (e.g., `tripbone.com`) |
| `DATABASE_URL` | Yes | MySQL 8 connection string (`mysql://user:pass@host:3306/tripbone`) |
| `REDIS_URL` | Yes | Redis connection string (`redis://host:6379`) |
| `JWT_ACCESS_SECRET` | Yes | 64-byte random hex secret for signing 15m Access JWTs |
| `ENCRYPTION_MASTER_KEY` | Yes | 32-byte hex key for AES-256-GCM encryption of tenant gateway/SMTP secrets |
| `GEMINI_API_KEY` | Optional | Platform Gemini API key (tenants may also supply BYOK) |
| `S3_ENDPOINT` / `S3_BUCKET` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` | Optional | Cloudflare R2 or S3 storage (falls back to persistent `/uploads` volume) |
| `RESEND_API_KEY` / `SENDER_EMAIL` | Recommended | Default platform transactional email provider |
| `CREEM_API_KEY` / `APPSUMO_*` | Optional | Master SaaS subscription & LTD billing |

---

## Rebuild Roadmap

- **Milestone 1 — Foundation & Auth:** Docker/MySQL/Redis stack, Drizzle schema & migrations, self-hosted Auth + RBAC, Caddy On-Demand TLS.
- **Milestone 2 — Core Commerce Engine:** Tenants, Tours, Inventory transactions, Car Fleet, Bookings, Universal BYOPG Checkout + verified Webhooks.
- **Milestone 3 — Operations & CRM:** Waivers, PDF Invoices, Payouts, Guides, Email/WhatsApp BullMQ workers, Socket.IO real-time inbox & RFID Check-In.
- **Milestone 4 — AI, OTAs & Migration:** Gemini AI suite + MCP tools, OCTO v1/v2 OTA API, TinyFish importer, Firestore→MySQL ETL cutover, and E2E sign-off.
