"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  Loader2,
  Sparkles,
} from "lucide-react";
import { formatRupiah } from "@/lib/project-orders/validation";
import type { ProjectOrderPayment } from "@/db/schema";

interface PaymentPanelProps {
  orderId: string;
  approvedBudgetIdr: number | null;
  totalPaidIdr: number;
  remainingIdr: number;
  suggestedDpIdr: number;
  payments: ProjectOrderPayment[];
  isCustomer: boolean;
  simulatedAllowed?: boolean;
}

const STAGE_LABEL: Record<string, string> = {
  dp: "DP / Uang Muka",
  final: "Pelunasan",
  full: "Pembayaran Penuh",
};

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  paid: { label: "Lunas", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" },
  pending: { label: "Menunggu Bayar", cls: "border-amber-500/30 bg-amber-500/10 text-amber-400" },
  expired: { label: "Kedaluwarsa", cls: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400" },
  failed: { label: "Gagal", cls: "border-rose-500/30 bg-rose-500/10 text-rose-400" },
};

export function PaymentPanel({
  orderId,
  approvedBudgetIdr,
  totalPaidIdr,
  remainingIdr,
  suggestedDpIdr,
  payments,
  isCustomer,
  simulatedAllowed = false,
}: PaymentPanelProps) {
  const router = useRouter();
  const [busyStage, setBusyStage] = useState<string | null>(null);
  const [simulatingInvoice, setSimulatingInvoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!approvedBudgetIdr || approvedBudgetIdr <= 0) {
    return null;
  }

  async function startPayment(stage: "dp" | "final" | "full") {
    setBusyStage(stage);
    setError(null);
    try {
      const res = await fetch(`/api/project-orders/${encodeURIComponent(orderId)}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal membuat link pembayaran.");
        return;
      }
      if (data.paymentUrl && !data.simulated && /^https?:\/\//i.test(data.paymentUrl)) {
        window.location.href = data.paymentUrl;
        return;
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setBusyStage(null);
    }
  }

  async function simulatePaid(invoiceNo: string) {
    setSimulatingInvoice(invoiceNo);
    setError(null);
    try {
      const res = await fetch(
        `/api/project-orders/${encodeURIComponent(orderId)}/payments/${encodeURIComponent(invoiceNo)}`,
        { method: "PUT" },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Simulasi pembayaran gagal.");
        return;
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setSimulatingInvoice(null);
    }
  }

  const paidPct = Math.min(100, Math.round((totalPaidIdr / approvedBudgetIdr) * 100));

  return (
    <section id="payments" className="card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <CreditCard className="h-4 w-4 text-accent" />
          Pembayaran &amp; Invoice Proyek (DOKU)
        </h2>
        <span className="font-mono text-xs font-semibold text-accent">{paidPct}% Terbayar</span>
      </div>

      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-background/60 p-3">
          <p className="text-muted-foreground">Total Disetujui</p>
          <p className="mt-1 font-mono text-base font-bold">{formatRupiah(approvedBudgetIdr)}</p>
        </div>
        <div className="rounded-xl border border-border bg-background/60 p-3">
          <p className="text-muted-foreground">Sudah Dibayar</p>
          <p className="mt-1 font-mono text-base font-bold text-emerald-400">
            {formatRupiah(totalPaidIdr)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/60 p-3">
          <p className="text-muted-foreground">Sisa Tagihan</p>
          <p className="mt-1 font-mono text-base font-bold text-amber-400">
            {formatRupiah(remainingIdr)}
          </p>
        </div>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-emerald-500 transition-all"
          style={{ width: `${paidPct}%` }}
        />
      </div>

      {isCustomer && remainingIdr > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {totalPaidIdr === 0 && suggestedDpIdr < remainingIdr && (
            <button
              type="button"
              disabled={busyStage !== null}
              onClick={() => void startPayment("dp")}
              className="btn-primary text-xs"
            >
              {busyStage === "dp" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CreditCard className="h-3.5 w-3.5" />
              )}
              Bayar DP 50% ({formatRupiah(suggestedDpIdr)})
            </button>
          )}
          <button
            type="button"
            disabled={busyStage !== null}
            onClick={() => void startPayment(totalPaidIdr > 0 ? "final" : "full")}
            className={totalPaidIdr === 0 ? "btn-secondary text-xs" : "btn-primary text-xs"}
          >
            {busyStage === "final" || busyStage === "full" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            {totalPaidIdr > 0
              ? `Bayar Pelunasan (${formatRupiah(remainingIdr)})`
              : `Bayar Lunas (${formatRupiah(remainingIdr)})`}
          </button>
          <span className="text-[11px] text-muted-foreground">
            QRIS, Virtual Account, e-Wallet via DOKU
          </span>
        </div>
      )}

      {error && <p className="text-xs text-rose-400">{error}</p>}

      {payments.length > 0 && (
        <div className="space-y-2 border-t border-border pt-4">
          <p className="text-xs font-semibold text-muted-foreground">Riwayat Invoice Proyek</p>
          <ul className="space-y-2 text-xs">
            {payments.map((p) => {
              const badge = STATUS_BADGE[p.status] ?? STATUS_BADGE.pending;
              return (
                <li
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/60 px-3 py-2.5"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="font-mono font-semibold text-foreground">{p.invoiceNo}</code>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="text-muted-foreground">{STAGE_LABEL[p.stage] ?? p.stage}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Nominal: <strong className="font-mono text-foreground">{formatRupiah(p.amountIdr)}</strong>
                      {" · "}
                      {new Date(p.createdAt).toLocaleDateString("id-ID")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {p.status === "pending" && p.paymentUrl && /^https?:\/\//i.test(p.paymentUrl) && isCustomer && (
                      <a
                        href={p.paymentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary !px-2.5 !py-1 text-[11px]"
                      >
                        Lanjutkan Bayar
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {p.status === "pending" && simulatedAllowed && isCustomer && (
                      <button
                        type="button"
                        disabled={simulatingInvoice === p.invoiceNo}
                        onClick={() => void simulatePaid(p.invoiceNo)}
                        className="btn-secondary !px-2.5 !py-1 text-[11px]"
                      >
                        {simulatingInvoice === p.invoiceNo ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Sparkles className="h-3 w-3 text-accent" />
                        )}
                        Bayar (Simulasi)
                      </button>
                    )}
                    {isCustomer && (
                      <Link
                        href={`/dashboard/orders/${orderId}/invoice/${p.invoiceNo}`}
                        className="btn-secondary !px-2.5 !py-1 text-[11px]"
                      >
                        <FileText className="h-3 w-3" />
                        Invoice / PDF
                      </Link>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
