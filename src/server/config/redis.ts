import { Redis } from "ioredis";
import { serverEnv } from "./env.js";

let redisClient: Redis | null = null;
const memoryCache = new Map<string, { value: string; expiresAt: number }>();

export function isRedisConfigured(): boolean {
  return Boolean(serverEnv.REDIS_URL);
}

export function getRedis(): Redis | null {
  if (!serverEnv.REDIS_URL) return null;
  if (redisClient) return redisClient;

  redisClient = new Redis(serverEnv.REDIS_URL, {
    maxRetriesPerRequest: 2,
    enableOfflineQueue: false,
    lazyConnect: true,
  });

  redisClient.on("error", (err) => {
    console.error("[Redis] Connection error:", err.message);
  });

  return redisClient;
}

export async function cacheGetJson<T>(key: string): Promise<T | null> {
  const client = getRedis();
  if (client) {
    try {
      const raw = await client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  }

  const mem = memoryCache.get(key);
  if (!mem) return null;
  if (Date.now() > mem.expiresAt) {
    memoryCache.delete(key);
    return null;
  }
  return JSON.parse(mem.value) as T;
}

export async function cacheSetJson(key: string, value: unknown, ttlSeconds = 300): Promise<void> {
  const serialized = JSON.stringify(value);
  const client = getRedis();
  if (client) {
    try {
      await client.set(key, serialized, "EX", ttlSeconds);
      return;
    } catch {
      // Fallback gracefully
    }
  }

  memoryCache.set(key, {
    value: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export async function cacheDel(key: string): Promise<void> {
  const client = getRedis();
  if (client) {
    try {
      await client.del(key);
    } catch {
      // Ignore
    }
  }
  memoryCache.delete(key);
}

export async function pingRedis(): Promise<{ ok: boolean; error?: string }> {
  const client = getRedis();
  if (!client) return { ok: false, error: "not_configured" };
  try {
    const pong = await client.ping();
    return { ok: pong === "PONG" };
  } catch (err: any) {
    return { ok: false, error: err?.message || "redis_error" };
  }
}
