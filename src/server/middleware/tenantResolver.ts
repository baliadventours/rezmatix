import type { Request, Response, NextFunction } from "express";
import { eq } from "drizzle-orm";
import { getMysqlDb, isMysqlConfigured } from "../config/db.js";
import { serverEnv } from "../config/env.js";
import { cacheGetJson, cacheSetJson, cacheDel } from "../config/redis.js";
import { tenants } from "../db/schema/index.js";

export interface ResolvedTenant {
  id: string;
  companyName: string;
  slug: string;
  customDomain: string | null;
  customDomainVerified: boolean;
  plan: string;
  billingInterval: string;
  status: string;
  trialEndsAt: string | null;
  primaryColor: string;
  secondaryColor: string;
  currency: string;
  language: string;
  timezone: string;
  logoUrl: string | null;
  faviconUrl: string | null;
}

declare global {
  namespace Express {
    interface Request {
      tenant?: ResolvedTenant | null;
      isMaster?: boolean;
      resolvedHost?: string;
    }
  }
}

function normalizeHost(rawHost: string | undefined): string {
  if (!rawHost) return "";
  return rawHost.split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
}

function isPlatformMasterHost(host: string): boolean {
  const primary = serverEnv.PRIMARY_DOMAIN.toLowerCase();
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host);
  return (
    !host ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    isIpv4 ||
    host === primary ||
    host === `www.${primary}` ||
    host === `app.${primary}` ||
    host === `docs.${primary}` ||
    host.endsWith(".run.app") ||
    host.endsWith(".ai.studio")
  );
}

export async function invalidateTenantHostCache(slug: string, customDomain?: string | null) {
  const primary = serverEnv.PRIMARY_DOMAIN.toLowerCase();
  await cacheDel(`tenant:slug:${slug.toLowerCase()}`);
  await cacheDel(`tenant:host:${slug.toLowerCase()}.${primary}`);
  if (customDomain) {
    await cacheDel(`tenant:host:${customDomain.toLowerCase()}`);
  }
}

export async function resolveTenantByHostOrSlug(
  host: string,
  explicitSlug?: string
): Promise<{ isMaster: boolean; tenant: ResolvedTenant | null }> {
  const normalizedHost = normalizeHost(host);
  const slugOverride = explicitSlug?.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");

  if (slugOverride) {
    const cacheKey = `tenant:slug:${slugOverride}`;
    const cached = await cacheGetJson<ResolvedTenant>(cacheKey);
    if (cached) return { isMaster: false, tenant: cached };
    if (!isMysqlConfigured()) return { isMaster: false, tenant: null };

    const db = getMysqlDb();
    const rows = await db
      .select()
      .from(tenants)
      .where(eq(tenants.slug, slugOverride))
      .limit(1);
    const t = rows[0];
    if (!t) return { isMaster: false, tenant: null };
    const resolved: ResolvedTenant = {
      id: t.id,
      companyName: t.companyName,
      slug: t.slug,
      customDomain: t.customDomain,
      customDomainVerified: t.customDomainVerified,
      plan: t.plan,
      billingInterval: t.billingInterval,
      status: t.status,
      trialEndsAt: t.trialEndsAt ? t.trialEndsAt.toISOString() : null,
      primaryColor: t.primaryColor,
      secondaryColor: t.secondaryColor,
      currency: t.currency,
      language: t.language,
      timezone: t.timezone,
      logoUrl: t.logoUrl,
      faviconUrl: t.faviconUrl,
    };
    await cacheSetJson(cacheKey, resolved, 300);
    return { isMaster: false, tenant: resolved };
  }

  if (isPlatformMasterHost(normalizedHost)) {
    return { isMaster: true, tenant: null };
  }

  const hostCacheKey = `tenant:host:${normalizedHost}`;
  const cachedHost = await cacheGetJson<ResolvedTenant>(hostCacheKey);
  if (cachedHost) return { isMaster: false, tenant: cachedHost };
  if (!isMysqlConfigured()) return { isMaster: true, tenant: null };

  const db = getMysqlDb();
  const primary = serverEnv.PRIMARY_DOMAIN.toLowerCase();
  let matchedRow: typeof tenants.$inferSelect | undefined;

  if (normalizedHost.endsWith(`.${primary}`)) {
    const sub = normalizedHost.slice(0, -(primary.length + 1));
    if (sub && !sub.includes(".")) {
      const rows = await db.select().from(tenants).where(eq(tenants.slug, sub)).limit(1);
      matchedRow = rows[0];
    }
  } else {
    const rows = await db
      .select()
      .from(tenants)
      .where(eq(tenants.customDomain, normalizedHost))
      .limit(1);
    matchedRow = rows[0];
  }

  if (!matchedRow) {
    return { isMaster: false, tenant: null };
  }

  const resolved: ResolvedTenant = {
    id: matchedRow.id,
    companyName: matchedRow.companyName,
    slug: matchedRow.slug,
    customDomain: matchedRow.customDomain,
    customDomainVerified: matchedRow.customDomainVerified,
    plan: matchedRow.plan,
    billingInterval: matchedRow.billingInterval,
    status: matchedRow.status,
    trialEndsAt: matchedRow.trialEndsAt ? matchedRow.trialEndsAt.toISOString() : null,
    primaryColor: matchedRow.primaryColor,
    secondaryColor: matchedRow.secondaryColor,
    currency: matchedRow.currency,
    language: matchedRow.language,
    timezone: matchedRow.timezone,
    logoUrl: matchedRow.logoUrl,
    faviconUrl: matchedRow.faviconUrl,
  };

  await cacheSetJson(hostCacheKey, resolved, 300);
  return { isMaster: false, tenant: resolved };
}

export async function tenantResolverMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const rawHost =
      (req.headers["x-forwarded-host"] as string | undefined) || req.headers.host || "";
    const slugHeader =
      (req.headers["x-tenant-slug"] as string | undefined) ||
      (typeof req.query.tenant === "string" ? req.query.tenant : undefined);

    req.resolvedHost = normalizeHost(rawHost);
    const { isMaster, tenant } = await resolveTenantByHostOrSlug(rawHost, slugHeader);
    req.isMaster = isMaster;
    req.tenant = tenant;
    next();
  } catch (err) {
    console.error("[TenantResolver] Failed to resolve tenant:", err);
    req.isMaster = true;
    req.tenant = null;
    next();
  }
}

export function requireTenantContext(req: Request, res: Response, next: NextFunction) {
  if (!req.tenant) {
    return res.status(404).json({
      ok: false,
      error: {
        code: "TENANT_NOT_FOUND",
        message: "Active travel workspace could not be resolved for this host.",
      },
    });
  }
  return next();
}
