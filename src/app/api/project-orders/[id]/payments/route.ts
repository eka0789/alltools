import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import {
  createProjectOrderPayment,
  getProjectOrderPaymentSummary,
  type PaymentStage,
} from "@/lib/project-orders/payments";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const access = await resolveOrderAccess(id);
  if (!access) return Response.json({ error: "not-found" }, { status: 404 });

  const summary = await getProjectOrderPaymentSummary(id, access.order.approvedBudgetIdr);
  return Response.json({ ok: true, summary });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  if (!(await rateLimitPersistent(`proj-pay:${clientIp(req)}`, 15, 60_000)).ok) {
    return Response.json({ error: "rate-limited" }, { status: 429 });
  }

  const { id } = await params;
  let body: { stage?: string; customAmountIdr?: number } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    body = {};
  }

  const stage: PaymentStage =
    body.stage === "dp" || body.stage === "final" || body.stage === "full"
      ? body.stage
      : "dp";

  const result = await createProjectOrderPayment({
    orderId: id,
    userId: user.id,
    stage,
    customAmountIdr:
      typeof body.customAmountIdr === "number" ? body.customAmountIdr : undefined,
  });

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }
  return Response.json({
    ok: true,
    payment: result.payment,
    paymentUrl: result.paymentUrl,
    simulated: result.simulated,
  });
}
