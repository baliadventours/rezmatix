import crypto from "crypto";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  PRIMARY_DOMAIN: z.string().default("rezmatix.com"),
  APP_URL: z.string().optional(),
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),
  JWT_ACCESS_SECRET: z.string().optional(),
  ENCRYPTION_MASTER_KEY: z.string().optional(),
  COOKIE_SECURE: z.string().optional(),
  SEED_SUPERADMIN_EMAIL: z.string().email().optional(),
  SEED_SUPERADMIN_PASSWORD: z.string().min(10).optional(),
  STORAGE_DRIVER: z.enum(["local", "s3"]).default("local"),
  UPLOAD_DIR: z.string().default("./uploads"),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("[Config] Invalid environment variables:", parsed.error.flatten().fieldErrors);
}

const rawEnv = parsed.success ? parsed.data : envSchema.parse({});

// Ephemeral in-memory fallback secret for local dev when JWT_ACCESS_SECRET is unset
const ephemeralJwtSecret = crypto.randomBytes(32).toString("hex");
const ephemeralEncryptionKey = crypto.randomBytes(32).toString("hex");

export function getJwtAccessSecret(): string {
  if (rawEnv.JWT_ACCESS_SECRET && rawEnv.JWT_ACCESS_SECRET.length >= 32) {
    return rawEnv.JWT_ACCESS_SECRET;
  }
  if (rawEnv.ENCRYPTION_MASTER_KEY && /^[0-9a-fA-F]{64}$/.test(rawEnv.ENCRYPTION_MASTER_KEY)) {
    return crypto
      .createHmac("sha256", Buffer.from(rawEnv.ENCRYPTION_MASTER_KEY, "hex"))
      .update("tripbone-jwt-access-v1")
      .digest("hex");
  }
  if (rawEnv.NODE_ENV === "production") {
    throw new Error("JWT_ACCESS_SECRET (>= 32 chars) must be configured in production.");
  }
  return ephemeralJwtSecret;
}

export function getEncryptionKeyBuffer(): Buffer {
  const hex = rawEnv.ENCRYPTION_MASTER_KEY;
  if (hex && /^[0-9a-fA-F]{64}$/.test(hex)) {
    return Buffer.from(hex, "hex");
  }
  if (rawEnv.NODE_ENV === "production") {
    throw new Error("ENCRYPTION_MASTER_KEY (64 hex chars / 32 bytes) must be configured in production.");
  }
  return Buffer.from(ephemeralEncryptionKey, "hex");
}

export const serverEnv = {
  ...rawEnv,
  isProd: rawEnv.NODE_ENV === "production",
  cookieSecure:
    rawEnv.COOKIE_SECURE !== undefined
      ? rawEnv.COOKIE_SECURE === "true"
      : rawEnv.NODE_ENV === "production",
};
