import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  markAllUserNotificationsRead,
  markUserNotificationRead,
} from "@/lib/project-orders/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { id?: string; all?: boolean } = {};
  try {
    body = (await req.json()) as { id?: string; all?: boolean };
  } catch {
    body = {};
  }

  if (body.all) {
    const count = await markAllUserNotificationsRead(user.id);
    return NextResponse.json({ ok: true, count });
  }
  if (body.id) {
    const ok = await markUserNotificationRead(user.id, body.id);
    return NextResponse.json({ ok });
  }
  return NextResponse.json({ error: "Parameter id atau all wajib diisi." }, { status: 400 });
}
