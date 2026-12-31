# MCP.md — Model Context Protocol (MCP) Architecture & Connections

This document defines the **Model Context Protocol (MCP)** servers used both:
1. **During Engineering & Operations** (development, MySQL schema inspection, VPS diagnostics, automated browser QA).
2. **Inside the Product Runtime** (standardized, permission-scoped MCP tool layer for Tripbone's Gemini AI Concierge, Trip Planner, and Operations Assistant).

---

## 1. Recommended MCP Server Stack

| MCP Server | Environment | Transport | Purpose |
|---|---|---|---|
| **Tripbone MySQL Read-Only MCP** (`@benborla29/mcp-server-mysql` or custom Drizzle MCP) | Dev / Ops / Staging | `stdio` (local) / Streamable HTTP (internal VPC) | Schema introspection, `EXPLAIN` query tuning, read-only reporting verification during rebuild |
| **Tripbone Domain MCP Server** *(Custom in-repo `src/server/mcp/`)* | Production Runtime | Internal Streamable HTTP (`127.0.0.1:3001/mcp`) | Exposes tenant-scoped travel tools (`search_tours`, `check_availability`, `check_booking_status`, `quote_rental`) to Gemini agents with unified RBAC |
| **Playwright MCP** (`@playwright/mcp`) | Dev / CI QA | `stdio` | Automated visual verification & E2E testing across Master SaaS, Storefront, Checkout, and Admin flows |
| **Filesystem / Git MCP** | Dev | `stdio` | Controlled codebase navigation and commit/PR automation |
| **Redis / Docker Ops MCP** *(Optional Ops)* | VPS Ops (SSH tunnel only) | `stdio` over SSH | Inspect BullMQ queue depths, Redis keys, and container health without manual SSH guesswork |
| **Google Maps / Places MCP** *(Optional Product)* | Runtime | HTTP | Grounding `AIPlanner.tsx` travel durations, coordinates, and hotel pickup zones |

---

## 2. Custom Tripbone Domain MCP Server (Runtime Tools)

Replacing ad-hoc inline tool closures in `src/services/chatbotHandler.ts` with a dedicated, typed MCP tool registry (`src/server/mcp/server.ts`) standardizes tool calls across Web Concierge, WhatsApp AI Auto-Reply, and Admin AI Assistant.

### Exposed Tools & Access Scope

| Tool Name | Required Context | Input Schema (Zod) | Security Constraint |
|---|---|---|---|
| `tours.search` | `tenantId` | `{ query: string, category?: string, maxPrice?: number, limit?: number }` | Filters strictly `WHERE tenant_id = ctx.tenantId AND status = 'published'` |
| `tours.get_details` | `tenantId` | `{ tourIdOrSlug: string }` | Returns public pricing tiers, packages, inclusions; strips `supplier_email`, internal margins |
| `inventory.check_availability` | `tenantId` | `{ tourId: string, date: string, pax?: number }` | Evaluates `tour_inventory`, `is_stop_sold`, and `cut_off_hours` |
| `rentals.quote` | `tenantId` | `{ vehicleId: string, mode: 'self_drive' \| 'with_driver', days: number, zoneId?: string }` | Authoritative server-side pricing preview |
| `bookings.track` | `tenantId` | `{ bookingReference: string, email: string }` | Requires exact ref + email match; strips payment tokens & `internal_notes` |
| `admin.daily_manifest` | `tenantId` + `role in (admin, staff)` | `{ date: string }` | Returns pickup times, pax counts, and unassigned bookings for ops staff only |
| `admin.booking_stats` | `tenantId` + `role = admin` | `{ from: string, to: string }` | Aggregated revenue/count metrics (`GROUP BY status, booking_source`) |

---

## 3. Local Developer MCP Configuration Example

For AI coding assistants (Cursor / Claude Code / Windsurf / Gemini CLI), configure `.mcp.json` (git-ignored for secrets):

```json
{
  "mcpServers": {
    "tripbone-mysql-dev": {
      "command": "npx",
      "args": ["-y", "@benborla29/mcp-server-mysql"],
      "env": {
        "MYSQL_HOST": "127.0.0.1",
        "MYSQL_PORT": "3306",
        "MYSQL_USER": "tripbone_readonly",
        "MYSQL_PASS": "${MYSQL_RO_PASSWORD}",
        "MYSQL_DB": "tripbone_dev",
        "ALLOW_INSERT_OPERATION": "false",
        "ALLOW_UPDATE_OPERATION": "false",
        "ALLOW_DELETE_OPERATION": "false"
      }
    },
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp@latest"]
    }
  }
}
```

---

## 4. MCP Security Rules (Non-Negotiable)

1. **Dedicated Read-Only DB User for Ops MCP:** Create a MySQL user `tripbone_readonly` granted ONLY `SELECT` on non-secret tables (`REVOKE SELECT ON payment_settings, communication_settings, refresh_tokens, verification_tokens`). Never point an MCP server at `root` or the application write user.
2. **Never Expose MCP Ports Publicly:** Bind internal runtime MCP servers strictly to `127.0.0.1` or an internal Docker bridge network—never expose them through Caddy to the public internet.
3. **Mandatory Tenant Context Injection:** Never accept `tenantId` as an LLM-controllable tool argument. Inject `tenantId` and `actorRole` out-of-band from the authenticated Express/WebSocket session context.
4. **No Autonomous Destructive Actions:** Financial mutations (refunds, booking cancellations, payment settlements, workspace deletion) are **never** exposed as MCP tools.
5. **Audit Logging:** Log every MCP tool invocation (`requestId`, `tenantId`, `toolName`, `durationMs`, `status`) to Pino structured logs for abuse detection and latency monitoring.
