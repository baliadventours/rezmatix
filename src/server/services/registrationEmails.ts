import { getMysqlDb } from "../config/db.js";
import { verificationTokens } from "../db/schema/index.js";
import { generateId, generateOpaqueToken, hashToken } from "./crypto.js";
import { sendVerificationEmail, sendWelcomeEmail } from "../../services/mailjetService.js";

const VERIFICATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export function resolveRequestOrigin(req: any): string {
  const configured = (process.env.APP_URL || process.env.VITE_APP_URL || "").trim().replace(/\/$/, "");
  const host = String(req?.headers?.host || "").trim();
  if (host) {
    const rawProto = String(req?.headers?.["x-forwarded-proto"] || "").split(",")[0].trim();
    const proto = rawProto || (host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
    return `${proto}://${host}`.replace(/\/$/, "");
  }
  return configured || "https://rezmatix.com";
}

export async function issueAndSendVerificationEmail(params: {
  userId?: string | null;
  email: string;
  origin?: string;
}): Promise<{ sent: boolean; error?: string }> {
  const emailLower = params.email.trim().toLowerCase();
  if (!emailLower) return { sent: false, error: "Missing email address." };

  try {
    const db = getMysqlDb();
    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + VERIFICATION_TOKEN_TTL_MS);

    await db.insert(verificationTokens).values({
      id: generateId("vtk"),
      userId: params.userId ?? null,
      email: emailLower,
      purpose: "email_verify",
      tokenHash,
      expiresAt,
    });

    const baseUrl = (params.origin || process.env.APP_URL || process.env.VITE_APP_URL || "https://rezmatix.com")
      .trim()
      .replace(/\/$/, "");
    const verificationLink = `${baseUrl}/verify-email?token=${encodeURIComponent(rawToken)}&email=${encodeURIComponent(emailLower)}`;

    const result = await sendVerificationEmail(emailLower, verificationLink);
    if ((result as any)?.skipped) {
      console.warn(`[Registration Email] Verification email skipped for ${emailLower}: ${(result as any)?.reason}`);
      return { sent: false, error: (result as any)?.reason || "Email provider disabled." };
    }
    return { sent: true };
  } catch (err: any) {
    console.error(`[Registration Email] Verification email failed for ${emailLower}:`, err?.message || err);
    return { sent: false, error: err?.message || "Failed to send verification email." };
  }
}

export async function sendOperatorWelcomeEmail(params: {
  email: string;
  name?: string | null;
}): Promise<{ sent: boolean; error?: string }> {
  const emailLower = params.email.trim().toLowerCase();
  if (!emailLower) return { sent: false, error: "Missing email address." };

  try {
    const displayName = (params.name || emailLower.split("@")[0] || "Operator").trim();
    const result = await sendWelcomeEmail(emailLower, displayName);
    if ((result as any)?.skipped) {
      console.warn(`[Registration Email] Welcome email skipped for ${emailLower}: ${(result as any)?.reason}`);
      return { sent: false, error: (result as any)?.reason || "Email provider disabled." };
    }
    return { sent: true };
  } catch (err: any) {
    console.error(`[Registration Email] Welcome email failed for ${emailLower}:`, err?.message || err);
    return { sent: false, error: err?.message || "Failed to send welcome email." };
  }
}
