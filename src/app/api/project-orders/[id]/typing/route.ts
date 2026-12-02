import { NextRequest, NextResponse } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { setTyping, touchPresence } from "@/lib/project-orders/realtime";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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

  let body: { typing?: boolean } = {};
  try {
    body = (await req.json()) as { typing?: boolean };
  } catch {
    body = {};
  }

  const actorKey =
    access.viewer.role === "customer"
      ? `customer:${access.viewer.userId}`
      : `staff:${access.viewer.staffName}`;
  const name =
    access.viewer.role === "customer" ? access.viewer.name : access.viewer.staffName;

  const online = touchPresence(id, actorKey, { name, role: access.viewer.role });
  if (typeof body.typing === "boolean") {
    setTyping(id, actorKey, { name, role: access.viewer.role, isTyping: body.typing });
  }

  return NextResponse.json({ ok: true, online });
}
