import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { getJwtAccessSecret, serverEnv } from "../config/env.js";
import { getMysqlDb } from "../config/db.js";
import { users, type StaffPermissionsMap } from "../db/schema/index.js";

export type UserRole = "superadmin" | "admin" | "staff" | "supplier" | "agent" | "customer";

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  tenantId: string | null;
  emailVerified: boolean;
  impersonatedBy?: string | null;
}

export interface AuthenticatedUser extends AuthTokenPayload {
  displayName: string;
  status: string;
  permissions?: StaffPermissionsMap | null;
  discountRate?: number | null;
  commissionRate?: number | null;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthenticatedUser | null;
    }
  }
}

export const REFRESH_COOKIE_NAME = "tb_refresh";
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export function signAccessToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, getJwtAccessSecret(), {
    algorithm: "HS256",
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
  });
}

export function verifyAccessToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, getJwtAccessSecret(), {
      algorithms: ["HS256"],
    }) as AuthTokenPayload;
    if (!decoded || !decoded.sub || !decoded.role) return null;
    return decoded;
  } catch {
    return null;
  }
}

export function setRefreshCookie(res: Response, rawRefreshToken: string): void {
  res.cookie(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    secure: serverEnv.cookieSecure,
    sameSite: serverEnv.cookieSecure ? "none" : "lax",
    path: "/api/v1/auth",
    maxAge: REFRESH_TOKEN_TTL_MS,
  });
}

export function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: serverEnv.cookieSecure,
    sameSite: serverEnv.cookieSecure ? "none" : "lax",
    path: "/api/v1/auth",
  });
}

/**
 * CSRF protection for cookie-authenticated endpoints (refresh / logout).
 * Verifies either Origin matches X-Forwarded-Host / Host OR a custom X-Requested-With header is present.
 */
export function verifyCookieCsrf(req: Request, res: Response, next: NextFunction) {
  const origin = req.headers.origin;
  const xRequestedWith = req.headers["x-requested-with"];
  const expectedHost = (
    (req.headers["x-forwarded-host"] as string | undefined) ||
    req.headers.host ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  if (xRequestedWith === "XMLHttpRequest" || xRequestedWith === "tripbone-spa") {
    return next();
  }

  if (origin) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      if (originHost === expectedHost) {
        return next();
      }
    } catch {
      // Invalid Origin header
    }
  }

  return res.status(403).json({
    ok: false,
    error: {
      code: "CSRF_CHECK_FAILED",
      message: "Cross-site cookie request rejected.",
    },
  });
}

async function hydrateAuthUser(token: string): Promise<AuthenticatedUser | null> {
  const claims = verifyAccessToken(token);
  if (!claims) return null;

  const db = getMysqlDb();
  const rows = await db.select().from(users).where(eq(users.id, claims.sub)).limit(1);
  const row = rows[0];
  if (!row || row.status === "suspended") return null;

  return {
    sub: row.id,
    email: row.email,
    role: row.role as UserRole,
    tenantId: claims.impersonatedBy ? claims.tenantId : row.tenantId,
    emailVerified: row.emailVerified,
    impersonatedBy: claims.impersonatedBy ?? null,
    displayName: row.displayName,
    status: row.status,
    permissions: row.permissionsJson ?? null,
    discountRate: row.discountRate ? Number(row.discountRate) : null,
    commissionRate: row.commissionRate ? Number(row.commissionRate) : null,
  };
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (header?.startsWith("Bearer ")) {
      const token = header.slice(7).trim();
      if (token) {
        req.authUser = await hydrateAuthUser(token);
      }
    }
  } catch {
    req.authUser = null;
  }
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Authentication token is required." },
      });
    }

    const token = header.slice(7).trim();
    const user = await hydrateAuthUser(token);
    if (!user) {
      return res.status(401).json({
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Invalid or expired authentication token." },
      });
    }

    req.authUser = user;
    return next();
  } catch (err) {
    console.error("[Auth] Failed to verify token:", err);
    return res.status(401).json({
      ok: false,
      error: { code: "UNAUTHORIZED", message: "Authentication verification failed." },
    });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.authUser;
    if (!user) {
      return res.status(401).json({
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Authentication required." },
      });
    }
    if (user.role === "superadmin" || allowedRoles.includes(user.role)) {
      return next();
    }
    return res.status(403).json({
      ok: false,
      error: { code: "FORBIDDEN", message: "Insufficient role privileges." },
    });
  };
}

export function requirePermission(permission: keyof StaffPermissionsMap) {
  return (req: Request, res: Response, next: NextFunction) => {
    const user = req.authUser;
    if (!user) {
      return res.status(401).json({
        ok: false,
        error: { code: "UNAUTHORIZED", message: "Authentication required." },
      });
    }
    if (user.role === "superadmin" || user.role === "admin") {
      return next();
    }
    if (user.role === "staff" && user.permissions?.[permission] === true) {
      return next();
    }
    return res.status(403).json({
      ok: false,
      error: { code: "FORBIDDEN", message: `Missing required permission: ${permission}` },
    });
  };
}

/**
 * Guarantees the authenticated non-superadmin user belongs to the resolved request tenant.
 */
export function requireTenantMatch(req: Request, res: Response, next: NextFunction) {
  const user = req.authUser;
  const tenant = req.tenant;
  if (!user) {
    return res.status(401).json({
      ok: false,
      error: { code: "UNAUTHORIZED", message: "Authentication required." },
    });
  }
  if (!tenant) {
    return res.status(404).json({
      ok: false,
      error: { code: "TENANT_NOT_FOUND", message: "Workspace not found." },
    });
  }
  if (user.role === "superadmin" || user.tenantId === tenant.id) {
    return next();
  }
  return res.status(403).json({
    ok: false,
    error: { code: "FORBIDDEN", message: "Cross-tenant access denied." },
  });
}
