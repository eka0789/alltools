import { NextRequest, NextResponse } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { assignDeveloper, unassignDeveloper } from "@/lib/project-orders/service";
import { assignDeveloperSchema } from "@/lib/project-orders/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const access = await resolveOrderAccess(id, { preferStaff: true });
  if (!access || access.viewer.role === "customer" || !access.canManage) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = assignDeveloperSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data penugasan tidak valid." },
      { status: 400 },
    );
  }

  await assignDeveloper(id, { name: access.viewer.staffName }, parsed.data);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const access = await resolveOrderAccess(id, { preferStaff: true });
  if (!access || access.viewer.role === "customer" || !access.canManage) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const devName = req.nextUrl.searchParams.get("developerName")?.trim();
  if (!devName) {
    return NextResponse.json({ error: "developerName wajib diisi." }, { status: 400 });
  }

  await unassignDeveloper(id, { name: access.viewer.staffName }, devName);
  return NextResponse.json({ ok: true });
}
