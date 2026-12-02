import { randomBytes, randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import { projectOrderAttachments, projectStagedUploads } from "@/db/schema";
import { formatBytes, MAX_ORDER_ATTACHMENTS } from "@/lib/project-orders/constants";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import {
  deletePrivateFile,
  savePrivateFile,
  signAttachmentUrl,
  validateUploadFile,
} from "@/lib/project-orders/storage";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const rl = await rateLimitPersistent(`project-upload:${ip}`, 30, 10 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak upload. Coba lagi dalam ${rl.retryAfter} detik.` },
      { status: 429 },
    );
  }

  await ensureProjectOrderSchema();

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Payload upload multipart tidak valid." }, { status: 400 });
  }

  const fileEntry = formData.get("file");
  if (!(fileEntry instanceof File)) {
    return NextResponse.json({ error: "File lampiran tidak ditemukan." }, { status: 400 });
  }

  const category = String(formData.get("category") ?? "reference").slice(0, 40);
  const orderId = String(formData.get("orderId") ?? "").trim();

  const arrayBuffer = await fileEntry.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const check = validateUploadFile({
    name: fileEntry.name,
    type: fileEntry.type,
    size: fileEntry.size,
    buffer,
  });
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: 400 });
  }

  // Direct upload into an existing order (requires verified access)
  if (orderId && String(formData.get("mode") ?? "") === "direct") {
    const access = await resolveOrderAccess(orderId);
    if (!access) {
      return NextResponse.json({ error: "Akses order ditolak." }, { status: 403 });
    }
    const existingCount = await db
      .select({ n: sql<number>`count(*)` })
      .from(projectOrderAttachments)
      .where(eq(projectOrderAttachments.orderId, orderId));
    if (Number(existingCount[0]?.n ?? 0) >= MAX_ORDER_ATTACHMENTS) {
      return NextResponse.json(
        { error: `Maksimal ${MAX_ORDER_ATTACHMENTS} file per order.` },
        { status: 400 },
      );
    }

    const stored = await savePrivateFile("orders", check.data.extension, buffer);
    const id = randomUUID();
    const now = Date.now();
    await db.insert(projectOrderAttachments).values({
      id,
      orderId,
      uploadedByRole: access.viewer.role,
      uploadedById:
        access.viewer.role === "customer"
          ? String(access.viewer.userId)
          : access.viewer.staffName,
      category,
      originalName: check.data.safeName,
      mimeType: check.data.mimeType,
      sizeBytes: check.data.sizeBytes,
      storageDriver: stored.storageDriver,
      storageKey: stored.storageKey,
      createdAt: now,
    });

    return NextResponse.json(
      {
        id,
        category,
        originalName: check.data.safeName,
        mimeType: check.data.mimeType,
        sizeBytes: check.data.sizeBytes,
        sizeLabel: formatBytes(check.data.sizeBytes),
        downloadUrl: signAttachmentUrl(id, "order"),
      },
      { status: 201 },
    );
  }

  // Default: staged upload (used by order wizard before submit or chat composer before send)
  const scope = String(formData.get("scope") ?? "") === "message" ? "messages" : "staged";
  const stored = await savePrivateFile(scope, check.data.extension, buffer);
  const id = randomUUID();
  const uploadToken = randomBytes(24).toString("base64url");
  const now = Date.now();

  await db.insert(projectStagedUploads).values({
    id,
    uploadToken,
    category,
    originalName: check.data.safeName,
    mimeType: check.data.mimeType,
    sizeBytes: check.data.sizeBytes,
    storageDriver: stored.storageDriver,
    storageKey: stored.storageKey,
    claimedOrderId: null,
    expiresAt: now + 24 * 60 * 60 * 1000,
    createdAt: now,
  });

  return NextResponse.json(
    {
      id,
      uploadToken,
      category,
      originalName: check.data.safeName,
      mimeType: check.data.mimeType,
      sizeBytes: check.data.sizeBytes,
      sizeLabel: formatBytes(check.data.sizeBytes),
    },
    { status: 201 },
  );
}

export async function DELETE(req: NextRequest) {
  await ensureProjectOrderSchema();
  const sp = req.nextUrl.searchParams;
  const id = sp.get("id") ?? "";
  const token = sp.get("token") ?? "";
  if (!id || !token) {
    return NextResponse.json({ error: "Parameter tidak lengkap." }, { status: 400 });
  }

  const deleted = await db
    .delete(projectStagedUploads)
    .where(
      and(
        eq(projectStagedUploads.id, id),
        eq(projectStagedUploads.uploadToken, token),
        isNull(projectStagedUploads.claimedOrderId),
      ),
    )
    .returning();

  const row = deleted[0];
  if (row) {
    await deletePrivateFile(row.storageDriver, row.storageKey);
  }
  return NextResponse.json({ ok: true });
}
