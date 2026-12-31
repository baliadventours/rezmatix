# AUTHENTICATION.md — Self-Hosted Auth, Sessions, RBAC & Security

> Replaces `firebase/auth`, `firebase-admin` token verification, and `firestore.rules` (807 lines) with a hardened, self-hosted authentication and authorization layer backed by **MySQL 8.0 + Redis**.

---

## 1. Identity & Token Architecture

### Hybrid Access JWT + Rotating Refresh Cookie (Recommended for SPA + API)
| Artifact | Storage | Lifetime | Purpose |
|---|---|---|---|
| **Access Token (JWT, RS256/HS256)** | React memory (never `localStorage`) | `15 minutes` | Sent in `Authorization: Bearer <token>` on `/api/v1/*` and Socket.IO handshake |
| **Refresh Token (Opaque 256-bit random)** | `HttpOnly`, `Secure`, `SameSite=Lax` cookie (`tb_refresh`) | `30 days` | Stored as SHA-256 hash in MySQL `refresh_tokens` table with `family_id` for rotation & theft detection |
| **OCTO / Channel API Key** | `channel_connections.api_key_hash` | Long-lived (rotatable) | Machine-to-machine OTA authentication for `/api/octo/*` |

### Access JWT Claims Payload
```json
{
  "sub": "usr_01J...",
  "email": "ops@balioperator.com",
  "role": "staff",
  "tenantId": "ten_01J...",
  "emailVerified": true,
  "impersonatedBy": null,
  "iat": 1767180000,
  "exp": 1767180900
}
```

### Refresh Token Rotation & Reuse Detection
1. On `POST /api/v1/auth/refresh`, server hashes cookie token and looks up `refresh_tokens`.
2. If token is valid and unrevoked: marks old row `revoked_at = NOW()`, inserts new token in the same `family_id`, returns fresh Access JWT + sets rotated cookie.
3. **Reuse Detection:** If a previously revoked token is replayed, server immediately revokes the **entire `family_id`** and forces re-login—neutralizing stolen refresh cookies.

---

## 2. Password Hashing & Credential Policy

- **Algorithm:** **Argon2id** (`argon2` npm package: `memoryCost: 65536`, `timeCost: 3`, `parallelism: 1`).
- **Password Rules:** Minimum 10 characters for `admin`/`superadmin`, minimum 8 characters for `customer`/`staff`; check against common password denylist.
- **Brute-Force Protection:** Redis rate limit per IP + per `(tenantId, email)` (`10 failed attempts / 15 min` → `429 RATE_LIMITED`).
- **Migrating Legacy Firebase Auth Users:**
  - Option A (Cleanest): Send forced one-time password reset email on first login attempt (`password_hash IS NULL` with `legacy_firebase_uid` set).
  - Option B (Seamless): Export Firebase modified-scrypt hashes via `firebase auth:export`, verify using `firebase-scrypt` on login, and transparently re-hash into Argon2id on first successful login.

---

## 3. Authentication Flows

### A. Sign Up & Email Verification
1. `POST /api/v1/auth/register` creates `users` row (`email_verified = false`) scoped to active `tenant_id` (or Master SaaS for new tenant signup).
2. Generates cryptographically random 32-byte token, stores SHA-256 hash in `verification_tokens(purpose='email_verify', expires_at=+24h)`, and enqueues verification email via BullMQ.
3. `POST /api/v1/auth/verify-email` validates token hash, marks `users.email_verified = true`, consumes token.

### B. Password Reset (OTP / Reset Link)
1. `POST /api/v1/auth/forgot-password` accepts `{ email }`. Always responds `200 { ok: true }` to prevent email enumeration.
2. Stores hashed 6-digit OTP or signed link token in `verification_tokens(purpose='password_reset', expires_at=+15m)` and sends via tenant/platform email provider.
3. `POST /api/v1/auth/reset-password` validates token, updates `password_hash`, marks token consumed, and revokes all active `refresh_tokens` for that user.

### C. Workspace Provisioning (Anti-Takeover Guard)
- If `POST /api/v1/workspaces/provision` receives an `adminEmail` that already exists in `users`:
  - **Unauthenticated caller:** MUST return `409 Conflict` (*"Account already exists. Please sign in first."*). Never overwrite an existing user's password or mint a session without verifying credentials.
  - **Authenticated caller:** Verifies `req.user.email === adminEmail`, creates the new workspace, and links access safely.

### D. Optional Google OAuth 2.0 (Self-Hosted)
- Standard OAuth 2.0 Authorization Code + PKCE flow via `/api/v1/auth/oauth/google` and `/api/v1/auth/oauth/google/callback` with signed `state` cookie bound to browser session and target tenant hostname.

### E. SuperAdmin Tenant Impersonation
- Only verified `superadmin` users on Master SaaS may call `POST /api/v1/auth/impersonate`.
- Mints a short-lived (`30m`) scoped token containing `impersonatedBy: superadmin.id` and `tenantId: targetTenant.id`.
- Every mutation performed while impersonating writes an audit trail entry with both `actor_id` and `impersonated_by`.
- UI renders the persistent `ImpersonateBar` banner with one-click exit.

---

## 4. Role-Based Access Control (RBAC) Matrix

| Capability | `superadmin` | `admin` | `staff` | `supplier` | `agent` | `customer` | Guest |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Manage All Tenants & SaaS Plans | Yes | No | No | No | No | No | No |
| Tenant Settings, Custom Domain, Billing | Yes | Own Tenant | `settings` flag | No | No | No | No |
| Payment Gateway Secrets (BYOPG) | Yes | Own Tenant | No | No | No | No | No |
| Tours CRUD | Yes | Own Tenant | `tours` / `canEditTours` | Own (`supplier_id`) | Read | Read Published | Read Published |
| Car Fleet & Rental Ops | Yes | Own Tenant | `carRental` flag | No | Read | Read Available | Read Available |
| Bookings Read/Write | Yes | Own Tenant | `bookings` / `canEditBookings` / `canDeleteBookings` | Own Products | Own Booked | Own Bookings | Create + Track by Ref+Email |
| Guide Dispatch & Check-In | Yes | Own Tenant | `canAssignGuides` | Own Bookings | No | No | No |
| Invoices, Payouts & Reports | Yes | Own Tenant | `finance` flag | Own Payouts | Own Statements | Own Invoices | No |
| Waivers (Templates / Sign / View) | All | All | View/Check | No | No | Sign + Own | Sign Public |
| Users & Staff Roles | All | Own Tenant | `userManagement` flag | No | No | Own Profile | No |

### Staff Permission Middleware (`src/server/middleware/rbac.ts`)
```typescript
export function requirePermission(permission: keyof StaffPermissions) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.user;
    if (!user) return res.status(401).json({ ok: false, error: { code: 'UNAUTHORIZED' } });
    if (user.role === 'superadmin' || user.role === 'admin') return next();
    if (user.role === 'staff' && user.permissions?.[permission] === true) return next();
    return res.status(403).json({ ok: false, error: { code: 'FORBIDDEN', message: `Missing permission: ${permission}` } });
  };
}
```

---

## 5. Multi-Tenant & Cross-Origin Security Checklist

- **Tenant Boundary Enforcement:** Every authenticated tenant route checks `req.user.role === 'superadmin' || req.user.tenantId === req.tenant.id`.
- **Cookie Isolation Across Custom Domains:** Because each tenant can run on its own custom domain (`tours.operator.com`), `tb_refresh` cookies are automatically scoped to the exact host (`Domain` attribute omitted = host-only cookie), eliminating cross-tenant session bleed.
- **Staff Account Auto-Merge:** When an admin pre-creates a staff/supplier/agent user by email, registration verifies email ownership before activating the pre-assigned role (never auto-merging unverified accounts).
- **HTTP Security Headers:** Helmet CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, HSTS (managed by Caddy), and strict JSON body sanitization against prototype pollution (`__proto__`, `constructor`, `prototype`).
