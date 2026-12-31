# AGENTS.md — Tripbone SaaS AI Agents Specification & Engineering Guardrails

> This file serves two purposes:
> 1. **Product AI Agents Spec (Part I):** Defines every AI agent embedded inside Tripbone SaaS (purpose, Gemini models, tool/MCP access, triggers, safety guardrails, and human handoffs) for the MySQL + VPS rebuild.
> 2. **Engineering Memory & Anti-Regression Contract (Part II):** Permanent architectural guardrails for coding agents working on this repository.

---

# PART I: AI AGENTS IN THE TRIPBONE PRODUCT

Tripbone embeds **7 specialized AI agents** powered by Google Gemini (`@google/genai`, supporting platform key or tenant BYOK via `communication_settings.secrets_encrypted`) with strict tenant data scoping.

## 1. Agent Inventory & Matrix

| Agent | Surface / Entrypoint | Backend Route | Trigger | Primary Tools / MCP | Human Handoff |
|---|---|---|---|---|---|
| **1. Storefront AI Concierge** | `Chatbot.tsx` (Tenant storefront widget) | `POST /api/gemini/chatbot`, `/ask-concierge` | Visitor chat message | `search_tours`, `get_tour_details`, `check_availability`, `check_booking_status` | Direct WhatsApp link / Support Ticket / Contact form |
| **2. Master SaaS Sales Agent** | `SaaSChatbot.tsx` (Master marketing site) | `POST /api/gemini/chatbot` (`isMaster=true`) | Prospect chat message | `search_saas_docs`, `get_pricing_plans`, `capture_demo_lead` | `/signup`, `/contact`, Demo booking |
| **3. Catalog-Grounded AI Trip Planner** | `AIPlanner.tsx` (`/planner`) | `POST /api/gemini/generate-itinerary` | Traveler submits days, budget, interests, pace | `list_tenant_tours`, `list_tenant_vehicles` (read-only MySQL catalog grounding) | Save to `/customer/my-plans` or Convert to Inquiry → Admin `ProposalGenerator` |
| **4. AI Tour Magic Builder** | `Modals/AdminAiModal.tsx` | `POST /api/gemini/generate-tour` | Admin clicks "Generate with AI" in Tour Editor | Structured JSON schema output (`GeneratedTour`) | Admin reviews/edits in `TourEditorForm` before saving |
| **5. AI Email Booking Extractor** | `ImportBooking.tsx` | `POST /api/gemini/extract-booking` | Staff pastes unstructured OTA/partner email (Viator, Klook, GYG, email) | Structured JSON extractor (`ExtractedBooking`) + `match_tenant_tour` | Staff verifies extracted fields before committing `POST /api/v1/bookings` |
| **6. VIP Proposal & Content Writer** | `ProposalGenerator.tsx`, `BlogArchive`, `AIHubManager.tsx`, `DocManager.tsx` | `POST /api/gemini/{generate-proposal,generate-blog,generate-docs}`, `/api/admin/generate-ai-hub` | Admin clicks AI draft in Proposals / Blog / AI Hub / Docs | Tenant tour catalog lookup + structured Markdown/JSON output | Draft saved in editor (`status='draft'`); human publishes |
| **7. OTA Catalog & Price Intelligence Agent** | `Modals/TinyFishTourImportModal.tsx` | `POST /api/tinyfish/{extract-tour,competitor-price}` | Admin submits external Viator/GYG/Airbnb/TripAdvisor URL | TinyFish Web Agent (SSRF-guarded) + Gemini normalization | Admin reviews mapped tour before importing into MySQL `tours` |

---

## 2. Detailed Agent Tool & Execution Contracts

### Storefront AI Concierge (`src/server/services/chatbotHandler.ts`)
- **Purpose:** 24/7 multilingual booking assistant that answers tour/pricing questions, checks live date availability, and looks up guest booking status.
- **Function Calling Tools (MySQL-Scoped):**
  1. `search_tours({ searchTerm })` — Queries `tours` with `WHERE tenant_id = ? AND status = 'published'` (NEVER leaks other tenants' tours—remove legacy cross-tenant fallback in MySQL rebuild!).
  2. `get_tour_details({ tourId })` — Returns packages, group pricing tiers, duration, inclusions, and `/tours/{slug}` booking URL for active `tenant_id`.
  3. `check_availability({ tourId, date })` — Queries `tour_inventory` + `tours.cut_off_hours` + `is_stop_sold`.
  4. `check_booking_status({ bookingId, email })` — Requires exact match on **both** `(tenant_id, booking_reference)` AND `customer_email` to prevent PII enumeration; returns sanitized status, date, time, and guide assignment (never payment tokens or internal notes).

### Catalog-Grounded AI Trip Planner (`AIPlanner.tsx`)
- **Purpose:** Generates day-by-day itineraries grounded exclusively in the tenant's real MySQL `tours` catalog so every recommended activity has a verified `tourId` and bookable `/tour/:slug` link.
- **Output Schema:** `GeneratedItinerary` (`planTitle`, `summary`, `dailyPlans[]`, `recommendedTours[]`, `estimatedTotalBudget`, `travelTips[]`).
- **Handoff:** Guests can save itineraries to `saved_itineraries` or click **Request Custom Quote**, inserting into `inquiries` and notifying tenant ops via WhatsApp/Email so staff can turn it into a bookable `/proposal/:id`.

### AI Email Booking Extractor (`ImportBooking.tsx`)
- **Purpose:** Eliminates manual copy-pasting of OTA confirmation emails (Klook, Viator, GetYourGuide, Booking.com, hotel concierges).
- **Guardrail:** Extraction is **strictly read-only**—it returns structured JSON into a verification form; only an authenticated `admin` or `staff` (`canCreateBookings = true`) can commit the booking.

---

## 3. Global AI Guardrails, Quotas & Handoffs

1. **Strict Tenant Isolation:** Every AI tool query MUST bind `req.tenant.id` from the server context. Never fall back to global/other-tenant tours when a tenant has fewer than 3 tours.
2. **Model Resilience & Fallback:** Use `gemini-2.5-flash` as default low-latency model with automatic fallback to `gemini-2.5-pro` for complex itinerary/proposal synthesis; enforce 25s request timeouts.
3. **BYOK vs Platform Key Resolution:** Check tenant's encrypted `communication_settings.geminiApiKey` first; fall back to server `GEMINI_API_KEY` subject to tenant plan AI monthly quotas (tracked in Redis/MySQL).
4. **Prompt Injection & Content Safety:**
   - Wrap untrusted user/email inputs in clear XML delimiters (`<user_email>...</user_email>`).
   - Never allow AI tools to execute destructive mutations (`DELETE`, refund, status override, password change). All AI tools are **read-only** or **draft-only**; final writes require explicit human confirmation.
   - Apply content moderation and strip HTML/script tags from AI-generated Markdown before rendering.
5. **Rate Limiting:** Redis rate limit `/api/gemini/*` at `30 req/min/IP` for public storefront endpoints and `60 req/min/user` for admin generators.
6. **Graceful Degradation / Human Handoff:** On Gemini outage, quota exhaustion, or low confidence (e.g., complex multi-vehicle VIP charter, refund dispute, medical/safety question), agents immediately surface the tenant's verified WhatsApp number, support email, or `/contact` inquiry form.

---

# PART II: ENGINEERING MEMORY & ANTI-REGRESSION GUARDRAILS

## 0. CRITICAL ANTI-REGRESSION & SURGICAL EDIT PROTOCOL
1. **Surgical Edits Only:** When modifying an existing feature, button, or section, modify **ONLY** the exact lines required using `replace_file_content` or `multi_replace_file_content`. Never rewrite unrelated working modules or drop routes/menus unless instructed.
2. **Always Read Before Editing:** Always inspect the target file before editing.
3. **Dual-Mode Context Awareness:** Never confuse **Master SaaS Mode (`isMaster = true`)** (`SaaSMarketing`, `SaaSHome`, `SaaSSuperAdmin`, `SaaSFeatures/*`) with **Tenant Storefront Mode (`isMaster = false`)** (`Home`, `Tours`, `TourDetail`, `CarRentals`, `Checkout`, `AIPlanner`, `Admin`).

## 1. Multi-Tenant & Feature Guardrails
- **Core Modules to Preserve Through Rebuild:** Tours (JSON Export/Import, TinyFish OTA Import, AI Tour Magic, `classic` + `package_modal` flows), Car Rental Module (Fleet, Driver/Self-Drive, Zones, Automations), Bookings & Dispatch (Manual, AI Email Extractor, Guide WA Dispatch, QR/RFID Check-In), Invoices, Digital Waivers, VIP Proposals, Website Builder & Theme Engine, Universal BYOPG (9 gateways), OCTO v1/v2 OTA API, WhatsApp CRM, and Backup/Restore.
- **Cross-Tenant Analytics Isolation:** Scope GA/GTM cookies to `window.location.hostname` and reset `window.dataLayer` on tenant context switches.
- **Bundler & ESM Safety:** Always parenthesize mixed `??` and `||` operators; include `.js` extensions on relative server ESM imports.
- **UI/UX Pro Max Standards:** Follow `DESIGN.md` and `design-system/tripbone-saas/MASTER.md`—no purple AI gradients, no neon blur blobs, no emoji UI, no `animate-pulse` on static indicators, WCAG AA contrast, and `tabular-nums` on all numeric data.
