import { NextRequest, NextResponse } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { listOrderMessages, sendOrderMessage } from "@/lib/project-orders/service";
import { sendMessageSchema } from "@/lib/project-orders/validation";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const sp = req.nextUrl.searchParams;
  const preferStaff = sp.get("view") === "staff";
  const access = await resolveOrderAccess(id, { preferStaff });
  if (!access) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const beforeParam = sp.get("before");
  const afterParam = sp.get("after");
  const limitParam = sp.get("limit");
  const before = beforeParam ? Number.parseInt(beforeParam, 10) : undefined;
  const after = afterParam ? Number.parseInt(afterParam, 10) : undefined;
  const limit = limitParam ? Number.parseInt(limitParam, 10) : 40;

  const data = await listOrderMessages(id, {
    before: Number.isFinite(before) ? before : undefined,
    after: Number.isFinite(after) ? after : undefined,
    limit: Number.isFinite(limit) ? limit : 40,
  });

  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const preferStaff = req.nextUrl.searchParams.get("view") === "staff";
  const access = await resolveOrderAccess(id, { preferStaff });
  if (!access) {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const actorKey =
    access.viewer.role === "customer"
      ? `user:${access.viewer.userId}`
      : `staff:${access.viewer.staffName}`;
  const rl = await rateLimitPersistent(
    `chat:${id}:${actorKey}:${clientIp(req)}`,
    30,
    60 * 1000,
  );
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Pengiriman pesan terlalu cepat. Tunggu ${rl.retryAfter} detik.` },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = sendMessageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Pesan tidak valid." },
      { status: 400 },
    );
  }

  const message = await sendOrderMessage(id, access.viewer, parsed.data);
  return NextResponse.json({ ok: true, message }, { status: 201 });
}
