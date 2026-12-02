import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { respondToQuotation } from "@/lib/project-orders/service";
import { respondQuotationSchema } from "@/lib/project-orders/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; quotationId: string }> },
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  const { id, quotationId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = respondQuotationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Respons penawaran tidak valid." },
      { status: 400 },
    );
  }

  try {
    await respondToQuotation(id, quotationId, user.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "not-found") {
      return NextResponse.json({ error: "Penawaran tidak ditemukan." }, { status: 404 });
    }
    if (msg === "quotation-not-actionable") {
      return NextResponse.json(
        { error: "Penawaran ini sudah direspons atau tidak lagi aktif." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Gagal memproses respons penawaran." }, { status: 500 });
  }
}
