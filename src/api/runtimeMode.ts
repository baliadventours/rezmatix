/**
 * Detects whether the self-hosted MySQL + VPS `/api/v1/*` backend is active.
 * - If `VITE_API_BACKEND=mysql` is set at build time, returns `true` immediately without Firebase.
 * - If `VITE_API_BACKEND=firebase` is set, returns `false`.
 * - Otherwise probes `/api/v1/health` once per page session and caches the result.
 */
let cachedBackendMode: Promise<"mysql" | "firebase"> | null = null;

export function detectBackendMode(): Promise<"mysql" | "firebase"> {
  if (cachedBackendMode) return cachedBackendMode;

  const explicit = (import.meta as any).env?.VITE_API_BACKEND as string | undefined;
  if (explicit === "mysql") {
    cachedBackendMode = Promise.resolve("mysql");
    return cachedBackendMode;
  }
  if (explicit === "firebase") {
    cachedBackendMode = Promise.resolve("firebase");
    return cachedBackendMode;
  }

  cachedBackendMode = (async () => {
    try {
      const res = await fetch("/api/v1/health", {
        method: "GET",
        headers: { "X-Requested-With": "tripbone-spa" },
        credentials: "include",
      });
      if (!res.ok) return "firebase";
      const body = await res.json().catch(() => null);
      if (body?.data?.mysqlConfigured === true && body?.data?.mysql?.ok === true) {
        return "mysql";
      }
      return "firebase";
    } catch {
      return "firebase";
    }
  })();

  return cachedBackendMode;
}

export function resetBackendModeCache(): void {
  cachedBackendMode = null;
}
