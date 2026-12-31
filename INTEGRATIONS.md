# INTEGRATIONS.md — External APIs, Payment Gateways, Messaging & Fallbacks

Tripbone integrates with **20+ external services** across Payments (BYOPG + SaaS Billing), AI, Email, WhatsApp, OTA Distribution, Media, Analytics, and Domain/SSL.

---

## 1. Payment Gateways — Tenant Storefront (BYOPG)

Registered via `PaymentGatewayRegistry` (`src/services/payment/`). Keys are stored per-tenant in `payment_settings.secrets_encrypted` (AES-256-GCM).

| Provider | Regions / Methods | Key Credentials | Webhook Signature Verification | Sandbox / Fallback |
|---|---|---|---|---|
| **Stripe** | Global Cards, Apple/Google Pay | `publishableKey`, `secretKey`, `webhookSecret` | `Stripe-Signature` HMAC-SHA256 + timestamp tolerance (`300s`) | Stripe Test Mode keys |
| **PayPal (v2 & v6)** | Global PayPal, PayLater, Cards | `clientId`, `secret` (live/sandbox) | PayPal `verify-webhook-signature` API check | Sandbox environment |
| **Midtrans** | Indonesia (QRIS, GoPay, VA, Cards) | `merchantId`, `clientKey`, `serverKey` | `SHA-512(order_id + status_code + gross_amount + serverKey) === signature_key` | Midtrans Sandbox |
| **Xendit** | SEA (ID, PH, TH, VN, MY) | `secretKey`, `callbackToken` | Constant-time compare `x-callback-token === callbackToken` | Xendit Test API |
| **Razorpay** | India (UPI, Cards, NetBanking) | `keyId`, `keySecret`, `webhookSecret` | `HMAC-SHA256(rawBody, webhookSecret) === x-razorpay-signature` | Razorpay Test Mode |
| **Adyen** | Enterprise Global | `apiKey`, `merchantAccount`, `hmacKey` | Adyen HMAC-SHA256 `additionalData.hmacSignature` | Adyen Test env |
| **Wise** | Multi-currency Wire | `apiToken`, `profileId`, `webhookSecret` | RSA-SHA256 `X-Signature-SHA256` | Manual Bank Transfer fallback |
| **Bank Transfer** | Manual Wire / QRIS Image | Bank name, IBAN/Acct, SWIFT, instructions | Admin manual verification (`mark-paid`) | Always available offline |
| **Pay on Arrival** | Cash / Basecamp POS | Custom arrival instructions | Guide/staff marks collected on check-in | Always available offline |

**Fallback Strategy:** Tenants can enable multiple gateways simultaneously. If an online gateway fails initialization or times out (`10s`), checkout surfaces alternate enabled gateways (Bank Transfer / Pay on Arrival) rather than losing the reservation.

---

## 2. SaaS Platform Billing & Licensing (Master SaaS Only)

| Service | Purpose | Env Vars | Security / Fallback |
|---|---|---|---|
| **Creem.io** | Global SaaS subscriptions & content moderation | `CREEM_API_KEY`, `CREEM_WEBHOOK_SECRET`, `CREEM_MODE` | Verify `creem-signature` HMAC on `/api/billing/webhook`; disable mock checkout in production |
| **TriPay** | Indonesian SaaS subscription payments (VA/QRIS) | `TRIPAY_API_KEY`, `TRIPAY_PRIVATE_KEY`, `TRIPAY_MERCHANT_CODE` | Verify `X-Callback-Signature` (`HMAC-SHA256(rawBody, privateKey)`) |
| **AppSumo** | Lifetime Deal (LTD) OAuth + License Codes | `APPSUMO_CLIENT_ID`, `APPSUMO_CLIENT_SECRET`, `APPSUMO_API_KEY`, `APPSUMO_WEBHOOK_SECRET` | Verify webhook HMAC; idempotent `appsumo_codes` redemption |

---

## 3. AI & Web Extraction APIs

| Service | Purpose | Env / Tenant Config | Rate Limits & Fallbacks |
|---|---|---|---|
| **Google Gemini (`@google/genai`)** | Concierge, Trip Planner, Tour Magic, Email Extractor, Blog/Proposal/Docs/FAQ Gen | Platform `GEMINI_API_KEY` or Tenant BYOK (`communication_settings`) | Redis limit `30/min/IP`; model chain `gemini-2.5-flash` → `gemini-2.5-pro`; retry with backoff (`800ms`, `1600ms`) on 5xx; graceful WhatsApp/contact handoff on failure |
| **TinyFish Web Agent** | Import tour listings & live competitor rates from Viator, GYG, Airbnb, TripAdvisor | `TINYFISH_API_KEY` (or per-request admin key) | Admin-only; strict SSRF IP blocklist; fallback to manual/JSON tour import |

---

## 4. Transactional Email Providers (Multi-Provider Chain)

Dispatched asynchronously via **BullMQ `email` queue** (3 retries, exponential backoff `10s / 60s / 300s`) with attached PDF Vouchers (`jspdf` + `qrcode`) & Daily Manifests.

- **Supported Providers (`communication_settings.email_provider`):**
  1. **Resend** (`RESEND_API_KEY`) — Recommended primary
  2. **Mailjet** (`MAILJET_API_KEY`, `MAILJET_API_SECRET`) + delivery webhook `/api/mailjet-webhook`
  3. **Brevo / SendGrid / EngineMailer** (provider API key)
  4. **Custom SMTP / Gmail App Password** (`nodemailer`)
- **Fallback Chain:** If a tenant's custom SMTP/provider fails after retries, optionally fall back to platform `DEFAULT_EMAIL_PROVIDER` (Resend) for critical booking confirmations and record the error in `email_logs`.

---

## 5. WhatsApp Automation & CRM Providers

Dispatched via **BullMQ `whatsapp` queue**; inbound webhooks persist to `whatsapp_chats` / `whatsapp_messages` and broadcast over Socket.IO to `tenant:{id}`.

| Provider | Configuration | Inbound Webhook | Notes |
|---|---|---|---|
| **Meta WABA (Cloud API)** | `wabaAccessToken`, `wabaPhoneNumberId`, `wabaVerifyToken`, `wabaAppSecret` | `GET/POST /api/whatsapp/webhook` (`X-Hub-Signature-256`) | Official template messages, highest deliverability |
| **Whapi.cloud** | `whapiToken`, `whapiApiUrl`, `whapiChannelId` | Webhook + QR pairing | Rich media & session sync |
| **OpenWA** | `OPENWA_BASE_URL`, `OPENWA_API_KEY`, `openwaSessionId` | Webhook + QR pairing | Self-hostable on same or separate VPS |
| **WAutomation** | `wautomationBaseUrl`, `wautomationApiKey`, `wautomationInstanceId`, `wautomationWebhookSecret` | `POST /api/webhooks/wautomation` | HMAC verified |

**Fallback:** If automated WhatsApp API send fails, Admin Dispatch UI provides one-click `https://wa.me/{phone}?text=...` deep-link fallback so guides/guests can still be notified immediately.

---

## 6. OTA Distribution, Media Storage, Currency & Analytics

| Category | Integrations | Config & Notes |
|---|---|---|
| **OTA Connectivity** | **OCTO v1/v2 API** (`/api/octo/*`) + **iCal Feeds** (`/api/ical/*`) | Connects Viator, GetYourGuide, Klook, Rezdy, Bokun via bearer API keys stored hashed in `channel_connections` |
| **Media & Image Storage** | **Cloudflare R2 / S3** (primary recommended for VPS) or local persistent `/uploads` + ImgBB / Cloudflare Images | Validate MIME + magic bytes (`jpg/png/webp/pdf`, max 10 MB); serve via CDN or Caddy static route |
| **Multi-Currency Rates** | `exchangerate-api.com` (`CURRENCY_API_KEY`) | Cache rates in **Redis (TTL 6 hours)** on server (move off client-side `VITE_CURRENCY_API_KEY`) with static fallback table if upstream is down |
| **Analytics & Tracking** | **GA4 / GTM**, **Meta Pixel**, **PostHog**, **Simple Analytics** (`analytics_pageviews`) | Strict per-hostname cookie scoping (`SameSite=None;Secure`) and `window.dataLayer` reset on tenant switch |
| **Custom Domains & SSL** | **Caddy 2 On-Demand TLS** (replaces Vercel Domains API) | Internal `GET /api/internal/domains/tls-ask?domain=` verifies `tenants.custom_domain_verified = 1`; Let's Encrypt auto-issues & renews certs |
