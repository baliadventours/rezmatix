import mysql from "mysql2/promise";
import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "../db/schema/index.js";
import { serverEnv } from "./env.js";

export type TripboneMysqlDb = MySql2Database<typeof schema>;

let poolInstance: mysql.Pool | null = null;
let dbInstance: TripboneMysqlDb | null = null;

export function isMysqlConfigured(): boolean {
  return Boolean(serverEnv.DATABASE_URL && serverEnv.DATABASE_URL.startsWith("mysql"));
}

function normalizeLocalMysqlUri(rawUri: string): string {
  try {
    const u = new URL(rawUri);
    const isLocalOrDocker = ["mysql", "127.0.0.1", "localhost"].includes(u.hostname);
    if (isLocalOrDocker && !u.searchParams.has("ssl") && !u.searchParams.has("allowPublicKeyRetrieval")) {
      u.searchParams.set("allowPublicKeyRetrieval", "true");
    }
    return u.toString();
  } catch {
    return rawUri;
  }
}

export function getMysqlPool(): mysql.Pool {
  if (poolInstance) return poolInstance;
  if (!serverEnv.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured. Set DATABASE_URL to connect to MySQL 8.0.");
  }

  poolInstance = mysql.createPool({
    uri: normalizeLocalMysqlUri(serverEnv.DATABASE_URL),
    waitForConnections: true,
    connectionLimit: 20,
    maxIdle: 10,
    idleTimeout: 60000,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    timezone: "Z",
    decimalNumbers: false,
  });

  return poolInstance;
}

export function getMysqlDb(): TripboneMysqlDb {
  if (dbInstance) return dbInstance;
  const pool = getMysqlPool();
  dbInstance = drizzle(pool, { schema, mode: "default" });
  return dbInstance;
}

export async function pingMysql(): Promise<{ ok: boolean; latencyMs?: number; error?: string }> {
  if (!isMysqlConfigured()) {
    return { ok: false, error: "not_configured" };
  }
  const start = Date.now();
  try {
    const pool = getMysqlPool();
    await pool.query("SELECT 1");
    return { ok: true, latencyMs: Date.now() - start };
  } catch (err: any) {
    return { ok: false, error: err?.code || "connection_error" };
  }
}

export async function closeMysqlPool(): Promise<void> {
  if (poolInstance) {
    await poolInstance.end();
    poolInstance = null;
    dbInstance = null;
  }
}
