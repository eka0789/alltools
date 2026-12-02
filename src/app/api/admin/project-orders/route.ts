import { NextRequest, NextResponse } from "next/server";
import { getAdminIdentity, roleCan } from "@/lib/admin";
import { listAdminProjectOrders } from "@/lib/project-orders/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "projects")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sp = req.nextUrl.searchParams;
  const result = await listAdminProjectOrders(identity, {
    status: sp.get("status") ?? "all",
    category: sp.get("category") ?? "all",
    priority: sp.get("priority") ?? "all",
    assignee: sp.get("assignee") ?? "all",
    q: sp.get("q") ?? "",
    sort: sp.get("sort") ?? "created_desc",
    dateFrom: sp.get("dateFrom") ? Number(sp.get("dateFrom")) : undefined,
    dateTo: sp.get("dateTo") ? Number(sp.get("dateTo")) : undefined,
    page: Number(sp.get("page") ?? "1") || 1,
    pageSize: Number(sp.get("pageSize") ?? "20") || 20,
  });

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
