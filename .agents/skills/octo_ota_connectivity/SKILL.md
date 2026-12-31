---
name: "octo_ota_connectivity"
description: "OCTO (Open Connectivity for Tours, Activities & Attractions) v1/v2 API Adapter Specification & Multi-Tenant OTA Distribution Guide for Tripbone SaaS."
---

# Tripbone OCTO API Connectivity & OTA Distribution Skill

This skill documents how Tripbone implements the **OCTO (Open Connectivity for Tours, Activities, and Attractions)** industry-standard protocol so that every tenant operator can connect their tour and rental catalog directly to global OTAs (**GetYourGuide, Viator, Klook, Airbnb Experiences, Tiqets, Headout, Musement, TourRadar, and Expedia**) with real-time availability, dynamic pricing markups, and automated stop-sell protection.

---

## 1. Architecture Overview

Tripbone acts as a multi-tenant **OCTO Supplier Gateway**. Each tenant (`tenantId`) automatically gets an isolated OCTO endpoint namespace:

- **Tenant-Scoped Base URL**: `https://<domain>/api/octo/<tenantId>`
- **Header-Scoped Base URL**: `https://<domain>/api/octo/v1` (with `X-Tenant-Id: <tenantId>` or Bearer API Key mapped in `channel_manager/{tenantId}`)

### Supported OCTO Capabilities
Tripbone's OCTO Adapter supports the following official OCTO specification extensions (declared via the `Octo-Capabilities` header):
1. `octo/core`: Products, Options, Units (`ADULT`, `CHILD`, `INFANT`, `FAMILY`), Availability Slots, Booking Holds, Booking Confirmation, and Cancellation.
2. `octo/pricing`: Per-unit and per-booking pricing with automatic OTA channel markup calculation (`markupPercent`) and currency formatting.
3. `octo/content`: Rich product titles, short descriptions, itineraries, inclusions, exclusions, media galleries, and point-to-point meeting coordinates.
4. `octo/pickups`: Hotel pickup locations and custom pickup instructions mapped from tenant transport options.
5. `octo/webhooks`: Real-time outbound & inbound webhook event synchronization (`booking.created`, `booking.confirmed`, `booking.cancelled`, `availability.updated`).

---

## 2. Authentication & Multi-Tenant Resolution

OTA resellers authenticate against Tripbone's OCTO adapter using standard HTTP Bearer tokens:

```http
Authorization: Bearer <OCTO_API_KEY>
Octo-Capabilities: octo/pricing, octo/content, octo/pickups
Octo-Env: live
Content-Type: application/json
```

### Tenant Resolution Order:
1. Explicit URL parameter: `/api/octo/:tenantId/...`
2. Custom header: `X-Tenant-Id` or `Octo-Supplier-Id`
3. Bearer token lookup against `channel_manager/{tenantId}` or admin token verification for in-dashboard sandbox testing.

---

## 3. Core OCTO Endpoints Implemented in `src/server/routes/octo.ts`

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/supplier` | Returns the tenant's OCTO Supplier metadata, contact details, and supported capabilities. |
| `GET` | `/products` | Lists all active tours (`tours` collection) mapped to OCTO `Product` format with options & unit pricing. |
| `GET` | `/products/:id` | Retrieves a single OCTO Product by `tourId` or `slug`. |
| `POST` | `/availability/calendar` | Returns daily availability summary (`AVAILABLE`, `LIMITED`, `SOLD_OUT`, `CLOSED`) across a date range (`localDateStart` to `localDateEnd`). |
| `POST` | `/availability` | Returns exact time-slot departures (`08:00`, `10:00`, `14:00`), live `vacancies`, `capacity`, and `unitPricing` with channel markup. |
| `POST` | `/bookings` | Creates an inventory reservation (`ON_HOLD` with configurable `expirationMinutes`, or immediate `CONFIRMED`). |
| `POST` | `/bookings/:uuid/confirm` | Confirms a held booking, attaches guest contact details, generates voucher codes, and triggers stop-sell evaluation. |
| `POST` | `/bookings/:uuid/cancel` | Cancels an OCTO booking (`CANCELLED`), restores seat inventory, and records a webhook audit log. |
| `DELETE` | `/bookings/:uuid` | Alias for `/bookings/:uuid/cancel` per OCTO REST specification. |
| `GET` | `/bookings/:uuid` | Fetches live status, voucher delivery, and unit items for a specific OCTO booking UUID or `resellerReference`. |
| `GET` | `/bookings` | Lists OCTO bookings filtered by `resellerReference`, `supplierReference`, `productId`, or `localDate`. |

---

## 4. Data Mapping Contract (Tripbone <-> OCTO)

### A. Product & Option Mapping
- **Tripbone `Tour.id`** -> **OCTO `product.id`**
- **Tripbone `Tour.packages[]`** -> **OCTO `product.options[]`** (If a tour has no sub-packages, Tripbone synthesizes a `DEFAULT` option).
- **Tripbone `Tour.price` / `childPrice`** -> **OCTO `unitPricing`** (Converted to minor units / cents per OCTO spec, e.g. `$65.00 USD` -> `6500` with `currencyPrecision: 2`, plus channel markup percentage if configured).

### B. Availability & Dynamic Stop-Sell Integration
When an OTA calls `POST /availability`:
1. The adapter loads the tour's `maxGroupSize` (default `20`) and `stopSellThreshold` (default `2`).
2. It queries active Firestore `bookings` for that `tenantId`, `tourId`, and `date`.
3. It checks `timeslots/{tourId}_{date}` for manual closures or active stop-sell locks.
4. Remaining seats (`vacancies`) are computed as `max(0, maxCapacity - bookedPax)`.
5. If `vacancies <= stopSellThreshold`, the slot returns `status: "SOLD_OUT"` and `available: false` to protect the operator from overbooking.

### C. Two-Step Booking Lifecycle (`ON_HOLD` -> `CONFIRMED`)
OTAs like Viator and GetYourGuide reserve inventory while the traveler is on the checkout screen:
1. **`POST /bookings`**: Creates a document in `bookings` with `status: "pending"`, `octoStatus: "ON_HOLD"`, and `utcExpiresAt` (default 30 minutes).
2. **`POST /bookings/:uuid/confirm`**: Updates `status: "confirmed"`, `octoStatus: "CONFIRMED"`, `paymentStatus: "paid_ota"`, stores guest `customerData`, and evaluates Dynamic Stop-Sell.
