import { randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import {
  projectActivityLogs,
  projectOrderPayments,
  projectOrders,
  projectQuotations,
  type ProjectOrderPayment,
} from "@/db/schema";
import {
  createDokuPayment,
  dokuConfig,
  dokuConfigured,
  dokuSimulationAllowed,
  fetchDokuOrderStatus,
} from "@/lib/doku";
import { siteUrl } from "@/lib/email";
import { notifyAdmin } from "@/lib/notifications";
import { notifyClient } from "./notifications";
import { emitOrderEvent } from "./realtime";
import { formatRupiah } from "./validation";

export type PaymentStage = "dp" | "final" | "full";

export interface ProjectPaymentSummary {
  approvedBudgetIdr: number | null;
  totalPaidIdr: number;
  remainingIdr: number;
  suggestedDpIdr: number;
  payments: ProjectOrderPayment[];
}

function generateProjectInvoiceNo(): string {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  return `AKP-${ymd}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function listProjectOrderPayments(orderId: string): Promise<ProjectOrderPayment[]> {
  await ensureProjectOrderSchema();
  return db
    .select()
    .from(projectOrderPayments)
    .where(eq(projectOrderPayments.orderId, orderId))
    .orderBy(desc(projectOrderPayments.createdAt));
}

export async function getProjectOrderPaymentSummary(
  orderId: string,
  approvedBudgetIdr: number | null,
): Promise<ProjectPaymentSummary> {
  const payments = await listProjectOrderPayments(orderId);
  const totalPaidIdr = payments
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + p.amountIdr, 0);
  const budget = approvedBudgetIdr ?? 0;
  const remainingIdr = Math.max(0, budget - totalPaidIdr);
  const suggestedDpIdr = budget > 0 ? Math.max(50_000, Math.round(budget * 0.5)) : 0;
  return {
    approvedBudgetIdr,
    totalPaidIdr,
    remainingIdr,
    suggestedDpIdr: Math.min(suggestedDpIdr, remainingIdr),
    payments,
  };
}

export async function createProjectOrderPayment(input: {
  orderId: string;
  userId: number;
  stage: PaymentStage;
  customAmountIdr?: number;
}): Promise<
  | { ok: true; payment: ProjectOrderPayment; paymentUrl: string; simulated: boolean }
  | { ok: false; error: string; status: number }
> {
  await ensureProjectOrderSchema();

  const orderRows = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, input.orderId), isNull(projectOrders.deletedAt)))
    .limit(1);
  const order = orderRows[0];
  if (!order || order.userId !== input.userId) {
    return { ok: false, error: "Order tidak ditemukan.", status: 404 };
  }

  const approvedQuotations = await db
    .select()
    .from(projectQuotations)
    .where(and(eq(projectQuotations.orderId, order.id), eq(projectQuotations.status, "approved")))
    .orderBy(desc(projectQuotations.version))
    .limit(1);

  const quotation = approvedQuotations[0] ?? null;
  const targetBudget = order.approvedBudgetIdr ?? quotation?.totalAmountIdr ?? null;
  if (!targetBudget || targetBudget <= 0) {
    return {
      ok: false,
      error: "Penawaran resmi (quotation) harus disetujui terlebih dahulu sebelum pembayaran.",
      status: 400,
    };
  }

  const summary = await getProjectOrderPaymentSummary(order.id, targetBudget);
  if (summary.remainingIdr <= 0) {
    return { ok: false, error: "Tagihan proyek ini sudah lunas.", status: 409 };
  }

  let amountIdr = summary.remainingIdr;
  if (input.stage === "dp") {
    amountIdr = summary.totalPaidIdr === 0 ? summary.suggestedDpIdr : summary.remainingIdr;
  } else if (input.customAmountIdr && Number.isFinite(input.customAmountIdr)) {
    amountIdr = Math.min(summary.remainingIdr, Math.max(10_000, Math.round(input.customAmountIdr)));
  }

  if (amountIdr <= 0) {
    return { ok: false, error: "Nominal pembayaran tidak valid.", status: 400 };
  }

  const now = Date.now();
  const id = randomUUID();
  const invoiceNo = generateProjectInvoiceNo();
  const stageLabel =
    input.stage === "dp"
      ? "DP Proyek"
      : input.stage === "final"
        ? "Pelunasan Proyek"
        : "Pembayaran Penuh Proyek";

  const inserted = await db
    .insert(projectOrderPayments)
    .values({
      id,
      orderId: order.id,
      quotationId: quotation?.id ?? null,
      invoiceNo,
      stage: input.stage,
      amountIdr,
      status: "pending",
      provider: dokuConfigured() ? "doku" : "manual",
      paymentUrl: null,
      paidAt: null,
      providerPayload: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  const payment = inserted[0];

  const config = dokuConfig();
  const callbackUrl = `${siteUrl()}/dashboard/orders/${order.id}/invoice/${invoiceNo}`;

  if (config) {
    const res = await createDokuPayment(config, {
      invoiceNumber: invoiceNo,
      amount: amountIdr,
      customer: {
        name: order.contactName || order.contactEmail.split("@")[0] || "Customer",
        email: order.contactEmail,
      },
      lineItems: [
        {
          name: `${stageLabel} #${order.orderNumber} - ${order.projectName}`,
          price: amountIdr,
          quantity: 1,
        },
      ],
      callbackUrl,
    });
    if (res.ok && res.paymentUrl) {
      const updated = await db
        .update(projectOrderPayments)
        .set({ paymentUrl: res.paymentUrl, updatedAt: Date.now() })
        .where(eq(projectOrderPayments.id, payment.id))
        .returning();
      return {
        ok: true,
        payment: updated[0] ?? payment,
        paymentUrl: res.paymentUrl,
        simulated: false,
      };
    }
    await db
      .update(projectOrderPayments)
      .set({ status: "failed", updatedAt: Date.now() })
      .where(eq(projectOrderPayments.id, payment.id));
    return { ok: false, error: res.error ?? "Gagal membuat invoice DOKU.", status: 502 };
  }

  if (dokuSimulationAllowed()) {
    const simUrl = `/dashboard/orders/${order.id}/invoice/${invoiceNo}`;
    await db
      .update(projectOrderPayments)
      .set({ paymentUrl: simUrl, updatedAt: Date.now() })
      .where(eq(projectOrderPayments.id, payment.id));
    return {
      ok: true,
      payment: { ...payment, paymentUrl: simUrl },
      paymentUrl: simUrl,
      simulated: true,
    };
  }

  return {
    ok: false,
    error: "Gerbang pembayaran DOKU belum dikonfigurasi di produksi.",
    status: 503,
  };
}

export async function finalizeProjectPaymentIfPaid(
  payment: ProjectOrderPayment,
  rawPayload: string | null,
): Promise<{ alreadyPaid: boolean; paid: boolean }> {
  await ensureProjectOrderSchema();
  if (payment.status === "paid") return { alreadyPaid: true, paid: false };

  const now = Date.now();
  const updated = await db
    .update(projectOrderPayments)
    .set({
      status: "paid",
      paidAt: now,
      providerPayload: rawPayload,
      updatedAt: now,
    })
    .where(and(eq(projectOrderPayments.id, payment.id), eq(projectOrderPayments.status, "pending")))
    .returning();

  if (updated.length === 0) return { alreadyPaid: true, paid: false };

  const orderRows = await db
    .select()
    .from(projectOrders)
    .where(eq(projectOrders.id, payment.orderId))
    .limit(1);
  const order = orderRows[0];
  if (!order) return { alreadyPaid: false, paid: true };

  const allPaid = await db
    .select()
    .from(projectOrderPayments)
    .where(and(eq(projectOrderPayments.orderId, order.id), eq(projectOrderPayments.status, "paid")));
  const totalPaid = allPaid.reduce((acc, p) => acc + p.amountIdr, 0);
  const target = order.approvedBudgetIdr ?? payment.amountIdr;
  const nextPaymentStatus = totalPaid >= target ? "paid" : "dp_paid";

  await db
    .update(projectOrders)
    .set({
      paymentStatus: nextPaymentStatus,
      lastActivityAt: now,
      updatedAt: now,
    })
    .where(eq(projectOrders.id, order.id));

  await db.insert(projectActivityLogs).values({
    id: randomUUID(),
    orderId: order.id,
    eventType: "payment_paid",
    title: `Pembayaran ${payment.invoiceNo} lunas (${formatRupiah(payment.amountIdr)})`,
    detail: `Status pembayaran order kini: ${nextPaymentStatus === "paid" ? "Lunas" : "DP Diterima"}.`,
    actorRole: "system",
    actorName: "Pembayaran DOKU",
    visibility: "all",
    metadataJson: JSON.stringify({
      invoiceNo: payment.invoiceNo,
      amountIdr: payment.amountIdr,
      stage: payment.stage,
      paymentStatus: nextPaymentStatus,
    }),
    createdAt: now,
  });

  emitOrderEvent(order.id, {
    type: "order_updated",
    orderId: order.id,
    reason: "payment_paid",
    at: now,
  });

  await notifyAdmin({
    type: "project_payment_paid",
    severity: "success",
    title: `Pembayaran proyek masuk: ${payment.invoiceNo}`,
    body: `#${order.orderNumber} (${order.projectName}) — ${formatRupiah(payment.amountIdr)}`,
    link: `/admin/project-orders/${order.id}`,
  });

  await notifyClient({
    userId: order.userId,
    orderId: order.id,
    type: "payment_paid",
    title: `Pembayaran #${order.orderNumber} diterima`,
    body: `Invoice ${payment.invoiceNo} sebesar ${formatRupiah(payment.amountIdr)} telah terkonfirmasi (${nextPaymentStatus === "paid" ? "Lunas" : "DP Diterima"}).`,
    link: `/dashboard/orders/${order.id}/invoice/${payment.invoiceNo}`,
    idempotencyKey: `proj-pay-paid:${payment.invoiceNo}`,
    sendEmailCopy: true,
    recipientEmail: order.contactEmail,
  });

  return { alreadyPaid: false, paid: true };
}

export async function syncPendingProjectPayment(
  payment: ProjectOrderPayment,
): Promise<ProjectOrderPayment> {
  if (payment.status !== "pending") return payment;
  const config = dokuConfig();
  if (!config) return payment;
  const res = await fetchDokuOrderStatus(config, payment.invoiceNo, payment.amountIdr);
  if (res.status === "PAID") {
    await finalizeProjectPaymentIfPaid(payment, res.raw || null);
    const fresh = await db
      .select()
      .from(projectOrderPayments)
      .where(eq(projectOrderPayments.id, payment.id))
      .limit(1);
    return fresh[0] ?? payment;
  }
  if (res.status === "EXPIRED" || res.status === "FAILED") {
    const nextStatus = res.status === "EXPIRED" ? "expired" : "failed";
    const updated = await db
      .update(projectOrderPayments)
      .set({ status: nextStatus, providerPayload: res.raw || null, updatedAt: Date.now() })
      .where(and(eq(projectOrderPayments.id, payment.id), eq(projectOrderPayments.status, "pending")))
      .returning();
    return updated[0] ?? payment;
  }
  return payment;
}
