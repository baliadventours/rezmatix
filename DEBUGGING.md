# DEBUGGING.md — Diagnostics, Log Reading & Incident Playbooks

> Operational runbook for diagnosing issues across the **React SPA**, **Express API**, **MySQL 8.0**, **Redis/BullMQ**, **Caddy SSL**, and **External Integrations** on the VPS.

---

## 1. Observability & Log Inspection on VPS

Every HTTP request receives a unique `X-Request-Id` header propagated into **Pino** JSON logs (`requestId`, `tenantId`, `userId`, `method`, `path`, `statusCode`, `durationMs`).

```bash
# Tail live structured API logs (pretty-printed with jq)
docker compose logs -f --tail=200 app | jq '.'

# Filter errors or a specific requestId / tenantId
docker compose logs --since=1h app | jq 'select(.level >= 50 or .requestId == "req_abc123")'

# Inspect BullMQ background worker logs (email, WhatsApp, rental reminders)
docker compose logs -f --tail=100 worker

# Inspect Caddy reverse proxy & On-Demand TLS certificate logs
docker compose logs -f --tail=100 caddy

# Check container health & resource pressure (CPU/RAM/OOM kills)
docker stats --no-stream
dmesg -T | grep -i -E "oom|killed process"
```

---

## 2. Diagnostic Flows by Layer

### A. Frontend (React SPA / TanStack Query / Auth)
1. **Stale JS Chunk / White Screen After Deploy:**
   - Check browser DevTools Console for `Failed to fetch dynamically imported module`.
   - Verify `ChunkErrorBoundary` triggered reload and Caddy serves fresh `index.html` (`Cache-Control: no-cache`) while `/assets/*` uses `immutable`.
2. **Infinite 401 Refresh Loop:**
   - Inspect Network tab for `POST /api/v1/auth/refresh`.
   - Common causes: `COOKIE_SECURE=true` over HTTP in dev, mismatched `SameSite` or reverse proxy stripping `Cookie`/`X-Forwarded-Proto` headers, or revoked refresh token family.
3. **Wrong Tenant Branding / Master Mode Showing on Custom Domain:**
   - Inspect `GET /api/v1/tenant/resolve` response and verify `X-Forwarded-Host` header forwarded by Caddy matches `tenants.custom_domain` (lowercase, no `www.` mismatch).
   - Flush stale host cache in Redis: `redis-cli DEL "host:operator.com"`.
4. **Cross-Tenant GTM/GA Bleed:**
   - Verify `window.dataLayer` was reset on tenant navigation and cookies are scoped to `window.location.hostname`.

---

### B. Backend Express API & RBAC
1. **`403 FORBIDDEN` on Valid Admin/Staff Action:**
   - Decode JWT payload (header `Authorization`) and compare `token.tenantId` vs resolved `req.tenant.id`.
   - For `staff`, query `SELECT role, status, permissions_json FROM users WHERE id = ?;` to verify the required `StaffPermissions` flag is `true`.
2. **`429 RATE_LIMITED` Affecting Multiple Legitimate Users:**
   - Almost always caused by missing `app.set('trust proxy', 1)` in Express—making all traffic appear from Caddy's Docker bridge IP (`172.x.x.x`). Verify `req.ip` logs real visitor IPs.
3. **`500 DECRYPTION_FAILED` Reading Payment or Email Settings:**
   - `ENCRYPTION_MASTER_KEY` changed or truncated between environments. Never rotate `ENCRYPTION_MASTER_KEY` without running a re-encryption script.

---

### C. MySQL 8.0 Database Debugging
```bash
# Open MySQL shell inside container
docker compose exec mysql mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"
```

Useful diagnostic SQL commands:
```sql
-- 1. Check active connections & locked/long-running queries
SHOW FULL PROCESSLIST;

-- 2. Inspect InnoDB deadlocks (e.g., concurrent booking inventory contention)
SHOW ENGINE INNODB STATUS\G

-- 3. Verify index usage on slow tenant queries (must show key starting with tenant_id)
EXPLAIN SELECT * FROM bookings
WHERE tenant_id = 'ten_123' AND service_date >= '2026-06-01'
ORDER BY created_at DESC LIMIT 20;

-- 4. Check pool exhaustion / max_connections headroom
SHOW STATUS LIKE 'Threads_connected';
SHOW VARIABLES LIKE 'max_connections';
```
- **Connection Pool Exhaustion (`ETIMEDOUT`):** Ensure every transaction releases its connection in `finally`, keep `connectionLimit` tuned (`15–25` per Node process), and never run external HTTP calls (Stripe/Gemini/Email) *inside* an open MySQL transaction!

---

### D. Redis & BullMQ Queue Debugging
```bash
# Check Redis memory and keyspace
docker compose exec redis redis-cli INFO memory

# Inspect failed BullMQ jobs (email/whatsapp/webhooks) via CLI or Bull Board
docker compose exec redis redis-cli LLEN bull:email:failed
docker compose exec redis redis-cli LLEN bull:whatsapp:failed
```
- **Emails or WhatsApp Not Sending:** Verify `worker` container is running (`docker compose ps`), check `email_logs` table for provider API error messages (invalid sender domain, expired Resend/Mailjet key), and inspect dead-letter failed jobs in BullMQ.

---

### E. Payment Webhooks, OCTO OTAs & External Integrations

| Issue | Where to Look | Resolution |
|---|---|---|
| Customer paid on Stripe/Midtrans/Xendit, but booking stays `pending` | `SELECT * FROM webhook_logs WHERE tenant_id=? ORDER BY created_at DESC LIMIT 20;` | Check `status_code` & `signature_valid`. If `401`, verify tenant's `webhookSecret` matches provider dashboard and confirm `express.raw` runs BEFORE `express.json` on webhook paths. Replay via `POST /api/v1/webhooks/:id/retry`. |
| Gemini AI returns `429` or `504` | `app` logs (`provider=gemini`) | Check tenant BYOK key vs platform `GEMINI_API_KEY` quota; confirm fallback from `gemini-2.5-flash` to `gemini-2.5-pro` and 25s timeout. |
| WhatsApp CRM not updating live | Browser Network → WS `/socket.io/` | Confirm Caddy supports WebSocket upgrade (native in Caddy 2), verify JWT passed in Socket.IO `auth` handshake, and check `whatsapp_messages` for inbound webhook arrival. |
| Custom domain SSL error (`ERR_SSL_PROTOCOL_ERROR`) | `caddy` logs + `curl "http://127.0.0.1:3000/api/internal/domains/tls-ask?domain=custom.com"` | Confirm DNS `A`/`CNAME` points directly to VPS (disable Cloudflare orange-cloud proxy during initial validation if conflicting) and `tenants.custom_domain_verified = 1`. |
| OCTO OTA partner gets `401` or `SOLD_OUT` | `webhook_logs` + `tour_inventory` | Verify Bearer API key hash in `channel_connections`; check `tour_inventory.is_stop_sold` and `cut_off_hours`. |

---

## 3. Standard Triage Workflow (5-Minute Rule)

1. **Reproduce & Capture `X-Request-Id`** from browser Network tab or webhook log.
2. **Trace Server Log** via `docker compose logs app | grep <requestId>`.
3. **Verify Health Endpoint** (`GET /api/health` → confirms MySQL ping, Redis ping, and disk space).
4. **Isolate Layer:** Auth/RBAC (`401/403`) vs Validation (`400`) vs MySQL (`EXPLAIN`/locks) vs Async Worker (`BullMQ`) vs Upstream Gateway (`webhook_logs` / `email_logs`).
5. **Fix + Add Regression Test** in `tests/` before redeploying so the same failure class cannot recur.
