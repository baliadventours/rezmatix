# DESIGN.md — Tripbone SaaS UI/UX Design System

> Grounded in `design-system/tripbone-saas/MASTER.md`, `src/index.css`, and `src/config/themesRegistry.ts`. Applies across **Master SaaS Marketing**, **SuperAdmin Console**, **Tenant Admin Console**, and **Tenant Storefronts**.

---

## 1. Visual Philosophy & Anti-AI-Slop Constitution

Tripbone is an enterprise travel & fleet OS positioned alongside Stripe, Linear, Airbnb Host, and FareHarbor Enterprise. Every screen must feel **calm, authoritative, high-craft, and conversion-focused**.

### Non-Negotiable Design Rules
1. **Architectural Restraint:** Pure white (`#FFFFFF`) surfaces resting on cool alabaster canvas (`#F8FAFC`), separated by `1px solid #E2E8F0` hairlines instead of heavy drop shadows or thick colored borders.
2. **Single Primary Authority:**
   - **Admin & SuperAdmin Consoles:** Obsidian Ink (`#0F172A`, `bg-slate-900 hover:bg-slate-800 text-white`) is the primary action color. Never stack multiple bright orange CTAs in a single toolbar.
   - **Tenant Storefronts:** Inherit dynamic tenant brand tokens (`--primary-color`, `--secondary-color`) for booking CTAs, price highlights, and active controls.
3. **Zero Emoji UI:** Never render Unicode emojis (`🚀`, `✈️`, `🟢`, `👤`) in headings, buttons, badges, or `<select>` options. Use crisp `lucide-react` icons (`strokeWidth={1.75}`) or semantic `8px` status dots.
4. **Anti-AI-Slop Ban List:**
   - No purple/indigo AI gradients (`from-indigo-600 to-purple-600`) or giant `blur-[120px]` neon backdrop blobs.
   - No decorative `Sparkles` icons on non-AI actions.
   - No `animate-pulse` or `animate-bounce` on static indicators, KPI cards, or nav items (`animate-pulse` is reserved strictly for loading skeletons).
   - No thick left accent stripes (`border-l-4`) on callouts or section headers.
   - No hollow SaaS buzzwords (*supercharge*, *elevate*, *unlock*, *revolutionize*).

---

## 2. Color System & Semantic Tokens

### Core Enterprise Tokens (Admin, SuperAdmin & Default UI)
| Token / Role | Hex | Tailwind Class | Usage |
|---|---|---|---|
| Canvas Background | `#F8FAFC` | `bg-slate-50` | App shell, console backdrop |
| Elevated Surface | `#FFFFFF` | `bg-white` | Cards, drawers, modals, tables |
| Hairline Border | `#E2E8F0` | `border-slate-200/80` | Card frames, inputs, dividers |
| Authority Primary | `#0F172A` | `bg-slate-900` | Admin primary buttons, active tabs |
| Primary Ink | `#0F172A` | `text-slate-900` | Page titles, key metrics, labels |
| Secondary Ink | `#475569` | `text-slate-600` | Body copy, descriptions |
| Muted Ink | `#64748B` | `text-slate-500` | Captions, table column headers |
| Success | `#059669` | `text-emerald-700 bg-emerald-50 border-emerald-200` | Confirmed, Paid, Published, Active |
| Warning | `#D97706` | `text-amber-700 bg-amber-50 border-amber-200` | Pending, Trial Expiring, Unassigned |
| Danger | `#DC2626` | `text-rose-700 bg-rose-50 border-rose-200` | Cancelled, Failed, Overdue, Suspended |
| Info | `#0284C7` | `text-sky-700 bg-sky-50 border-sky-200` | Dispatched, Syncing, External OTA |

### Master SaaS Marketing Surface Palette
- Warm editorial parchment backdrop: `#F4F3F0` with deep obsidian text `#0B0B0A` and Tripbone primary accent `#FF7A00` / deep forest secondary `#1F3B1F`.

### Dynamic Tenant Runtime CSS Variables (`:root`)
Injected dynamically on tenant resolution (`src/App.tsx`):
```css
:root {
  --primary-color: #FF7A00;    /* Overridden by tenant.primary_color */
  --secondary-color: #1F3B1F;  /* Overridden by tenant.secondary_color */
  --font-body: "Plus Jakarta Sans";
  --font-heading: "Plus Jakarta Sans";
}
```

### Built-In Storefront Theme Engine (`src/config/themesRegistry.ts`)
8 installable storefront themes + 12 mobile home presets:
1. `joytime-adventure` (`#FF7A00` / `#1F3B1F`, mobile `joytime-special`) — Outdoor & adventure
2. `swiss-minimalist` (`#0F172A` / `#475569`, sharp corners) — Architectural monochrome
3. `luxury-concierge` (`#9A7B38` / `#1C1917`, `Playfair Display` + `Plus Jakarta Sans`) — VIP & villas
4. `nordic-forest` (`#2D5A27` / `#1B3A17`) — Eco & highlands
5. `mediterranean-breeze` (`#0284C7` / `#0369A1`, pill radius) — Yachts & coastal
6. `tokyo-cyber-neon` (`#06B6D4` / `#0F172A`, dark mode) — Nightlife & urban
7. `safari-expedition` (`#C2410C` / `#78350F`) — Wildlife & expeditions
8. `klook-explorer` (`#FF5722` / `#1E293B`) — High-density OTA marketplace

---

## 3. Typography & Hierarchy

| Role | Font Family | Weights | Usage |
|---|---|---|---|
| **Display / Editorial** | `Fraunces` (or theme `headingFont`) | `500–700` | Marketing heroes, storefront editorial headlines |
| **Interface Sans** | `Plus Jakarta Sans` | `400, 500, 600, 700` | All console UI, forms, tables, cards, buttons |
| **Technical Monospace** | `JetBrains Mono` | `400, 500, 600` | Booking IDs (`#TB-8912`), API keys, SQL/webhook logs, currency codes |

### Typographic Scale & Rules
- **Page Title:** `text-xl md:text-2xl font-bold tracking-tight text-slate-900`
- **Section Heading:** `text-base font-semibold text-slate-900`
- **Body:** `text-sm text-slate-600 leading-relaxed`
- **Micro-Kicker / Table Header:** `text-[11px] font-semibold uppercase tracking-wider text-slate-500` (never shout `ALL-CAPS font-black` on buttons or paragraphs)
- **Numeric Discipline:** Every currency amount, guest count, booking reference, and KPI metric MUST use `tabular-nums`.
- **iOS Input Stability (`src/index.css`):** Enforce `font-size: 16px` on `<input>`, `<select>`, `<textarea>` below `768px` viewport to prevent iOS Safari auto-zoom.

---

## 4. Layout, Spacing & Responsive Breakpoints

- **Grid & Spacing Scale:** Strict `4px` base unit (`p-4` = 16px card inner padding on mobile, `p-5` or `p-6` on desktop; `gap-4` / `gap-6` section rhythm).
- **Breakpoints:** Tailwind v4 defaults (`sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px`, `2xl: 1536px`).
- **Admin Shell:** Fixed collapsible left sidebar (`256px` desktop, slide-over drawer on mobile), sticky top utility bar (`h-14`), scrollable main workspace (`max-w-[1440px] mx-auto px-4 sm:px-6 py-6`).
- **Storefront Shell:** Top optional announcement bar (`TopAnnouncementBar`), sticky header (`Header`), mobile bottom dock (`MobileNav`, `72px` height hidden on checkout/tour-detail/admin), floating `Chatbot` trigger.
- **Tour Detail Modes:**
  - `classic`: Two-column detail content + sticky right-hand `BookingForm`.
  - `package_modal`: Bento gallery + horizontal package carousel + `PackageDetailsModal` & `BookingOptionsModal` feeding 2-step `CheckoutModernFlow`.
- **Print Stylesheet (`@media print`):** Dedicated A4 portrait rules in `src/index.css` hiding nav/controls and formatting `.voucher-card` and `.print-container` with `break-inside: avoid` for clean PDF/thermal printing.

---

## 5. Core Component Specifications

| Component | Styling Contract | States |
|---|---|---|
| **Primary Button (Admin)** | `h-9 md:h-10 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold` | Default, Hover, Focus Ring (`ring-2 ring-slate-900/20`), Disabled (`opacity-50 pointer-events-none`), Loading (inline spinner + preserved width) |
| **Primary CTA (Storefront)** | `h-11 px-5 rounded-xl bg-[var(--primary-color)] text-white text-sm font-semibold` | Hover brightness/opacity, Active scale, Disabled |
| **Secondary Button** | `h-9 md:h-10 px-4 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold` | Hover border darken, Focus ring |
| **Destructive Button** | `h-9 px-4 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold` | Confirmation modal required for deletes |
| **Text Input / Select** | `h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900` | Focus (`border-slate-900 ring-2 ring-slate-900/10`), Error (`border-rose-500 ring-rose-500/10` + inline helper text), Disabled (`bg-slate-50 text-slate-400`) |
| **Card / Panel** | `rounded-xl border border-slate-200/80 bg-white shadow-2xs` | Never `rounded-3xl shadow-xl` inside admin consoles |
| **Data Table** | `overflow-x-auto`, `bg-slate-50/70` header, `divide-y divide-slate-100`, row `hover:bg-slate-50/80`, right-aligned `tabular-nums` money columns | Loading skeleton rows, Empty state with clear CTA, Pagination footer |
| **Status Badge** | `inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border` | Semantic emerald / amber / rose / slate variants |
| **Modal / Drawer** | Backdrop `bg-slate-900/40 backdrop-blur-[2px]`, surface `rounded-xl border border-slate-200 bg-white shadow-xl`, sticky header & footer | Escape to close, focus trap, scroll lock |

---

## 6. Interactive States, Feedback & Motion

- **Loading States:** Use structural gray skeleton blocks (`animate-pulse bg-slate-200/70 rounded`) matching target card/table dimensions rather than full-screen blocking spinners where possible.
- **Empty States:** Always explain *why* empty and provide a single direct primary action (e.g., *"No tours yet — Create your first tour or import from OTA"*).
- **Error States:** Inline form validation beneath inputs; non-blocking toast notifications for async API failures; `ChunkErrorBoundary` for stale JS bundle recovery.
- **Transitions:** Subtle `150ms–200ms ease-out` color/transform transitions (`motion/react` for drawer/modal choreography).
- **Reduced Motion:** Global `@media (prefers-reduced-motion: reduce)` rule in `src/index.css` disables non-essential animations.

---

## 7. Accessibility (WCAG 2.1 AA)

- **Color Contrast:** Minimum `4.5:1` for normal text and `3:1` for large text/UI controls; validate dynamic tenant `--primary-color` button text contrast (auto-select dark vs white foreground).
- **Keyboard Navigation:** All modals, dropdowns, tabs, and date pickers reachable via `Tab`, `Enter`, `Space`, and `Escape` with visible `focus-visible` rings.
- **Screen Readers:** Mandatory `aria-label` on all icon-only buttons, `aria-live="polite"` on toast notifications and checkout totals, semantic HTML landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`).
- **Touch Targets:** Minimum `44x44px` effective tap target on mobile navigation, date cells, and quantity steppers (`touch-action: manipulation`).
