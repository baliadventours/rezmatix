# SETUP.md — Prerequisites, Local Setup, VPS Deployment & Troubleshooting

## 1. Prerequisites

### Local Development
- **Node.js:** `v22.x LTS` (verify with `node -v`)
- **Docker & Docker Compose:** `v24+` (for local MySQL 8.0 + Redis 7)
- **Git** & `npm` (`v10+`)

### Production VPS (Recommended Baseline)
- **Server:** Ubuntu 24.04 LTS — minimum `2 vCPU / 4 GB RAM / 80 GB NVMe SSD` (scale to `4 vCPU / 8 GB RAM` at 100+ active tenants)
- **Firewall (`ufw`):** Allow ONLY `22/tcp` (SSH key-only), `80/tcp` (HTTP→HTTPS redirect / ACME), `443/tcp` & `443/udp` (HTTPS + HTTP/3 via Caddy). Keep `3306` (MySQL), `6379` (Redis), and `3000` (Node) bound strictly to `127.0.0.1` / internal Docker network.
- **DNS Records:**
  - `A` record: `tripbone.com` → `<VPS_IP>`
  - `A` record: `*.tripbone.com` → `<VPS_IP>` (wildcard subdomains)
  - Tenant custom domains: `CNAME` → `cname.tripbone.com` (or `A` → `<VPS_IP>`)

---

## 2. Environment Variables (`.env`)

Copy `.env.example` to `.env` and fill in required values:

```bash
# --- Core Server ---
NODE_ENV=development
PORT=3000
PRIMARY_DOMAIN=tripbone.com
APP_URL=http://localhost:3000

# --- MySQL 8.0 ---
DATABASE_URL=mysql://tripbone:change_me_strong_pw@127.0.0.1:3306/tripbone_dev
MYSQL_ROOT_PASSWORD=change_me_root_pw
MYSQL_DATABASE=tripbone_dev
MYSQL_USER=tripbone
MYSQL_PASSWORD=change_me_strong_pw

# --- Redis 7 ---
REDIS_URL=redis://127.0.0.1:6379

# --- Auth & Encryption (Generate via: openssl rand -hex 32) ---
JWT_ACCESS_SECRET=replace_with_64_char_hex
COOKIE_SECURE=false                     # true in production HTTPS
ENCRYPTION_MASTER_KEY=replace_with_64_char_hex  # 32-byte key for AES-256-GCM

# --- Initial SuperAdmin Seed ---
SEED_SUPERADMIN_EMAIL=admin@tripbone.com
SEED_SUPERADMIN_PASSWORD=ChangeMe!2026Strong

# --- AI & External APIs ---
GEMINI_API_KEY=
TINYFISH_API_KEY=
CURRENCY_API_KEY=

# --- Default Email Provider ---
DEFAULT_EMAIL_PROVIDER=resend
RESEND_API_KEY=
MAILJET_API_KEY=
MAILJET_API_SECRET=
SENDER_EMAIL=noreply@tripbone.com
SENDER_NAME=Tripbone

# --- Object Storage (Optional: Cloudflare R2 / S3; falls back to /uploads) ---
STORAGE_DRIVER=local                    # 'local' | 's3'
UPLOAD_DIR=./uploads
S3_ENDPOINT=
S3_BUCKET=
S3_ACCESS_KEY=
S3_SECRET_KEY=
S3_PUBLIC_BASE_URL=

# --- SaaS Billing & Licensing ---
CREEM_API_KEY=
CREEM_WEBHOOK_SECRET=
CREEM_MODE=test
TRIPAY_API_KEY=
TRIPAY_PRIVATE_KEY=
TRIPAY_MERCHANT_CODE=
APPSUMO_CLIENT_ID=
APPSUMO_CLIENT_SECRET=
APPSUMO_API_KEY=
APPSUMO_WEBHOOK_SECRET=
```

---

## 3. Local Development Installation

```bash
# 1. Clone repository and install npm packages
npm install

# 2. Start MySQL 8.0 and Redis 7 containers
docker compose up -d mysql redis

# 3. Verify MySQL is accepting connections
docker compose exec mysql mysqladmin ping -h localhost -u root -p"$MYSQL_ROOT_PASSWORD"

# 4. Run Drizzle database migrations and seed initial plans + SuperAdmin
npm run db:migrate
npm run db:seed

# 5. Start full-stack dev server (Express API + Vite HMR/SPA on http://localhost:3000)
npm run dev

# 6. (Separate terminal) Start BullMQ background worker for emails/WhatsApp/automations
npm run worker:dev
```

### Testing Multi-Tenant Subdomains Locally
- Master SaaS: `http://localhost:3000`
- Tenant preview via query param or local hosts file: `http://localhost:3000/?tenant=demo` or add `127.0.0.1 demo.lvh.me` (`http://demo.lvh.me:3000`).

---

## 4. Production VPS Deployment (Docker Compose + Caddy)

### Sample `caddy/Caddyfile` (Automatic Wildcard & Custom Domain SSL)
```caddyfile
{
  email ops@tripbone.com
  on_demand_tls {
    ask http://app:3000/api/internal/domains/tls-ask
    interval 2m
    burst 10
  }
}

# Catch-all HTTPS server for primary domain, subdomains, and verified custom domains
https:// {
  tls {
    on_demand
  }

  encode zstd gzip

  # Serve local uploaded media directly from disk if STORAGE_DRIVER=local
  handle_path /uploads/* {
    root * /srv/uploads
    file_server
  }

  reverse_proxy app:3000 {
    header_up Host {host}
    header_up X-Forwarded-Host {host}
    header_up X-Real-IP {remote_host}
  }
}
```

### Production Launch Commands on VPS
```bash
# 1. Pull latest code & build production Docker images
git pull origin main
docker compose -f docker-compose.yml -f docker-compose.prod.yml build

# 2. Run zero-downtime DB migrations before restarting app
docker compose run --rm app npm run db:migrate

# 3. Start/reload Caddy, App, Worker, MySQL, Redis
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# 4. Verify health check
curl -fsS https://tripbone.com/api/health
```

### Automated Daily MySQL Backups (Cron on VPS)
```bash
# /etc/cron.d/tripbone-mysql-backup (runs daily at 03:00 UTC)
0 3 * * * root docker compose -f /opt/tripbone/docker-compose.yml exec -T mysql \
  mysqldump --single-transaction --routines --triggers -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" \
  | gzip > /var/backups/tripbone/db-$(date +\%F).sql.gz \
  && find /var/backups/tripbone -name "*.sql.gz" -mtime +14 -delete
```
*(Sync `/var/backups/tripbone` to Cloudflare R2 / Backblaze B2 via `rclone` for off-server disaster recovery.)*

---

## 5. Common Setup Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:3306` | MySQL container not healthy yet | Wait 10s after `docker compose up -d mysql`; check `docker compose logs mysql` |
| `ER_ACCESS_DENIED_ERROR` | Mismatched `MYSQL_PASSWORD` in `.env` vs initialized Docker volume | Reset volume (`docker compose down -v`) in dev or update user grant in MySQL |
| `Cookie not set on login` | `COOKIE_SECURE=true` while testing over plain `http://localhost` | Set `COOKIE_SECURE=false` in local `.env` |
| `Caddy TLS handshake error on custom domain` | Domain not verified in `tenants.custom_domain_verified` or DNS not pointed to VPS | Verify `dig +short custom.com` matches VPS IP and `/api/internal/domains/tls-ask?domain=custom.com` returns `200` |
| `ERR_MODULE_NOT_FOUND` on server build | Missing `.js` extension in ESM relative server imports | Ensure relative imports inside `src/server/**` end with `.js` or bundle via `esbuild` |
