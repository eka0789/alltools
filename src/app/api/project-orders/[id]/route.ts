import { NextRequest, NextResponse } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { getProjectOrderDetail } from "@/lib/project-orders/service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const preferStaff = req.nextUrl.searchParams.get("view") === "staff";
  const access = await resolveOrderAccess(id, { preferStaff });
  if (!access) {
    return NextResponse.json({ error: "Order tidak ditemukan atau akses ditolak." }, { status: 403 });
  }
  const detail = await getProjectOrderDetail(id, access.viewer);
  if (!detail) {
    return NextResponse.json({ error: "Order tidak ditemukan." }, { status: 404 });
  }
  return NextResponse.json(detail, { headers: { "Cache-Control": "no-store" } });
}
