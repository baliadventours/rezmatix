# Tripbone SaaS — Global Enterprise Design System (MASTER)

> **Source of Truth:** Applies to Master SaaS Marketing, SuperAdmin Console, Tenant Admin Console, and Tenant Storefronts.

---

## 1. Visual Philosophy
Tripbone is a global tour operator, fleet rental, and OTA connectivity platform competing with Stripe, Linear, Airbnb Host, and FareHarbor Enterprise. Every screen must feel **calm, authoritative, high-craft, and expensive** — never like a noisy generic template.

### Core Principles
- **Architectural Restraint:** Pure white (`#FFFFFF`) elevated surfaces resting on cool alabaster canvas (`#F8FAFC`), separated by razor-sharp `1px solid #E2E8F0` hairlines instead of heavy drop shadows or colored borders.
- **Single Primary Authority:** Use Obsidian Ink (`#0F172A`, `bg-slate-900 hover:bg-slate-800 text-white`) as the dominant primary action across admin consoles. Reserve the tenant brand accent (`--primary` / `#EA580C`) for subtle focal accents and storefront conversion CTAs—never stack 3+ orange buttons in one toolbar.
- **Zero Emoji UI:** Never use Unicode emojis (`🚀`, `🌙`, `✈️`, `🚨`, `🟢`, `👤`) in `<select>` dropdowns, headings, buttons, or table badges. Always use crisp `lucide-react` vector icons (`1.75px` stroke) or semantic status dots.
- **Confident Sentence/Title Case:** Avoid shouting `ALL-CAPS tracking-widest font-black` on buttons and form headers. Reserve `uppercase tracking-wider text-[11px] font-semibold` strictly for micro-kickers and table column headers.
- **High-Craft Information Density:** Eliminate hollow empty cards with unused whitespace. Use crisp structured rows, aligned metadata, and `tabular-nums` on every currency figure, date, and counter.

---

## 2. Color Tokens

| Role | Value | Tailwind Class | Usage |
|------|-------|----------------|-------|
| Canvas | `#F8FAFC` | `bg-slate-50` | App shell & page background |
| Surface | `#FFFFFF` | `bg-white` | Cards, panels, modals, tables |
| Hairline Border | `#E2E8F0` | `border-slate-200/80` | Dividers, inputs, card frames |
| Authority Primary | `#0F172A` | `bg-slate-900` | Primary admin CTAs, active rings |
| Primary Text | `#0F172A` | `text-slate-900` | Headings, primary data values |
| Secondary Text | `#475569` | `text-slate-600` | Body copy, subtitles |
| Muted Text | `#64748B` | `text-slate-500` | Metadata, table headers |
| Semantic Success | `#059669` | `text-emerald-700 bg-emerald-50` | Published, Confirmed, Paid |
| Semantic Warning | `#D97706` | `text-amber-700 bg-amber-50` | Pending, Unassigned |
| Semantic Danger | `#DC2626` | `text-rose-700 bg-rose-50` | Cancelled, Overdue, Destructive |

---

## 3. Typography

- **Display / Editorial Serif:** `Fraunces` (Marketing & Storefront hero headlines)
- **Interface Sans:** `Plus Jakarta Sans` (Admin consoles, forms, tables, body UI)
- **Technical Monospace:** `JetBrains Mono` (Booking references, API keys, webhook logs, currency totals)
- **Numeric Discipline:** Apply `tabular-nums` to all KPIs, prices, guest counts, and table numbers.

---

## 4. Component Standards

- **Buttons:** `h-9` or `h-10`, `rounded-lg`, `text-xs font-semibold`, smooth `transition-colors`. Primary: `bg-slate-900 hover:bg-slate-800 text-white`. Secondary: `bg-white hover:bg-slate-50 text-slate-700 border border-slate-200`. Ghost: `text-slate-600 hover:text-slate-900 hover:bg-slate-100`.
- **Inputs & Selects:** `h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 outline-none`.
- **Cards:** `rounded-xl border border-slate-200/80 bg-white shadow-2xs` (never `rounded-3xl shadow-xl` inside admin views).
- **Tables:** Clean horizontal overflow wrapper, subtle `bg-slate-50/70` header row, `divide-y divide-slate-100`, crisp hover state `hover:bg-slate-50/80`, adequate column widths so text never clips awkwardly.
- **Anti-AI-Slop Checklist:** No neon `blur-[120px]` blobs, no purple/indigo AI gradients, no decorative `Sparkles` icons on standard actions, no `animate-pulse` on static indicators, no `border-l-4` section stripes, no hardcoded tenant demo names (`BA`, `Didi AI`).
