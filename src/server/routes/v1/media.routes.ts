import { Router } from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { and, desc, eq } from "drizzle-orm";
import { getMysqlDb } from "../../config/db.js";
import { serverEnv } from "../../config/env.js";
import { mediaAssets } from "../../db/schema/index.js";
import { generateId } from "../../services/crypto.js";
import { requireAuth, requireRole, requireTenantMatch } from "../../middleware/auth.js";
import { requireTenantContext } from "../../middleware/tenantResolver.js";

const router = Router();

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/avif": ".avif",
  "image/gif": ".gif",
  "image/x-icon": ".ico",
  "image/svg+xml": ".svg",
  "application/pdf": ".pdf",
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
});

function detectMagicMime(buf: Buffer): string | null {
  if (buf.length < 4) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // WebP: RIFF .... WEBP
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  // GIF: GIF87a or GIF89a
  if (buf.length >= 6) {
    const hdr = buf.subarray(0, 6).toString("ascii");
    if (hdr === "GIF87a" || hdr === "GIF89a") {
      return "image/gif";
    }
  }
  // ICO: 00 00 01 00
  if (buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00) {
    return "image/x-icon";
  }
  // PDF: %PDF-
  if (buf.length >= 5 && buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return "application/pdf";
  }
  // AVIF: ISO BMFF ftyp box containing avif/avis
  if (buf.length >= 12 && buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "image/avif";
    }
  }
  // SVG text check
  const headText = buf.subarray(0, Math.min(buf.length, 512)).toString("utf8").trimStart();
  if (/^(<\?xml[\s\S]*?)?<svg[\s>]/i.test(headText)) {
    return "image/svg+xml";
  }
  return null;
}

function sanitizeSvgBuffer(buf: Buffer): Buffer {
  const cleaned = buf
    .toString("utf8")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|xlink:href)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, "");
  return Buffer.from(cleaned, "utf8");
}

export function getUploadRootDir(): string {
  return path.resolve(process.cwd(), serverEnv.UPLOAD_DIR || "./uploads");
}

function resolveConfinedPath(relativeStorageKey: string): string {
  const baseDir = getUploadRootDir();
  const normalizedKey = relativeStorageKey.replace(/^\/+/, "");
  const resolved = path.resolve(baseDir, normalizedKey);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error("Path traversal rejected.");
  }
  return resolved;
}

function sanitizeTenantDirSegment(tenantId: string): string {
  return tenantId.replace(/[^a-zA-Z0-9_-]/g, "");
}

/**
 * GET /api/v1/media
 * Lists uploaded media assets for the active tenant.
 */
router.get(
  "/",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff", "supplier"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(mediaAssets)
        .where(eq(mediaAssets.tenantId, req.tenant!.id))
        .orderBy(desc(mediaAssets.createdAt))
        .limit(200);

      return res.json({ ok: true, data: rows });
    } catch (err) {
      console.error("[Media] list error:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to load media library." },
      });
    }
  }
);

/**
 * POST /api/v1/media/upload
 * Accepts a validated image or PDF upload, verifies magic bytes, stores on VPS disk
 * inside UPLOAD_DIR/<tenantId|platform>/<uuid>.<ext>, and indexes tenant assets in `media_assets`.
 */
router.post(
  "/upload",
  requireAuth,
  requireRole("superadmin", "admin", "staff", "supplier"),
  upload.single("file"),
  async (req, res) => {
    try {
      const user = req.authUser!;
      const tenant = req.tenant ?? null;

      if (tenant) {
        if (user.role !== "superadmin" && user.tenantId !== tenant.id) {
          return res.status(403).json({
            ok: false,
            error: { code: "FORBIDDEN", message: "Cross-tenant upload denied." },
          });
        }
      } else if (user.role !== "superadmin") {
        return res.status(403).json({
          ok: false,
          error: { code: "FORBIDDEN", message: "Platform uploads require SuperAdmin privileges." },
        });
      }

      const file = req.file;
      if (!file || !file.buffer || file.buffer.length === 0) {
        return res.status(400).json({
          ok: false,
          error: { code: "VALIDATION_ERROR", message: "No file uploaded." },
        });
      }

      const detectedMime = detectMagicMime(file.buffer);
      if (!detectedMime || !ALLOWED_MIME_TO_EXT[detectedMime]) {
        return res.status(400).json({
          ok: false,
          error: {
            code: "UNSUPPORTED_FILE_TYPE",
            message: "Only JPEG, PNG, WebP, AVIF, GIF, ICO, SVG images and PDF documents are permitted.",
          },
        });
      }

      const finalBuffer =
        detectedMime === "image/svg+xml" ? sanitizeSvgBuffer(file.buffer) : file.buffer;

      const safeExt = ALLOWED_MIME_TO_EXT[detectedMime];
      const safeDir = tenant ? sanitizeTenantDirSegment(tenant.id) : "platform";
      if (!safeDir) {
        return res.status(400).json({
          ok: false,
          error: { code: "INVALID_TENANT", message: "Invalid upload directory." },
        });
      }

      const assetId = generateId("med");
      const filename = `${assetId}${safeExt}`;
      const storageKey = `${safeDir}/${filename}`;
      const absTarget = resolveConfinedPath(storageKey);

      await fs.mkdir(path.dirname(absTarget), { recursive: true });
      await fs.writeFile(absTarget, finalBuffer);

      const publicUrl = `/uploads/${storageKey}`;
      const cleanOriginalName = path
        .basename(file.originalname || filename)
        .replace(/[^\w.\-() ]+/g, "_")
        .slice(0, 200);

      if (tenant) {
        const db = getMysqlDb();
        await db.insert(mediaAssets).values({
          id: assetId,
          tenantId: tenant.id,
          uploadedBy: user.sub,
          originalName: cleanOriginalName,
          mimeType: detectedMime,
          sizeBytes: finalBuffer.length,
          storageKey,
          publicUrl,
        });

        const created = await db.select().from(mediaAssets).where(eq(mediaAssets.id, assetId)).limit(1);
        return res.status(201).json({
          ok: true,
          data: created[0],
        });
      }

      return res.status(201).json({
        ok: true,
        data: {
          id: assetId,
          tenantId: null,
          uploadedBy: user.sub,
          originalName: cleanOriginalName,
          mimeType: detectedMime,
          sizeBytes: finalBuffer.length,
          storageKey,
          publicUrl,
        },
      });
    } catch (err: any) {
      console.error("[Media] upload error:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "UPLOAD_FAILED", message: "Failed to store uploaded file." },
      });
    }
  }
);

/**
 * DELETE /api/v1/media/:id
 * Deletes a tenant-owned media file from disk and database.
 */
router.delete(
  "/:id",
  requireTenantContext,
  requireAuth,
  requireTenantMatch,
  requireRole("admin", "staff"),
  async (req, res) => {
    try {
      const db = getMysqlDb();
      const rows = await db
        .select()
        .from(mediaAssets)
        .where(and(eq(mediaAssets.id, req.params.id), eq(mediaAssets.tenantId, req.tenant!.id)))
        .limit(1);

      const asset = rows[0];
      if (!asset) {
        return res.status(404).json({
          ok: false,
          error: { code: "NOT_FOUND", message: "Media asset not found." },
        });
      }

      try {
        const absPath = resolveConfinedPath(asset.storageKey);
        await fs.unlink(absPath);
      } catch (fsErr: any) {
        if (fsErr?.code !== "ENOENT") {
          console.warn("[Media] Failed to unlink file:", fsErr?.message);
        }
      }

      await db
        .delete(mediaAssets)
        .where(and(eq(mediaAssets.id, asset.id), eq(mediaAssets.tenantId, req.tenant!.id)));

      return res.json({ ok: true, data: { deleted: true } });
    } catch (err) {
      console.error("[Media] delete error:", err);
      return res.status(500).json({
        ok: false,
        error: { code: "INTERNAL_ERROR", message: "Failed to delete media asset." },
      });
    }
  }
);

export default router;
