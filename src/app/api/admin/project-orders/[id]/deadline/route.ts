import { NextRequest, NextResponse } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { updateOrderDeadline } from "@/lib/project-orders/service";
import { updateDeadlineSchema } from "@/lib/project-orders/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const access = await resolveOrderAccess(id, { preferStaff: true });
  if (!access || access.viewer.role === "customer" || !access.canUpdateStatus) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = updateDeadlineSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Deadline tidak valid." },
      { status: 400 },
    );
  }

  await updateOrderDeadline(
    id,
    { role: access.viewer.role, name: access.viewer.staffName },
    parsed.data,
  );
  return NextResponse.json({ ok: true });
}
