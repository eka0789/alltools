import { NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import { projectOrderPayments } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { dokuSimulationAllowed } from "@/lib/doku";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import {
  finalizeProjectPaymentIfPaid,
  syncPendingProjectPayment,
} from "@/lib/project-orders/payments";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; invoice: string }> },
) {
  const { id, invoice } = await params;
  const access = await resolveOrderAccess(id);
  if (!access) return Response.json({ error: "not-found" }, { status: 404 });

  await ensureProjectOrderSchema();
  const rows = await db
    .select()
    .from(projectOrderPayments)
    .where(and(eq(projectOrderPayments.orderId, id), eq(projectOrderPayments.invoiceNo, invoice)))
    .limit(1);
  if (!rows[0]) return Response.json({ error: "not-found" }, { status: 404 });

  const synced = await syncPendingProjectPayment(rows[0]);
  return Response.json({ ok: true, payment: synced });
}

export async function PUT(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; invoice: string }> },
) {
  if (!dokuSimulationAllowed()) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  const { id, invoice } = await params;
  const access = await resolveOrderAccess(id, { user, admin: null });
  if (!access) return Response.json({ error: "not-found" }, { status: 404 });

  await ensureProjectOrderSchema();
  const rows = await db
    .select()
    .from(projectOrderPayments)
    .where(and(eq(projectOrderPayments.orderId, id), eq(projectOrderPayments.invoiceNo, invoice)))
    .limit(1);
  const payment = rows[0];
  if (!payment) return Response.json({ error: "not-found" }, { status: 404 });

  const res = await finalizeProjectPaymentIfPaid(
    payment,
    JSON.stringify({ simulated: true, ts: Date.now() }),
  );
  return Response.json({ ok: true, ...res });
}
