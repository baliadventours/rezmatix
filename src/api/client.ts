import { QueryClient } from "@tanstack/react-query";

/**
 * Shared TanStack Query client replacing legacy Firestore onSnapshot() listeners.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function readInitialTenantSlug(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("tenant") || params.get("preview_tenant");
    if (fromQuery) return fromQuery.trim().toLowerCase();
    const isImpersonating = sessionStorage.getItem("tripbone_is_impersonating") === "true";
    if (isImpersonating) {
      const fromSession = sessionStorage.getItem("tripbone_impersonated_tenant_slug");
      if (fromSession) return fromSession.trim().toLowerCase();
    }
  } catch {
    // ignore storage/URL errors
  }
  return null;
}

// Keep Access JWT strictly in JavaScript memory (never localStorage or sessionStorage)
let inMemoryAccessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let activeApiTenantSlug: string | null = readInitialTenantSlug();

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setActiveApiTenantSlug(slug: string | null): void {
  activeApiTenantSlug = slug ? slug.trim().toLowerCase() : null;
}

export function getActiveApiTenantSlug(): string | null {
  return activeApiTenantSlug;
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch("/api/v1/auth/refresh", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "tripbone-spa",
        },
      });
      if (!res.ok) {
        inMemoryAccessToken = null;
        return null;
      }
      const body = (await res.json()) as ApiEnvelope<{ accessToken: string }>;
      const nextToken = body.data?.accessToken ?? null;
      inMemoryAccessToken = nextToken;
      return nextToken;
    } catch {
      inMemoryAccessToken = null;
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export interface ApiFetchOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  tenantSlug?: string;
  skipAuthRefresh?: boolean;
}

export async function apiRequest<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { body, tenantSlug, skipAuthRefresh, headers: extraHeaders, ...init } = options;

  const buildHeaders = (token: string | null): HeadersInit => {
    const h: Record<string, string> = {
      "X-Requested-With": "tripbone-spa",
      ...(extraHeaders as Record<string, string> | undefined),
    };
    if (body !== undefined && !(body instanceof FormData)) {
      h["Content-Type"] = "application/json";
    }
    if (token) {
      h["Authorization"] = `Bearer ${token}`;
    }
    const effectiveSlug =
      tenantSlug ?? (!path.startsWith("/api/v1/superadmin/") ? activeApiTenantSlug : null);
    if (effectiveSlug) {
      h["X-Tenant-Slug"] = effectiveSlug;
    }
    return h;
  };

  const serializeBody = (): BodyInit | undefined => {
    if (body === undefined) return undefined;
    if (body instanceof FormData) return body;
    return JSON.stringify(body);
  };

  let res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: buildHeaders(inMemoryAccessToken),
    body: serializeBody(),
  });

  if (res.status === 401 && !skipAuthRefresh && !path.startsWith("/api/v1/auth/")) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      res = await fetch(path, {
        ...init,
        credentials: "include",
        headers: buildHeaders(refreshed),
        body: serializeBody(),
      });
    }
  }

  const envelope = (await res.json().catch(() => ({}))) as ApiEnvelope<T>;
  if (!res.ok || !envelope.ok) {
    throw new ApiClientError(
      res.status,
      envelope.error?.code || "REQUEST_FAILED",
      envelope.error?.message || `HTTP ${res.status}`,
      envelope.error?.details
    );
  }

  return envelope.data as T;
}
