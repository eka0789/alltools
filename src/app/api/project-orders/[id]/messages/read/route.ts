import { NextRequest, NextResponse } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { markOrderMessagesRead } from "@/lib/project-orders/service";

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

  const count = await markOrderMessagesRead(id, access.viewer);
  return NextResponse.json({ ok: true, markedCount: count });
}
