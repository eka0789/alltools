import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import { projectOrderPayments, projectOrders } from "@/db/schema";
import { getSessionUser } from "@/lib/auth";
import { dokuSimulationAllowed } from "@/lib/doku";
import { syncPendingProjectPayment } from "@/lib/project-orders/payments";
import { formatRupiah } from "@/lib/project-orders/validation";
import { PrintInvoiceButton } from "@/app/account/invoice/[invoice]/print-button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Invoice Pembayaran Proyek",
  robots: { index: false },
};

const STAGE_LABEL: Record<string, string> = {
  dp: "DP / Uang Muka Proyek",
  final: "Pelunasan Proyek",
  full: "Pembayaran Penuh Proyek",
};

export default async function ProjectOrderInvoicePage({
  params,
}: {
  params: Promise<{ id: string; invoice: string }>;
}) {
  const { id, invoice } = await params;
  const user = await getSessionUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/dashboard/orders/${id}/invoice/${invoice}`)}`);
  }

  await ensureProjectOrderSchema();
  const orderRows = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, id), eq(projectOrders.userId, user.id)))
    .limit(1);
  const order = orderRows[0];
  if (!order) notFound();

  const payRows = await db
    .select()
    .from(projectOrderPayments)
    .where(and(eq(projectOrderPayments.orderId, order.id), eq(projectOrderPayments.invoiceNo, invoice)))
    .limit(1);
  if (!payRows[0]) notFound();

  const payment = await syncPendingProjectPayment(payRows[0]);
  const issuedDate = new Date(payment.paidAt ?? payment.createdAt).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 print:max-w-none print:p-0">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <Link
          href={`/dashboard/orders/${order.id}`}
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Detail Proyek
        </Link>
        <PrintInvoiceButton />
      </div>

      <article className="card p-8 print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6">
          <div>
            <p className="text-lg font-bold tracking-tight">AktifKoding</p>
            <p className="text-xs text-muted-foreground">
              Layanan Pengembangan Proyek · aktifkoding.biz.id
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Invoice Proyek
            </p>
            <p className="mt-0.5 font-mono text-sm font-semibold">{payment.invoiceNo}</p>
            <p className="mt-1 text-xs text-muted-foreground">Tanggal: {issuedDate}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-start justify-between gap-4 text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Ditagihkan kepada
            </p>
            <p className="mt-1 font-medium">{order.contactName}</p>
            <p className="text-xs text-muted-foreground">{order.contactEmail}</p>
            {order.companyName && (
              <p className="text-xs text-muted-foreground">{order.companyName}</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Status Pembayaran
            </p>
            <p
              className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                payment.status === "paid"
                  ? "bg-success/15 text-success"
                  : "bg-warning/15 text-warning"
              }`}
            >
              {payment.status === "paid" && <CheckCircle2 className="h-3.5 w-3.5" />}
              {payment.status === "paid" ? "LUNAS" : payment.status.toUpperCase()}
            </p>
          </div>
        </div>

        <table className="mt-8 w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted-foreground">
              <th className="py-2">Deskripsi</th>
              <th className="py-2 text-right">Nominal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            <tr>
              <td className="py-3.5">
                <p className="font-medium">
                  {STAGE_LABEL[payment.stage] ?? payment.stage} — #{order.orderNumber}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">{order.projectName}</p>
              </td>
              <td className="py-3.5 text-right font-mono">{formatRupiah(payment.amountIdr)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border">
              <td className="pt-4 font-semibold">Total Tagihan Invoice</td>
              <td className="pt-4 text-right font-mono text-base font-bold">
                {formatRupiah(payment.amountIdr)}
              </td>
            </tr>
          </tfoot>
        </table>

        <div className="mt-8 border-t border-border pt-4 text-xs text-muted-foreground">
          <p>
            Metode: {payment.provider === "doku" ? "DOKU Checkout" : "Simulasi / Manual"}
            {payment.status === "pending" && dokuSimulationAllowed()
              ? " (buka detail proyek untuk simulasi pelunasan di lingkungan dev)."
              : "."}
          </p>
          <p className="mt-1">
            Dokumen ini dibuat otomatis oleh sistem AktifKoding dan sah sebagai bukti pembayaran.
          </p>
        </div>
      </article>

      <div className="card mt-6 flex flex-wrap items-center justify-between gap-3 p-4 text-xs print:hidden">
        <span className="font-medium text-muted-foreground">
          Dokumen Legal Proyek #{order.orderNumber}
        </span>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/dashboard/orders/${order.id}/documents?type=spk`}
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            Unduh SPK &amp; NDA
          </Link>
          {order.status === "completed" && (
            <Link
              href={`/dashboard/orders/${order.id}/documents?type=bast`}
              className="btn-primary !px-3 !py-1.5 text-xs"
            >
              Unduh BAST (PDF)
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
