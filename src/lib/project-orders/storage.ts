import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { projectAttachmentBlobs } from "@/db/schema";
import {
  ALLOWED_UPLOAD_EXTENSIONS,
  ALLOWED_VIDEO_EXTENSIONS,
  MAX_FILE_SIZE_BYTES,
  MAX_VIDEO_SIZE_BYTES,
} from "./constants";

export interface ValidatedUpload {
  extension: string;
  safeName: string;
  mimeType: string;
  sizeBytes: number;
}

const MIME_BY_EXT: Record<string, string[]> = {
  ".pdf": ["application/pdf"],
  ".doc": ["application/msword", "application/octet-stream"],
  ".docx": [
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/zip",
    "application/octet-stream",
  ],
  ".xls": ["application/vnd.ms-excel", "application/octet-stream"],
  ".xlsx": [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/zip",
    "application/octet-stream",
  ],
  ".ppt": ["application/vnd.ms-powerpoint", "application/octet-stream"],
  ".pptx": [
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "application/zip",
    "application/octet-stream",
  ],
  ".txt": ["text/plain", "application/octet-stream"],
  ".zip": ["application/zip", "application/x-zip-compressed", "application/octet-stream"],
  ".png": ["image/png"],
  ".jpg": ["image/jpeg", "image/pjpeg"],
  ".jpeg": ["image/jpeg", "image/pjpeg"],
  ".webp": ["image/webp"],
  ".mp4": ["video/mp4"],
  ".webm": ["video/webm"],
};

const CANONICAL_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".doc": "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xls": "application/vnd.ms-excel",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain",
  ".zip": "application/zip",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

function sanitizeFileName(raw: string): string {
  const base = path.basename(raw).replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, "_").trim();
  return (base || "attachment").slice(0, 140);
}

function checkMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.length < 4) {
    return ext === ".txt";
  }
  switch (ext) {
    case ".pdf":
      return buf.subarray(0, 4).toString("ascii") === "%PDF";
    case ".png":
      return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    case ".jpg":
    case ".jpeg":
      return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    case ".webp":
      return (
        buf.length >= 12 &&
        buf.subarray(0, 4).toString("ascii") === "RIFF" &&
        buf.subarray(8, 12).toString("ascii") === "WEBP"
      );
    case ".zip":
    case ".docx":
    case ".xlsx":
    case ".pptx":
      return buf[0] === 0x50 && buf[1] === 0x4b; // PK
    case ".txt":
      // Reject binary NUL bytes in plain text files
      return !buf.subarray(0, Math.min(buf.length, 4096)).includes(0x00);
    default:
      return true;
  }
}

export function validateUploadFile(file: {
  name: string;
  type: string;
  size: number;
  buffer: Buffer;
}): { ok: true; data: ValidatedUpload } | { ok: false; error: string } {
  const safeName = sanitizeFileName(file.name);
  const ext = path.extname(safeName).toLowerCase();

  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext as (typeof ALLOWED_UPLOAD_EXTENSIONS)[number])) {
    return {
      ok: false,
      error: `Tipe file "${ext || "tanpa ekstensi"}" tidak diizinkan.`,
    };
  }

  const isVideo = ALLOWED_VIDEO_EXTENSIONS.includes(ext as (typeof ALLOWED_VIDEO_EXTENSIONS)[number]);
  const maxBytes = isVideo ? MAX_VIDEO_SIZE_BYTES : MAX_FILE_SIZE_BYTES;
  if (file.size <= 0 || file.buffer.length === 0) {
    return { ok: false, error: "File kosong tidak dapat diunggah." };
  }
  if (file.size > maxBytes || file.buffer.length > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return {
      ok: false,
      error: `Ukuran file "${safeName}" melebihi batas ${maxMb} MB.`,
    };
  }

  const providedMime = (file.type || "").split(";")[0].trim().toLowerCase();
  const allowedMimes = MIME_BY_EXT[ext] ?? [];
  if (providedMime && !allowedMimes.includes(providedMime)) {
    return {
      ok: false,
      error: `MIME type (${providedMime}) tidak sesuai dengan ekstensi ${ext}.`,
    };
  }

  if (!checkMagicBytes(ext, file.buffer)) {
    return {
      ok: false,
      error: `Konten file "${safeName}" tidak valid atau tidak sesuai dengan ekstensi ${ext}.`,
    };
  }

  return {
    ok: true,
    data: {
      extension: ext,
      safeName,
      mimeType: CANONICAL_MIME[ext] ?? "application/octet-stream",
      sizeBytes: file.buffer.length,
    },
  };
}

function resolveUploadRoot(): string {
  const custom = process.env.PROJECT_UPLOAD_DIR?.trim();
  if (custom) return path.resolve(custom);
  return path.join(process.cwd(), "data", "private-uploads");
}

function isDbFallbackOnly(): boolean {
  return process.env.PROJECT_UPLOAD_STORAGE?.trim().toLowerCase() === "db";
}

export async function savePrivateFile(
  scope: "staged" | "orders" | "messages",
  extension: string,
  buffer: Buffer,
): Promise<{ storageDriver: "fs" | "db"; storageKey: string }> {
  const safeExt = extension.startsWith(".") ? extension.toLowerCase() : `.${extension.toLowerCase()}`;
  const storageKey = `${scope}/${randomUUID()}${safeExt}`;

  if (!isDbFallbackOnly()) {
    try {
      const root = resolveUploadRoot();
      const targetPath = path.resolve(root, storageKey);
      if (!targetPath.startsWith(path.resolve(root) + path.sep)) {
        throw new Error("Invalid storage path");
      }
      await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
      await fs.promises.writeFile(targetPath, buffer);
      return { storageDriver: "fs", storageKey };
    } catch {
      // Serverless / read-only filesystem fallback -> store in DB blob table
    }
  }

  await db.insert(projectAttachmentBlobs).values({
    storageKey,
    dataBase64: buffer.toString("base64"),
    createdAt: Date.now(),
  });
  return { storageDriver: "db", storageKey };
}

export async function readPrivateFile(
  storageDriver: string,
  storageKey: string,
): Promise<Buffer | null> {
  if (storageDriver === "fs") {
    try {
      const root = resolveUploadRoot();
      const targetPath = path.resolve(root, storageKey);
      if (!targetPath.startsWith(path.resolve(root) + path.sep)) {
        return null;
      }
      return await fs.promises.readFile(targetPath);
    } catch {
      return null;
    }
  }

  if (storageDriver === "db") {
    try {
      const rows = await db
        .select()
        .from(projectAttachmentBlobs)
        .where(eq(projectAttachmentBlobs.storageKey, storageKey))
        .limit(1);
      const b64 = rows[0]?.dataBase64;
      return b64 ? Buffer.from(b64, "base64") : null;
    } catch {
      return null;
    }
  }

  return null;
}

export async function deletePrivateFile(
  storageDriver: string,
  storageKey: string,
): Promise<void> {
  if (storageDriver === "fs") {
    try {
      const root = resolveUploadRoot();
      const targetPath = path.resolve(root, storageKey);
      if (targetPath.startsWith(path.resolve(root) + path.sep)) {
        await fs.promises.unlink(targetPath);
      }
    } catch {
      // ignore missing file
    }
    return;
  }
  if (storageDriver === "db") {
    try {
      await db
        .delete(projectAttachmentBlobs)
        .where(eq(projectAttachmentBlobs.storageKey, storageKey));
    } catch {
      // ignore
    }
  }
}

function getSigningSecret(): string {
  const configured =
    process.env.ATTACHMENT_SIGNING_SECRET?.trim() ||
    process.env.ADMIN_TOKEN?.trim() ||
    process.env.ALLTOOLS_DB_AUTH_TOKEN?.trim();
  if (configured) return configured;
  // Ephemeral fallback per process in dev/test when no secret env var is set
  const g = globalThis as unknown as { __akAttachmentSecret?: string };
  if (!g.__akAttachmentSecret) {
    g.__akAttachmentSecret = `dev-ephemeral-${process.pid}-${Date.now()}`;
  }
  return g.__akAttachmentSecret;
}

function computeSignature(id: string, kind: "order" | "message", exp: string): string {
  return createHmac("sha256", getSigningSecret())
    .update(`${kind}:${id}:${exp}`)
    .digest("base64url");
}

export function signAttachmentUrl(
  id: string,
  kind: "order" | "message",
  ttlSeconds = 900,
): string {
  const exp = String(Math.floor(Date.now() / 1000) + ttlSeconds);
  const sig = computeSignature(id, kind, exp);
  return `/api/project-attachments/${encodeURIComponent(id)}/download?kind=${kind}&exp=${exp}&sig=${sig}`;
}

export function verifyAttachmentSignature(
  id: string,
  kind: "order" | "message",
  exp: string,
  sig: string,
): boolean {
  if (!id || !exp || !sig) return false;
  const expSec = Number.parseInt(exp, 10);
  if (!Number.isFinite(expSec) || expSec < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = computeSignature(id, kind, exp);
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
