import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getUnreadUserNotificationCount,
  listUserNotifications,
} from "@/lib/project-orders/notifications";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const limit = Number(sp.get("limit") ?? "20") || 20;
  const offset = Number(sp.get("offset") ?? "0") || 0;

  const [items, unreadCount] = await Promise.all([
    listUserNotifications(user.id, { limit, offset }),
    getUnreadUserNotificationCount(user.id),
  ]);

  return NextResponse.json(
    { items, unreadCount },
    { headers: { "Cache-Control": "no-store" } },
  );
}
