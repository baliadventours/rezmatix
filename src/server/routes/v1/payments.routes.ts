import { Router } from "express";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import {
  bookings,
  bookingLogs,
  paymentSettings,
  webhookLogs,
} from "../../db/schema/index.js";
import { decryptSecretJson, generateId } from "../../services/crypto.js";
import { PaymentGatewayRegistry } from "../../../services/payment/PaymentGatewayRegistry.js";
import type { GatewayConfig } from "../../../services/payment/types.js";
import {
  optionalAuth,
  requireAuth,
  requirePermission,
  requireRole,
  requireTenantMatch,
} from "../../middleware/auth.js";
import { requireTenantContext } from "../../middleware/tenantResolver.js";

const router = Router();

const createCheckoutSchema = z.object({
  bookingId: z.string().min(4).max(64),
  providerId: z.string().min(2).max(40),
  returnUrl: z.string().url().max(500).optional(),
  cancelUrl: z.string().url().max(500).optional(),
});

const testConnectionSchema = z.object({
  providerId: z.string().min(2).max(40),
  config: z
    .object({
      mode: z.enum(["sandbox", "live"]).default("sandbox"),
      enabled: z.boolean().default(true),
      apiKey: z.string().optional(),
      secretKey: z.string().optional(),
      publicKey: z.string().optional(),
      merchantId: z.string().optional(),
      profileId: z.string().optional(),
      webhookSecret: z.string().optional(),
      clientSecret: z.string().optional(),
      accountNumber: z.string().optional(),
      bankName: z.string().optional(),
      accountHolder: z.string().optional(),
      swiftCode: z.string().optional(),
      instructions: z.string().optional(),
    })
    .optional(),
});

const refundSchema = z.object({
  bookingId: z.string().min(4).max(64),
  amount: z.number().positive().optional(),
  reason: z.string().max(300).optional(),
});

function validateSafeRedirectUrl(rawUrl: string | undefined, fallbackUrl: string): string {
  if (!rawUrl) return fallbackUrl;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return fallbackUrl;
  } catch {
    return fallbackUrl;
  }
}

async function loadTenantGatewayConfig(
  tenantId: string,
  providerId: string
): Promise<GatewayConfig | null> {
  const db = getMysqlDb();
  const rows = await db
    .select()
    .from(paymentSettings)
    .where(eq(paymentSettings.tenantId, tenantId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const publicProviders = (row.publicConfigJson?.providers || {}) as Record<
    string,
    Record<string, unknown>
  >;
  const secretProviders = row.secretsEncrypted
    ? decryptSecretJson<Record<string, Record<string, unknown>>>(row.secretsEncrypted)
    : {};

  const normalizedId = providerId.toLowerCase();
  const pub = publicProviders[normalizedId] || {};
  const sec = secretProviders[normalizedId] || {};

  if (!pub.enabled && Object.keys(sec).length === 0) {
    return null;
  }

  return {
    providerId: normalizedId,
    mode: (pub.mode === "live" ? "live" : "sandbox") as "sandbox" | "live",
    enabled: Boolean(pub.enabled),
    publicKey: typeof pub.publicKey === "string" ? pub.publicKey : undefined,
    merchantId: typeof pub.merchantId === "string" ? pub.merchantId : undefined,
    bankName: typeof pub.bankName === "string" ? pub.bankName : undefined,
    accountNumber: typeof pub.accountNumber === "string" ? pub.accountNumber : undefined,
    accountHolder: typeof pub.accountHolder === "string" ? pub.accountHolder : undefined,
    swiftCode: typeof pub.swiftCode === "string" ? pub.swiftCode : undefined,
    instructions: typeof pub.instructions === "string" ? pub.instructions : undefined,
    apiKey: typeof sec.apiKey === "string" ? sec.apiKey : undefined,
    secretKey: typeof sec.secretKey === "string" ? sec.secretKey : undefined,
    webhookSecret: typeof sec.webhookSecret === "string" ? sec.webhookSecret : undefined,
    clientSecret: typeof sec.clientSecret === "string" ? sec.clientSecret : undefined,
    profileId: typeof sec.profileId === "string" ? sec.profileId : undefined,
  };
}

/**
 * POST /api/v1/payments/checkout
 * Authoritatively creates a payment gateway session from MySQL booking totals.
 */
router.post("/checkout", requireTenantContext, optionalAuth, async (req, res) => {
  try {
    const parsed = createCheckoutSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid checkout request.",
          details: parsed.error.flatten().fieldErrors,
        },
      });
    }

    const { bookingId, providerId } = parsed.data;
    const registry = PaymentGatewayRegistry.getInstance();
    if (!registry.hasGateway(providerId)) {
      return res.status(400).json({
        ok: false,
        error: { code: "UNSUPPORTED_PROVIDER", message: `Unsupported payment gateway: ${providerId}` },
      });
    }

    const db = getMysqlDb();
    const bookingRows = await db
      .select()
      .from(bookings)
      .where(and(eq(bookings.id, bookingId), eq(bookings.tenantId, req.tenant!.id)))
      .limit(1);

    const booking = bookingRows[0];
    if (!booking) {
      return res.status(404).json({
        ok: false,
        error: { code: "NOT_FOUND", message: "Booking not found." },
      });
    }

    if (booking.paymentStatus === "paid") {
      return res.status(409).json({
        ok: false,
        error: { code: "ALREADY_PAID", message: "Booking has already been paid." },
      });
    }

    const config = await loadTenantGatewayConfig(req.tenant!.id, providerId);
    if (!config || !config.enabled) {
      return res.status(400).json({
        ok: false,
        error: { code: "GATEWAY_DISABLED", message: `Payment method '${providerId}' is not enabled.` },
      });
    }

    const proto = req.protocol || "https";
    const host = (req.headers["x-forwarded-host"] as string) || req.headers.host || "localhost:3000";
    const baseOrigin = `${proto}://${host.split(",")[0].trim()}`;

    const returnUrl = validateSafeRedirectUrl(
      parsed.data.returnUrl,
      `${baseOrigin}/booking-success?ref=${encodeURIComponent(booking.bookingReference)}`
    );
    const cancelUrl = validateSafeRedirectUrl(
      parsed.data.cancelUrl,
      `${baseOrigin}/checkout?cancelled=1`
    );
    const webhookUrl = `${baseOrigin}/api/v1/payments/webhook/${encodeURIComponent(
      providerId.toLowerCase()
    )}/${encodeURIComponent(req.tenant!.id)}`;

    const gateway = registry.getGateway(providerId);
    const result = await gateway.createCheckout(
      {
        bookingId: booking.id,
        tourTitle: booking.tourTitle,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        customerPhone: booking.customerPhone,
        amount: Number(booking.totalAmount),
        currency: booking.currency,
        returnUrl,
        cancelUrl,
        webhookUrl,
        description: `Booking ${booking.bookingReference} - ${booking.tourTitle}`,
        metadata: {
          tenantId: req.tenant!.id,
          bookingReference: booking.bookingReference,
        },
      },
      config
    );

    if (!result.success) {
      return res.status(502).json({
        ok: false,
        error: {
          code: "CHECKOUT_FAILED",
          message: result.error || "Payment provider could not initialize checkout.",
        },
      });
    }

    await db
      .update(bookings)
      .set({
        paymentMethod: providerId.toLowerCase(),
        paymentId: result.transactionId || booking.paymentId,
      })
      .where(and(eq(bookings.id, booking.id), eq(bookings.tenantId, req.tenant!.id)));

    return res.json({
      ok: true,
      data: {
        transactionId: result.transactionId,
        checkoutUrl: result.checkoutUrl,
        qrCodeUrl: result.qrCodeUrl,
        clientSecret: result.clientSecret,
        actionRequired: result.actionRequired,
        instructions: result.instructions,
      },
    });
  } catch (err: any) {
    console.error("[Payments] checkout error:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "INTERNAL_ERROR", message: "Failed to initiate payment checkout." },
    });
  }
});

/**
 * POST /api/v1/payments/webhook/:provider/:tenantId
 * Verifies cryptographic webhook signature against encrypted tenant secrets and updates MySQL booking.
 */
router.post("/webhook/:provider/:tenantId", async (req, res) => {
  const providerId = String(req.params.provider || "").toLowerCase();
  const tenantId = String(req.params.tenantId || "");
  const db = getMysqlDb();

  try {
    const registry = PaymentGatewayRegistry.getInstance();
    if (!registry.hasGateway(providerId)) {
      return res.status(400).json({
        ok: false,
        error: { code: "UNSUPPORTED_PROVIDER", message: "Unknown payment provider." },
      });
    }

    const config = await loadTenantGatewayConfig(tenantId, providerId);
    if (!config) {
      return res.status(404).json({
        ok: false,
        error: { code: "GATEWAY_NOT_CONFIGURED", message: "Gateway configuration not found." },
      });
    }

    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (typeof v === "string") headers[k.toLowerCase()] = v;
      else if (Array.isArray(v)) headers[k.toLowerCase()] = v.join(",");
    }

    const rawBody =
      typeof (req as any).rawBody === "string"
        ? (req as any).rawBody
        : JSON.stringify(req.body || {});

    const gateway = registry.getGateway(providerId);
    const validation = await gateway.verifyWebhook(
      { rawBody, parsedBody: req.body, providerId },
      headers,
      config
    );

    await db.insert(webhookLogs).values({
      id: generateId("whk"),
      tenantId,
      source: providerId,
      eventType: validation.event || "unknown",
      statusCode: validation.isValid ? 200 : 401,
      signatureValid: validation.isValid,
      payloadJson: typeof req.body === "object" && req.body ? req.body : { raw: rawBody.slice(0, 500) },
      responseJson: {
        bookingId: validation.bookingId || null,
        status: validation.status || null,
        reason: validation.reason || null,
      },
    });

    if (!validation.isValid) {
      return res.status(401).json({
        ok: false,
        error: { code: "INVALID_SIGNATURE", message: validation.reason || "Invalid webhook signature." },
      });
    }

    if (validation.bookingId && validation.status) {
      await db.transaction(async (tx) => {
        const bRows = await tx
          .select()
          .from(bookings)
          .where(and(eq(bookings.id, validation.bookingId!), eq(bookings.tenantId, tenantId)))
          .limit(1);

        const booking = bRows[0];
        if (!booking) return;

        if (validation.status === "completed") {
          const paidAmt =
            validation.amount && validation.amount > 0
              ? validation.amount.toFixed(2)
              : booking.totalAmount;

          await tx
            .update(bookings)
            .set({
              paymentStatus: "paid",
              paidAmount: paidAmt,
              status: booking.status === "pending" ? "confirmed" : booking.status,
              paymentId: validation.transactionId || booking.paymentId,
            })
            .where(and(eq(bookings.id, booking.id), eq(bookings.tenantId, tenantId)));

          await tx.insert(bookingLogs).values({
            id: generateId("blog"),
            tenantId,
            bookingId: booking.id,
            type: "status_change",
            message: `Payment confirmed via ${providerId} webhook (tx: ${validation.transactionId || "n/a"}).`,
            actorName: `Webhook:${providerId}`,
          });
        } else if (validation.status === "refunded") {
          await tx
            .update(bookings)
            .set({ paymentStatus: "refunded", status: "cancelled" })
            .where(and(eq(bookings.id, booking.id), eq(bookings.tenantId, tenantId)));

          await tx.insert(bookingLogs).values({
            id: generateId("blog"),
            tenantId,
            bookingId: booking.id,
            type: "status_change",
            message: `Payment refunded via ${providerId} webhook.`,
            actorName: `Webhook:${providerId}`,
          });
        } else if (validation.status === "failed") {
          await tx
            .update(bookings)
            .set({ paymentStatus: "failed" })
            .where(and(eq(bookings.id, booking.id), eq(bookings.tenantId, tenantId)));
        }
      });
    }

    return res.json({ ok: true, data: { received: true } });
  } catch (err) {
    console.error("[Payments] webhook error:", err);
    return res.status(500).json({
      ok: false,
      error: { code: "WEBHOOK_ERROR", message: "Webhook processing failed." },
    });
  }
});

/**
 * POST /api/v1/payments/test-connection
 * Admin tests payment provider credentials (supplied or saved).
 */
router.post(
  "/test-connection",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("settings"),
  async (req, res) => {
    try {
      const parsed = testConnectionSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid test connection payload." },
        });
      }

      const { providerId, config: suppliedConfig } = parsed.data;
      const registry = PaymentGatewayRegistry.getInstance();
      if (!registry.hasGateway(providerId)) {
        return res.status(400).json({
          ok: false,
          error: { code: "UNSUPPORTED_PROVIDER", message: `Unknown payment provider: ${providerId}` },
        });
      }

      const savedConfig = await loadTenantGatewayConfig(req.tenant!.id, providerId);
      const mergedConfig: GatewayConfig = {
        ...(savedConfig || { providerId, mode: "sandbox", enabled: true }),
        ...(suppliedConfig || {}),
        providerId: providerId.toLowerCase(),
      };

      const gateway = registry.getGateway(providerId);
      const result = await gateway.testConnection(mergedConfig);
      return res.json({ ok: true, data: result });
    } catch (err: any) {
      console.error("[Payments] test-connection error:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "TEST_FAILED", message: "Gateway connection test failed." },
      });
    }
  }
);

/**
 * POST /api/v1/payments/refund
 * Admin initiates a gateway refund for a paid booking.
 */
router.post(
  "/refund",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  requirePermission("finance"),
  async (req, res) => {
    try {
      const parsed = refundSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "Invalid refund payload." },
        });
      }

      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(bookings)
        .where(and(eq(bookings.id, parsed.data.bookingId), eq(bookings.tenantId, req.tenant!.id)))
        .limit(1);

      const booking = rows[0];
      if (!booking) {
        return res.status(404).json({
          ok: false,
          error: { code: "NOT_FOUND", message: "Booking not found." },
        });
      }
      if (!booking.paymentId) {
        return res.status(400).json({
          ok: false,
          error: { code: "NO_TRANSACTION", message: "Booking has no recorded payment transaction ID." },
        });
      }

      const config = await loadTenantGatewayConfig(req.tenant!.id, booking.paymentMethod);
      if (!config) {
        return res.status(400).json({
          ok: false,
          error: { code: "GATEWAY_NOT_CONFIGURED", message: "Payment gateway is not configured." },
        });
      }

      const refundAmount = parsed.data.amount ?? Number(booking.paidAmount || booking.totalAmount);
      const gateway = PaymentGatewayRegistry.getInstance().getGateway(booking.paymentMethod);
      const result = await gateway.refund(booking.paymentId, refundAmount, config);

      if (!result.success) {
        return res.status(502).json({
          ok: false,
          error: { code: "REFUND_FAILED", message: result.error || "Refund failed at gateway." },
        });
      }

      await db
        .update(bookings)
        .set({ paymentStatus: "refunded", status: "cancelled" })
        .where(and(eq(bookings.id, booking.id), eq(bookings.tenantId, req.tenant!.id)));

      await db.insert(bookingLogs).values({
        id: generateId("blog"),
        tenantId: req.tenant!.id,
        bookingId: booking.id,
        type: "status_change",
        message: `Refunded ${refundAmount.toFixed(2)} ${booking.currency} (${parsed.data.reason || "Admin refund"}).`,
        actorId: req.authUser!.sub,
        actorName: req.authUser!.displayName,
      });

      return res.json({ ok: true, data: result });
    } catch (err) {
      console.error("[Payments] refund error:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to process refund." },
      });
    }
  }
);

export default router;
