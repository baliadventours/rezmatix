import crypto from "crypto";
import { promisify } from "util";
import { getEncryptionKeyBuffer } from "../config/env.js";

const scryptAsync = promisify(crypto.scrypt);
const SCRYPT_KEYLEN = 64;

/**
 * Generate a collision-resistant prefixed identifier (e.g., usr_..., ten_..., bkg_...)
 */
export function generateId(prefix: string): string {
  const ts = Date.now().toString(36).padStart(9, "0");
  const rand = crypto.randomBytes(8).toString("hex");
  return `${prefix}_${ts}${rand}`;
}

/**
 * Generate a human-readable unique booking reference (e.g., TB-2612-8F4A9C)
 */
export function generateBookingReference(): string {
  const now = new Date();
  const yy = String(now.getUTCFullYear()).slice(-2);
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TB-${yy}${mm}-${rand}`;
}

/**
 * Hash password using Node's native scrypt with a 16-byte random salt.
 * Output format: scrypt:<saltHex>:<derivedKeyHex>
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = (await scryptAsync(password, salt, SCRYPT_KEYLEN)) as Buffer;
  return `scrypt:${salt}:${derivedKey.toString("hex")}`;
}

/**
 * Constant-time verification of password against stored scrypt hash.
 */
export async function verifyPassword(password: string, storedHash: string | null | undefined): Promise<boolean> {
  if (!storedHash || !storedHash.startsWith("scrypt:")) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;

  const expected = Buffer.from(hashHex, "hex");
  const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
  if (expected.length !== derived.length) return false;
  return crypto.timingSafeEqual(expected, derived);
}

/**
 * Hash opaque tokens (refresh tokens, verification tokens, API keys) using SHA-256.
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Generate a cryptographically secure random URL-safe token.
 */
export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/**
 * Encrypt sensitive tenant secrets (payment gateway keys, SMTP creds) with AES-256-GCM.
 * Output format: v1:<ivHex>:<authTagHex>:<ciphertextHex>
 */
export function encryptSecretJson(payload: Record<string, unknown>): string {
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `v1:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

/**
 * Decrypt AES-256-GCM tenant secrets.
 */
export function decryptSecretJson<T = Record<string, unknown>>(ciphertext: string | null | undefined): T | null {
  if (!ciphertext) return null;
  const parts = ciphertext.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Unsupported encrypted secret format");
  }
  const [, ivHex, tagHex, dataHex] = parts;
  const key = getEncryptionKeyBuffer();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, "hex")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as T;
}
