# Rezmatix SaaS — All-in-One Site Management Guidebook

> **Server Directory:** `/opt/rezmatix`  
> **Primary Domain:** `https://rezmatix.com`  
> **SuperAdmin Panel:** `https://rezmatix.com/superadmin`  
> **Stack:** Docker Compose v2 · Node.js 22 + Express (`tripbone-app`) · MySQL 8.0 (`tripbone-mysql`) · Redis 7 (`tripbone-redis`) · Caddy 2 Auto-SSL (`tripbone-caddy`)

---

## Table of Contents
1. [Architecture & Key Locations](#1-architecture--key-locations)
2. [Daily Operations & Service Control](#2-daily-operations--service-control)
3. [Database Management (MySQL 8.0)](#3-database-management-mysql-80)
4. [Backups & Full Disaster Recovery](#4-backups--full-disaster-recovery)
5. [Updating the Application & Zero-Stress Releases](#5-updating-the-application--zero-stress-releases)
6. [Domains, Subdomains & Automatic SSL (Caddy)](#6-domains-subdomains--automatic-ssl-caddy)
7. [SuperAdmin, Users & Workspace Administration](#7-superadmin-users--workspace-administration)
8. [Environment Variables & Secrets (`.env`)](#8-environment-variables--secrets-env)
9. [Uploads, Storage & Disk Space Maintenance](#9-uploads-storage--disk-space-maintenance)
10. [Monitoring, Logs & Troubleshooting](#10-monitoring-logs--troubleshooting)
11. [Security Checklist & Server Hardening](#11-security-checklist--server-hardening)
12. [Quick-Reference Cheat Sheet](#12-quick-reference-cheat-sheet)

---

## 1. Architecture & Key Locations

All services run inside isolated Docker containers on your Ubuntu 24.04 VPS. Only ports **80** and **443** (plus SSH **22**) are exposed to the internet; MySQL (`3306`), Redis (`6379`), and the Node app (`3000`) bind strictly to `127.0.0.1` inside the server.

| Component | Container Name | Internal Port | Data Volume / Path |
|---|---|---|---|
| **Web / API Server** | `tripbone-app` | `3000` (localhost) | Code at `/opt/rezmatix`, uploads in `uploads_data` (`/app/uploads`) |
| **Database (MySQL 8)** | `tripbone-mysql` | `3306` (localhost) | Docker volume `mysql_data` (`/var/lib/mysql`) |
| **Cache & Rate Limits** | `tripbone-redis` | `6379` (localhost) | Docker volume `redis_data` (`/data`) |
| **Reverse Proxy & SSL** | `tripbone-caddy` | `80`, `443` (public) | Config `/opt/rezmatix/caddy/Caddyfile`, certs in `caddy_data` |

### Important Files on the VPS
- `/opt/rezmatix/.env` — All production secrets, domain config, and API keys (`chmod 600`).
- `/opt/rezmatix/docker-compose.yml` — Container orchestration.
- `/opt/rezmatix/caddy/Caddyfile` — Reverse proxy & On-Demand TLS rules.
- `/usr/local/bin/tripbone-backup.sh` — Daily automated MySQL backup script (runs at `03:00 UTC`).
- `/var/backups/tripbone/` — Rolling 14-day compressed `.sql.gz` backups.

---

## 2. Daily Operations & Service Control

Always run Docker Compose commands from `/opt/rezmatix`:

```bash
cd /opt/rezmatix
```

### Check Status of All Services
```bash
docker compose ps
```
All 4 containers (`tripbone-mysql`, `tripbone-redis`, `tripbone-app`, `tripbone-caddy`) should show `Up` / `healthy`.

### Health Check Endpoint
```bash
curl -fsS https://rezmatix.com/api/health
```

### Restart Services
```bash
# Restart only the web app (fast, ~2 seconds)
docker compose restart app

# Restart Caddy after editing caddy/Caddyfile
docker compose restart caddy

# Restart the entire stack
docker compose restart
```

### Stop & Start Stack
```bash
# Stop all containers (data volumes are preserved)
docker compose down

# Start all containers in background
docker compose up -d
```
> **Warning:** Never run `docker compose down -v` in production — the `-v` flag permanently deletes `mysql_data`, `uploads_data`, and `caddy_data`!

---

## 3. Database Management (MySQL 8.0)

### Open an Interactive MySQL Shell
```bash
cd /opt/rezmatix
source .env
docker exec -it tripbone-mysql mysql -u root -p"${MYSQL_ROOT_PASSWORD}" "${MYSQL_DATABASE}"
```

### Useful Read-Only SQL Queries
Run inside the MySQL shell (`SHOW TABLES;` lists all tables):

```sql
-- List all workspaces (tenants)
SELECT id, company_name, slug, custom_domain, plan, status, created_at FROM tenants ORDER BY created_at DESC;

-- List all users (never stores plaintext passwords)
SELECT id, tenant_id, email, role, status, created_at FROM users ORDER BY created_at DESC;

-- List pricing plans
SELECT id, name, monthly_price, annual_price, max_tours, max_bookings_per_month, is_active FROM billing_plans;

-- Check total bookings & tours per tenant
SELECT tenant_id, COUNT(*) AS total_bookings FROM bookings GROUP BY tenant_id;
SELECT tenant_id, COUNT(*) AS total_tours FROM tours GROUP BY tenant_id;

-- Check database size (in MB)
SELECT table_schema AS db, ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS size_mb
FROM information_schema.tables
WHERE table_schema = DATABASE()
GROUP BY table_schema;
```

### Run Schema Migrations (After Updates)
Whenever a code update modifies database tables (`src/server/db/schema/*`):
```bash
cd /opt/rezmatix
docker compose exec -T app npx drizzle-kit migrate
```
Running this command is safe even when no new migrations exist (it skips already-applied migrations).

### Re-Run Initial Seed (Plans, Default Brand, SuperAdmin)
```bash
cd /opt/rezmatix
docker compose exec -T app node dist/seed.cjs
```
> The seed script is idempotent — it will **never** overwrite an existing SuperAdmin password.

### Reset / Create a SuperAdmin Password
If you ever get locked out of `/superadmin`:
1. Update `SEED_SUPERADMIN_PASSWORD` in `/opt/rezmatix/.env` to a new strong password.
2. Delete the old SuperAdmin row or update via Node inside the app container:
```bash
cd /opt/rezmatix
source .env
# Option A: Re-create SuperAdmin if email changed
docker compose exec -T app node dist/seed.cjs

# Option B: Reset existing SuperAdmin password directly
docker compose exec -T app node -e '
const crypto = require("crypto");
const mysql = require("mysql2/promise");
(async () => {
  const email = process.env.SEED_SUPERADMIN_EMAIL.toLowerCase();
  const pwd = process.env.SEED_SUPERADMIN_PASSWORD;
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pwd, salt, 64).toString("hex");
  const conn = await mysql.createConnection(process.env.DATABASE_URL);
  await conn.execute("UPDATE users SET password_hash = ? WHERE email = ? AND role = \"superadmin\"", [`scrypt:${salt}:${hash}`, email]);
  await conn.end();
  console.log("SuperAdmin password reset for", email);
})();
'
```

### Secure Remote GUI Access (TablePlus / DBeaver / MySQL Workbench)
Because MySQL only listens on `127.0.0.1:3306`, connect via **SSH Tunnel** — never open port `3306` in UFW:
- **SSH Host:** `<YOUR_VPS_IP>` (Port `22`, User `root` + your SSH key)
- **MySQL Host:** `127.0.0.1` · **Port:** `3306`
- **Database / User / Password:** from `/opt/rezmatix/.env` (`MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD`)

---

## 4. Backups & Full Disaster Recovery

A complete backup consists of **three things**:
1. **MySQL Database** (`mysql_data`)
2. **Uploaded Media Files** (`uploads_data`)
3. **Environment Configuration** (`/opt/rezmatix/.env`) — store a copy in a secure password manager!

### Automated Daily MySQL Backups (Already Installed)
- **Script:** `/usr/local/bin/tripbone-backup.sh`
- **Schedule:** Daily at `03:00 UTC` via root crontab (`crontab -l`)
- **Destination:** `/var/backups/tripbone/tripbone_YYYYMMDD_HHMMSS.sql.gz`
- **Retention:** Automatically deletes backups older than **14 days**.

Verify existing backups:
```bash
ls -lh /var/backups/tripbone/
```

### Run a Manual MySQL Backup Anytime
Always take a manual snapshot before major upgrades or risky database changes:
```bash
/usr/local/bin/tripbone-backup.sh
ls -lh /var/backups/tripbone/ | tail -n 5
```

### Backup Uploaded Files (`/app/uploads`)
```bash
mkdir -p /var/backups/tripbone/uploads
docker run --rm \
  -v rezmatix_uploads_data:/source:ro \
  -v /var/backups/tripbone/uploads:/backup \
  alpine tar czf "/backup/uploads_$(date +%Y%m%d_%H%M%S).tar.gz" -C /source .
```
*(Tip: If your Docker volume name differs, verify it with `docker volume ls | grep uploads`.)*

### Off-Site Backup Copy (Recommended)
Keeping backups only on the same VPS will not protect against disk failure. Copy `/var/backups/tripbone` to your laptop, another server, or S3/Cloudflare R2 regularly:

```bash
# From your local Mac/Linux computer:
rsync -avz root@<YOUR_VPS_IP>:/var/backups/tripbone/ ~/rezmatix-backups/
```
Or install `rclone` on the VPS to sync `/var/backups/tripbone/` nightly to Cloudflare R2 / Backblaze B2 / Google Drive.

### Restore a MySQL Backup
1. Pick the backup file from `/var/backups/tripbone/`:
   ```bash
   ls -lh /var/backups/tripbone/
   ```
2. Stop the app temporarily to prevent writes during restore:
   ```bash
   cd /opt/rezmatix
   docker compose stop app
   ```
3. Restore the SQL dump:
   ```bash
   source .env
   gunzip -c /var/backups/tripbone/tripbone_YYYYMMDD_HHMMSS.sql.gz \
     | docker exec -i tripbone-mysql mysql -u root -p"${MYSQL_ROOT_PASSWORD}" "${MYSQL_DATABASE}"
   ```
4. Start the app again:
   ```bash
   docker compose start app
   ```

### Restore Uploaded Files
```bash
docker run --rm \
  -v rezmatix_uploads_data:/target \
  -v /var/backups/tripbone/uploads:/backup:ro \
  alpine sh -c "rm -rf /target/* && tar xzf /backup/uploads_YYYYMMDD_HHMMSS.tar.gz -C /target"
```

### Full Server Migration (Moving to a New VPS)
1. Provision a new Ubuntu 24.04 VPS and run `scripts/install-ubuntu24.sh`.
2. Copy your saved `.env` into `/opt/rezmatix/.env` (preserving `ENCRYPTION_MASTER_KEY` and `JWT_ACCESS_SECRET` so encrypted payment gateway credentials remain readable!).
3. Restore the latest `.sql.gz` dump and `uploads_*.tar.gz` archive using the steps above.
4. Update your DNS `A` records (`rezmatix.com` and `*.rezmatix.com`) to the new VPS IP. Caddy will automatically issue fresh SSL certificates.

---

## 5. Updating the Application & Zero-Stress Releases

### Option A: Manual Update Over SSH (Standard)
Whenever new code is pushed to GitHub (`main` branch):

```bash
cd /opt/rezmatix
/usr/local/bin/tripbone-backup.sh          # 1. Safety backup
git pull origin main                       # 2. Pull latest code
docker compose up -d --build               # 3. Rebuild & restart app container
docker compose exec -T app npx drizzle-kit migrate  # 4. Apply any new DB migrations
docker image prune -f                      # 5. Clean up old Docker images
```

### Option B: Automatic Deploys via GitHub Actions
The repo includes `.github/workflows/deploy-vps.yml`. Every push to `main` runs TypeScript checks (`npm run lint`) and deploys to `/opt/rezmatix` automatically once you add these secrets in GitHub (**Repo → Settings → Secrets and variables → Actions**):

| Secret Name | Value |
|---|---|
| `VPS_HOST` | Your VPS IP address or `rezmatix.com` |
| `VPS_USER` | `root` |
| `VPS_PORT` | `22` |
| `VPS_SSH_KEY` | Private SSH key authorized in `/root/.ssh/authorized_keys` on the VPS |

### Rolling Back a Bad Release
If an update introduces a bug, roll back to the previous Git commit in seconds:
```bash
cd /opt/rezmatix
git log --oneline -n 5                     # Find the last known-good commit hash
git checkout <COMMIT_HASH>                 # Or: git reset --hard HEAD~1
docker compose up -d --build
```
*(If a migration changed data, restore the pre-update backup taken in Step 1.)*

### Updating Docker Base Images (MySQL / Redis / Caddy)
Once per quarter, pull security patches for base images:
```bash
cd /opt/rezmatix
/usr/local/bin/tripbone-backup.sh
docker compose pull mysql redis caddy
docker compose up -d
```

---

## 6. Domains, Subdomains & Automatic SSL (Caddy)

### Required DNS Records for Master Domain (`rezmatix.com`)
Configure these at your DNS provider (Cloudflare, Namecheap, Route53, etc.):

| Type | Name | Target | Proxy / Notes |
|---|---|---|---|
| `A` | `@` (`rezmatix.com`) | `<YOUR_VPS_IP>` | **DNS Only (Grey Cloud)** if using Cloudflare |
| `A` | `*` (`*.rezmatix.com`) | `<YOUR_VPS_IP>` | Enables tenant subdomains (`agency.rezmatix.com`, `demo.rezmatix.com`) |

> **Cloudflare Tip:** Set Cloudflare to **DNS Only** (grey cloud) so Caddy handles Let's Encrypt On-Demand SSL directly for all tenant subdomains and customer custom domains.

### How Customer Custom Domains Work
1. A tenant adds their domain (e.g., `tours.customeragency.com`) in their Admin Dashboard → **Settings → Custom Domain**.
2. They point an `A` record (`<YOUR_VPS_IP>`) or `CNAME` (`rezmatix.com`) at their registrar.
3. They click **Verify Domain** (sets `custom_domain_verified = true` in MySQL).
4. On the first HTTPS request, Caddy asks `http://app:3000/api/internal/domains/tls-ask?domain=...`. Because the domain is verified in MySQL, Caddy automatically issues and auto-renews a free Let's Encrypt SSL certificate!

### Test SSL Authorization Endpoint Locally
```bash
curl -i "http://127.0.0.1:3000/api/internal/domains/tls-ask?domain=rezmatix.com"
# Expected: HTTP/1.1 200 OK
```

### Check Caddy SSL Logs
```bash
cd /opt/rezmatix
docker compose logs -f caddy
```

---

## 7. SuperAdmin, Users & Workspace Administration

Access the platform control plane at **`https://rezmatix.com/superadmin`**.

| SuperAdmin Section | What You Can Manage |
|---|---|
| **All Workspaces** | Create workspaces (`+ Add Workspace`), view live tenant stores, impersonate a tenant admin, change subscription plan/status, set tenant admin passwords, or permanently delete a workspace. |
| **Subscriptions & Plans** | Create, edit, toggle active/inactive, or delete pricing tiers (`Starter`, `Professional`, `Business`, `Enterprise`, or custom plans) stored in MySQL `billing_plans`. |
| **Global Branding** | Upload platform logo and favicon (stored in `/uploads/platform/*`), update platform name, tagline, SEO metadata, and PostHog analytics. |
| **Website & Menu CMS** | Customize homepage sections and navigation menus on `rezmatix.com`. |
| **Client Showcase** | Add/edit/remove featured customer storefronts shown on the marketing site and `/showcase`. |
| **Global End-Users** | Inspect all registered accounts across tenants, update roles, suspend/reactivate, or delete non-superadmin users. |
| **Helpdesk Tickets & Demo Inquiries** | Reply to tenant support tickets and manage incoming sales demo leads. |
| **Promo & AppSumo / Master Gateways** | Manage platform coupon codes, AppSumo redemption codes, and platform billing gateway settings (Creem / Tripay / Manual Bank Transfer). |

---

## 8. Environment Variables & Secrets (`.env`)

Edit configuration safely:
```bash
nano /opt/rezmatix/.env
```
After editing `.env`, apply changes by recreating the `app` container:
```bash
cd /opt/rezmatix
docker compose up -d app
```

### Key Variables Explained
| Variable | Purpose |
|---|---|
| `PRIMARY_DOMAIN` | Root SaaS domain (e.g. `rezmatix.com`). |
| `APP_URL` | Full public URL (`https://rezmatix.com`). |
| `DATABASE_URL` | MySQL connection string (`?allowPublicKeyRetrieval=true` required for Docker MySQL 8). |
| `REDIS_URL` | Redis URL (`redis://redis:6379`). |
| `JWT_ACCESS_SECRET` | 64-char hex secret signing user access tokens. Changing it signs out all active users. |
| `ENCRYPTION_MASTER_KEY` | 64-char hex AES-256 key encrypting tenant payment/SMTP secrets in MySQL. **Never lose or change this without re-entering encrypted gateway keys!** |
| `GEMINI_API_KEY` | Server-side Google Gemini API key powering AI Concierge, AI Trip Planner, Tour Builder, and Email Extractor. |
| `CADDY_ADMIN_EMAIL` | Email used by Let's Encrypt for SSL certificate notifications. |
| `STORAGE_DRIVER` | `local` (default, stores uploads in Docker volume `uploads_data` served via `/uploads/*`). |

---

## 9. Uploads, Storage & Disk Space Maintenance

### Check Server Disk Usage
```bash
df -h
docker system df
```

### Clean Up Unused Docker Build Cache & Old Images
Run monthly or whenever disk usage exceeds 75%:
```bash
docker image prune -f
docker builder prune -f --filter "until=168h"
```
> **Never** run `docker volume prune` — it could delete stopped container volumes!

### Flush Redis Cache (Safe Anytime)
Redis only stores short-lived caches, rate limits, and domain lookup caches (no permanent data):
```bash
docker exec tripbone-redis redis-cli FLUSHALL
```

---

## 10. Monitoring, Logs & Troubleshooting

### Live Logs
```bash
cd /opt/rezmatix

# Follow web app logs (last 100 lines)
docker compose logs --tail=100 -f app

# Follow Caddy HTTP/SSL logs
docker compose logs --tail=100 -f caddy

# Check MySQL errors
docker compose logs --tail=100 mysql
```

### Check CPU & Memory Usage
```bash
docker stats --no-stream
```

### Common Issues & Instant Fixes

| Symptom | Cause | Fix |
|---|---|---|
| **502 Bad Gateway** | `tripbone-app` is restarting or crashed | Run `docker compose logs --tail=50 app` to see the error, then `docker compose up -d app`. |
| **SSL certificate not issuing** | DNS not pointing to VPS IP, Cloudflare proxy (orange cloud) enabled, or port 80/443 blocked | Verify `dig +short rezmatix.com` equals your VPS IP, set Cloudflare to DNS-only, check `ufw status` allows 80/443, and inspect `docker compose logs caddy`. |
| **Login returns 500 error** | `JWT_ACCESS_SECRET` missing or MySQL unreachable | Check `grep JWT_ACCESS_SECRET /opt/rezmatix/.env` and `docker compose ps` (ensure `tripbone-mysql` is `healthy`). |
| **MySQL `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED`** | Missing query flag in `DATABASE_URL` | Ensure `DATABASE_URL` ends with `?allowPublicKeyRetrieval=true` in `.env` and `docker-compose.yml`, then `docker compose up -d app`. |
| **Changes not visible after `git pull`** | Forgot `--build` flag | Run `docker compose up -d --build` so Vite rebuilds the frontend bundle inside Docker. |
| **Disk 100% full** | Accumulated Docker build caches or old images | Run `docker builder prune -af && docker image prune -af` (does not touch volumes/DB). |

---

## 11. Security Checklist & Server Hardening

1. **Firewall (UFW):** Only ports `22`, `80`, and `443` should be open. Check with:
   ```bash
   ufw status
   ```
2. **SSH Security:** Use SSH keys instead of passwords (`PasswordAuthentication no` in `/etc/ssh/sshd_config`).
3. **Automatic OS Security Updates:** Keep Ubuntu patched:
   ```bash
   apt-get update && apt-get upgrade -y
   ```
4. **Protect `.env`:** Ensure `chmod 600 /opt/rezmatix/.env` and never commit `.env` to Git.
5. **Back Up `ENCRYPTION_MASTER_KEY`:** Save `/opt/rezmatix/.env` in an encrypted password manager off-server.
6. **Verify Backups Quarterly:** Check `/var/backups/tripbone/` file sizes (`ls -lh`) to confirm nightly dumps are non-empty.

---

## 12. Quick-Reference Cheat Sheet

```bash
# Navigate to project
cd /opt/rezmatix

# Check all container statuses
docker compose ps

# Update site to latest GitHub release
/usr/local/bin/tripbone-backup.sh && git pull && docker compose up -d --build && docker compose exec -T app npx drizzle-kit migrate

# Watch live app + SSL logs
docker compose logs -f --tail=100 app caddy

# Run manual DB backup right now
/usr/local/bin/tripbone-backup.sh

# List saved DB backups
ls -lh /var/backups/tripbone/

# Open MySQL prompt
source .env && docker exec -it tripbone-mysql mysql -u root -p"${MYSQL_ROOT_PASSWORD}" "${MYSQL_DATABASE}"

# Clear Redis cache
docker exec tripbone-redis redis-cli FLUSHALL

# Check disk & container memory
df -h && docker stats --no-stream
```
