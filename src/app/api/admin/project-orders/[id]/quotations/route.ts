import { NextRequest, NextResponse } from "next/server";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { createQuotation } from "@/lib/project-orders/service";
import { createQuotationSchema } from "@/lib/project-orders/validation";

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

  const parsed = createQuotationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data penawaran tidak valid." },
      { status: 400 },
    );
  }

  const created = await createQuotation(
    id,
    { role: access.viewer.role, name: access.viewer.staffName },
    parsed.data,
  );
  return NextResponse.json({ ok: true, quotation: created }, { status: 201 });
}
