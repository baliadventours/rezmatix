import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cookieParser from "cookie-parser";
import { isMysqlConfigured, pingMysql } from "../../config/db.js";
import { pingRedis } from "../../config/redis.js";
import { createRateLimiter } from "../../security.js";
import { tenantResolverMiddleware } from "../../middleware/tenantResolver.js";
import authRoutes from "./auth.routes.js";
import tenantsRoutes, { handleCaddyTlsAsk } from "./tenants.routes.js";
import toursRoutes from "./tours.routes.js";
import rentalsRoutes from "./rentals.routes.js";
import bookingsRoutes from "./bookings.routes.js";
import mediaRoutes, { getUploadRootDir } from "./media.routes.js";
import paymentsRoutes from "./payments.routes.js";
import operationsRoutes from "./operations.routes.js";
import cmsAndAdminRoutes from "./cmsAndAdmin.routes.js";
import { startBackgroundWorker } from "../../workers/queue.js";

function requireMysqlAvailable(_req: Request, res: Response, next: NextFunction) {
  if (!isMysqlConfigured()) {
    return res.status(503).json({
      ok: false,
      error: {
        code: "MYSQL_NOT_CONFIGURED",
        message:
          "MySQL backend is not connected in this environment. Configure DATABASE_URL to enable /api/v1 endpoints.",
      },
    });
  }
  return next();
}

export function registerV1Routes(app: Express): void {
  app.use(cookieParser());
  startBackgroundWorker();

  // Serve locally uploaded VPS media files safely (Caddy also serves /uploads in Docker)
  app.use(
    "/uploads",
    (_req, res, next) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      next();
    },
    express.static(getUploadRootDir(), {
      dotfiles: "deny",
      fallthrough: true,
      index: false,
    })
  );

  const authStrictLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 25,
    message: "Too many authentication attempts. Please try again in 15 minutes.",
    keyPrefix: "v1_auth",
  });

  const publicLookupLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: "Too many lookup requests. Please wait before retrying.",
    keyPrefix: "v1_public_lookup",
  });

  const mediaUploadLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 60,
    message: "Upload rate limit reached. Please wait before uploading more files.",
    keyPrefix: "v1_media_upload",
  });

  // Health probe for Docker / Caddy / VPS load balancers & frontend runtime auto-detection
  app.get("/api/v1/health", async (_req, res) => {
    const [mysqlStatus, redisStatus] = await Promise.all([pingMysql(), pingRedis()]);
    const healthy = mysqlStatus.ok || !isMysqlConfigured();
    res.status(healthy ? 200 : 503).json({
      ok: healthy,
      data: {
        status: healthy ? "ok" : "degraded",
        mysqlConfigured: isMysqlConfigured(),
        mysql: mysqlStatus,
        redis: redisStatus,
        timestamp: new Date().toISOString(),
      },
    });
  });

  // Caddy On-Demand TLS verification endpoint (never touches legacy /api/* routes)
  app.get("/api/internal/domains/tls-ask", requireMysqlAvailable, handleCaddyTlsAsk);

  // Brute-force & abuse protection on auth, lookups, and uploads
  app.use("/api/v1/auth/login", authStrictLimiter);
  app.use("/api/v1/auth/register", authStrictLimiter);
  app.use("/api/v1/bookings/track", publicLookupLimiter);
  app.use("/api/v1/coupons/validate", publicLookupLimiter);
  app.use("/api/v1/media/upload", mediaUploadLimiter);

  // Mount domain-scoped MySQL v1 routers
  app.use("/api/v1/auth", requireMysqlAvailable, tenantResolverMiddleware, authRoutes);
  app.use("/api/v1/tours", requireMysqlAvailable, tenantResolverMiddleware, toursRoutes);
  app.use("/api/v1/rentals", requireMysqlAvailable, tenantResolverMiddleware, rentalsRoutes);
  app.use("/api/v1/bookings", requireMysqlAvailable, tenantResolverMiddleware, bookingsRoutes);
  app.use("/api/v1/media", requireMysqlAvailable, tenantResolverMiddleware, mediaRoutes);
  app.use("/api/v1/payments", requireMysqlAvailable, tenantResolverMiddleware, paymentsRoutes);
  app.use("/api/v1", requireMysqlAvailable, tenantResolverMiddleware, operationsRoutes);
  app.use("/api/v1", requireMysqlAvailable, tenantResolverMiddleware, cmsAndAdminRoutes);
  app.use("/api/v1", requireMysqlAvailable, tenantResolverMiddleware, tenantsRoutes);
}
