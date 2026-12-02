import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import { projectMessageAttachments, projectOrderAttachments } from "@/db/schema";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { readPrivateFile, verifyAttachmentSignature } from "@/lib/project-orders/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  await ensureProjectOrderSchema();
  const { id } = await context.params;
  const sp = req.nextUrl.searchParams;
  const kind = sp.get("kind") === "message" ? "message" : "order";
  const exp = sp.get("exp") ?? "";
  const sig = sp.get("sig") ?? "";

  if (!verifyAttachmentSignature(id, kind, exp, sig)) {
    return NextResponse.json(
      { error: "Tautan unduhan tidak valid atau sudah kedaluwarsa." },
      { status: 403 },
    );
  }

  let row:
    | {
        orderId: string;
        originalName: string;
        mimeType: string;
        storageDriver: string;
        storageKey: string;
      }
    | undefined;

  if (kind === "order") {
    const rows = await db
      .select()
      .from(projectOrderAttachments)
      .where(eq(projectOrderAttachments.id, id))
      .limit(1);
    row = rows[0];
  } else {
    const rows = await db
      .select()
      .from(projectMessageAttachments)
      .where(eq(projectMessageAttachments.id, id))
      .limit(1);
    row = rows[0];
  }

  if (!row) {
    return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
  }

  const access = await resolveOrderAccess(row.orderId);
  if (!access) {
    return NextResponse.json({ error: "Akses file ditolak." }, { status: 403 });
  }

  const bytes = await readPrivateFile(row.storageDriver, row.storageKey);
  if (!bytes) {
    return NextResponse.json({ error: "Isi file tidak tersedia." }, { status: 404 });
  }

  const isInlineImage =
    row.mimeType.startsWith("image/") && sp.get("disposition") !== "attachment";
  const safeFilename = row.originalName.replace(/["\\\r\n]/g, "_");

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": row.mimeType,
      "Content-Length": String(bytes.length),
      "Content-Disposition": `${isInlineImage ? "inline" : "attachment"}; filename="${safeFilename}"`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'",
    },
  });
}
