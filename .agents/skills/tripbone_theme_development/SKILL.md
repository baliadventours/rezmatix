---
name: "tripbone-theme-development"
description: >
  Official developer guidelines and specification for creating, packaging, and
  distributing installable storefront themes and templates for the Tripbone SaaS platform.
  Enforces design tokens, schema validation, Google Font pairings, and 1-click upload.
---

# Tripbone Storefront Theme Development Specification (v1.0)

This skill document defines the architectural standard for developing custom, installable themes for the Tripbone SaaS storefront engine. 

Much like **WordPress themes** or **Shopify Liquid templates**, Tripbone themes package design tokens, typography, hero structures, card variants, and scoped CSS into an installable, self-contained `theme.json` package that can be authored outside Tripbone and uploaded by any tenant with 1 click.

---

## 1. Quick Start & Workflow

```
1. Create theme.json ──> 2. Validate Manifest ──> 3. Upload to Tripbone Admin ──> 4. Click Activate
(In your local editor)    (Conforms to Schema)   (Admin > Website > Themes)     (Instant live refresh)
```

---

## 2. The `theme.json` Manifest Specification

Every theme must be exported or saved as a single JSON file formatted according to the following contract:

```json
{
  "id": "alpine-chalet-luxury",
  "name": "Alpine Chalet & Mountain Luxury",
  "version": "1.0.0",
  "author": "Summit Studios",
  "category": "luxury",
  "description": "Warm timber tones, refined serif typography, and elegant card borders tailored for mountain treks, ski rentals, and luxury alpine chalets.",
  "previewImage": "https://images.unsplash.com/photo-1502784444187-359ac186c5bb?q=80&w=1200&auto=format&fit=crop",
  "badge": "Pro",
  "tokens": {
    "primaryColor": "#9A3412",
    "secondaryColor": "#1C1917",
    "headingFont": "Outfit",
    "bodyFont": "Plus Jakarta Sans",
    "borderRadius": "rounded",
    "cardStyle": "modern"
  },
  "layout": {
    "desktopPreset": "alpine-chalet",
    "mobilePreset": "luxury-concierge",
    "heroLayout": "split-showcase",
    "tourCardVariant": "modern",
    "headerStyle": "solid-white"
  },
  "customCSS": ":root { --theme-card-shadow: 0 10px 30px -10px rgba(154, 52, 18, 0.15); }"
}
```

---

## 3. Detailed Schema Field Reference

### Root Metadata

| Field | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `id` | `string` | **Yes** | Lowercase alphanumeric kebab-case slug (e.g. `bali-sunset-club`, `nordic-expedition`). |
| `name` | `string` | **Yes** | The public display name shown in the Theme Marketplace (e.g. `Tokyo Cyber Nightlife`). |
| `version` | `string` | **Yes** | Semantic versioning string (e.g. `1.0.0`, `2.1.0`). |
| `author` | `string` | **Yes** | Studio, agency, or developer name (e.g. `Acme Design Co`). |
| `category` | `string` | **Yes** | One of: `adventure`, `luxury`, `minimal`, `modern`, `editorial`, `outdoor`. |
| `description` | `string` | **Yes** | 1–2 sentences explaining the aesthetic and target operator vertical. |
| `previewImage`| `string` | **Yes** | High-resolution thumbnail image URL (16:10 aspect ratio recommended, min 800x500px). |
| `badge` | `string` | No | Optional badge tag (e.g. `Popular`, `New`, `Dark Mode`, `Verified`). |

---

### `tokens` Object (Design Foundations)

| Field | Type | Accepted Values | Purpose |
| :--- | :--- | :--- | :--- |
| `primaryColor` | `hex string` | `#FF7A00`, `#0284C7`, etc. | Accent color used on Book Now buttons, active tabs, prices, and links. |
| `secondaryColor` | `hex string` | `#1F3B1F`, `#0F172A`, etc. | Dark anchor color used on hero backgrounds, footers, and dark headers. |
| `headingFont` | `string` | Any Google Font (see Section 4) | Font applied to all `h1`, `h2`, `h3`, section titles, and tour card headers. |
| `bodyFont` | `string` | Any Google Font | Font applied to paragraphs, body descriptions, specs, and form inputs. |
| `borderRadius` | `string` | `sharp`, `rounded`, `pill` | `sharp` (4px/8px), `rounded` (12px/16px), `pill` (24px/full). |
| `cardStyle` | `string` | `default`, `minimal`, `modern`, `premium` | Card visual container treatment for tours and vehicle cards. |

---

### `layout` Object (Storefront Presentation)

| Field | Accepted Values | Effect |
| :--- | :--- | :--- |
| `desktopPreset` | `default`, `swiss-minimalist`, `tech-dark`, `elegant-editorial`, `nordic-forest`, `retro-adventure`, `tokyo-neon`, `mediterranean-breeze`, `brutalist-mono`, `royal-safari`, `zen-oasis`, `alpine-chalet`, `sunset-ibiza` | Base CSS layout classes applied to the desktop storefront. |
| `mobilePreset` | `joytime-special`, `klook-explorer`, `getyourguide-activity`, `airbnb-experiences`, `viator-classic`, `tripadvisor-wanderer`, `luxury-concierge`, `boutique-minimalist`, `nordic-adventure`, `tokyo-cyber`, `island-breeze`, `default` | Mobile web app navigation preset & bottom bar treatment. |
| `heroLayout` | `search-first`, `split-showcase`, `video-backdrop`, `minimal-headline` | Hero header visual structure. |
| `tourCardVariant` | `default`, `minimal`, `modern`, `premium` | Card aspect ratio and button presentation. |
| `headerStyle` | `transparent`, `solid-white`, `floating-pill`, `bordered` | Navigation bar border & background style. |

---

## 4. Typography & Font Pairing Rules

Tripbone automatically loads Google Fonts specified in your `theme.json`. When designing your theme, select harmonious pairings:

### Recommended Font Pairings

1. **Outdoor Adventure / Fast-Paced Marketplace**:
   * Heading: `Plus Jakarta Sans` (Weights: 700, 800, 900)
   * Body: `Plus Jakarta Sans` or `Inter` (Weights: 400, 500, 600)
2. **Editorial & Swiss Minimalist**:
   * Heading: `Inter` (Weights: 800, 900)
   * Body: `Inter` (Weights: 400, 500)
3. **Luxury VIP Concierge & Boutique Retreats**:
   * Heading: `Playfair Display` or `Outfit` (Weights: 700, 800)
   * Body: `Plus Jakarta Sans` (Weights: 400, 500)
4. **Modern Tech / Urban Nightlife**:
   * Heading: `Outfit` (Weights: 800, 900)
   * Body: `Inter` (Weights: 400, 500)

---

## 5. Ready-to-Use Theme Examples

### Example A: Eco-Jungle & River Adventure

```json
{
  "id": "eco-jungle-adventure",
  "name": "Eco-Jungle Trekker & Rafting",
  "version": "1.0.0",
  "author": "Rainforest Digital",
  "category": "outdoor",
  "description": "Deep forest greens, outdoor adventure badge stylings, and clean card lists tailored for eco-tours, ATV jungles, and river rafting.",
  "previewImage": "https://images.unsplash.com/photo-1511497584788-87676104235f?q=80&w=1200&auto=format&fit=crop",
  "badge": "Eco-Tourism",
  "tokens": {
    "primaryColor": "#15803D",
    "secondaryColor": "#052E16",
    "headingFont": "Outfit",
    "bodyFont": "Inter",
    "borderRadius": "rounded",
    "cardStyle": "modern"
  },
  "layout": {
    "desktopPreset": "nordic-forest",
    "mobilePreset": "nordic-adventure",
    "heroLayout": "video-backdrop",
    "tourCardVariant": "modern",
    "headerStyle": "transparent"
  }
}
```

### Example B: Superyacht Coastal Azure

```json
{
  "id": "superyacht-coastal-azure",
  "name": "Superyacht & Catamaran Charters",
  "version": "1.0.0",
  "author": "Marina Blue Studio",
  "category": "luxury",
  "description": "Deep marine azure, gold luxury accents, and high-contrast gallery cards designed for boat charters, yacht hires, and diving expeditions.",
  "previewImage": "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=1200&auto=format&fit=crop",
  "badge": "Yacht Club",
  "tokens": {
    "primaryColor": "#0284C7",
    "secondaryColor": "#082F49",
    "headingFont": "Outfit",
    "bodyFont": "Plus Jakarta Sans",
    "borderRadius": "pill",
    "cardStyle": "premium"
  },
  "layout": {
    "desktopPreset": "mediterranean-breeze",
    "mobilePreset": "island-breeze",
    "heroLayout": "split-showcase",
    "tourCardVariant": "premium",
    "headerStyle": "floating-pill"
  }
}
```

---

## 6. How to Upload & Test Your Theme

1. **Write & Save your JSON**: Save your manifest as `theme-[mytheme].json` (e.g. `theme-safari.json`).
2. **Access Tenant Console**:
   - Navigate to `Admin > Website Builder > Presets & Themes` OR `Admin > Plugins > Theme Engine > Configure`.
3. **Upload**: Click the green **"Upload Theme JSON"** button and select your file.
4. **Validation Check**: Tripbone automatically validates tokens and syntax.
5. **Activate**: Tripbone will prompt you: *"Theme installed! Do you want to activate this theme right now?"*. Click **OK** to immediately update your live marketplace storefront!
