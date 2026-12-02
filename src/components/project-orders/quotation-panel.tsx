"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, FileCheck, Loader2, RefreshCw, XCircle } from "lucide-react";
import { formatRupiah } from "@/lib/project-orders/validation";
import { QuotationStatusBadge } from "./status-badge";

export interface QuotationView {
  id: string;
  version: number;
  status: string;
  totalAmountIdr: number;
  estimatedDuration: string;
  scopeOfWork: string;
  deliverables: string;
  revisionCount: number;
  paymentTerms: string;
  additionalNotes: string;
  createdBy: string;
  clientResponseNote: string;
  respondedAt: number | null;
  createdAt: number;
  items: {
    id: string;
    title: string;
    description: string;
    amountIdr: number;
  }[];
}

interface QuotationPanelProps {
  orderId: string;
  initialBudgetIdr: number | null;
  isBudgetFlexible: boolean;
  quotations: QuotationView[];
  isCustomer: boolean;
}

export function QuotationPanel({
  orderId,
  initialBudgetIdr,
  isBudgetFlexible,
  quotations,
  isCustomer,
}: QuotationPanelProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [confirmAction, setConfirmAction] = useState<
    "approve" | "request_revision" | "reject" | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latest = quotations[0] ?? null;

  async function submitResponse(
    quotationId: string,
    action: "approve" | "request_revision" | "reject",
  ) {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/project-orders/${encodeURIComponent(orderId)}/quotations/${encodeURIComponent(quotationId)}/respond`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, note: note.trim() }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memproses respons penawaran.");
        return;
      }
      setConfirmAction(null);
      setNote("");
      router.refresh();
    } catch {
      setError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="quotation" className="card-glow p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <FileCheck className="h-4 w-4 text-accent" />
          Budget Awal & Penawaran Resmi (Quotation)
        </h2>
        {latest && <QuotationStatusBadge status={latest.status} />}
      </div>

      {/* Immutable initial budget comparison */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-background/60 p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Budget Awal Diajukan Klien
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-foreground">
            {isBudgetFlexible || initialBudgetIdr === null
              ? "Fleksibel / Belum Ditentukan"
              : formatRupiah(initialBudgetIdr)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-background/60 p-3.5">
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Estimasi Penawaran Terbaru
          </p>
          <p className="mt-1 font-mono text-lg font-bold text-accent">
            {latest ? formatRupiah(latest.totalAmountIdr) : "Menunggu Penawaran"}
          </p>
        </div>
      </div>

      {!latest ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Tim AktifKoding sedang meninjau kebutuhan proyek Anda. Penawaran resmi berisi rincian
          biaya, estimasi durasi, dan deliverables akan muncul di sini.
        </p>
      ) : (
        <div className="mt-5 space-y-4 border-t border-border pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Penawaran <strong className="text-foreground">v{latest.version}</strong> oleh{" "}
              {latest.createdBy}
            </span>
            <span>
              Estimasi Durasi: <strong className="text-foreground">{latest.estimatedDuration}</strong> ·{" "}
              Maks Revisi: <strong className="text-foreground">{latest.revisionCount}x</strong>
            </span>
          </div>

          {/* Line items */}
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  <th className="px-3.5 py-2 font-medium">Komponen Pekerjaan</th>
                  <th className="px-3.5 py-2 text-right font-medium">Biaya</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {latest.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-3.5 py-2.5">
                      <p className="font-medium text-foreground">{item.title}</p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-medium">
                      {formatRupiah(item.amountIdr)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t border-border bg-muted/40">
                <tr>
                  <td className="px-3.5 py-2.5 font-semibold">Total Estimasi</td>
                  <td className="px-3.5 py-2.5 text-right font-mono text-sm font-bold text-accent">
                    {formatRupiah(latest.totalAmountIdr)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-background/50 p-3">
              <p className="font-semibold text-foreground">Scope Pekerjaan</p>
              <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{latest.scopeOfWork}</p>
            </div>
            <div className="rounded-lg border border-border bg-background/50 p-3">
              <p className="font-semibold text-foreground">Deliverables</p>
              <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                {latest.deliverables}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-background/50 p-3">
              <p className="font-semibold text-foreground">Ketentuan Pembayaran</p>
              <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                {latest.paymentTerms}
              </p>
            </div>
            {latest.additionalNotes && (
              <div className="rounded-lg border border-border bg-background/50 p-3">
                <p className="font-semibold text-foreground">Catatan Tambahan</p>
                <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                  {latest.additionalNotes}
                </p>
              </div>
            )}
          </div>

          {latest.clientResponseNote && (
            <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
              <p className="font-semibold text-foreground">Catatan Klien:</p>
              <p className="mt-0.5 text-muted-foreground">{latest.clientResponseNote}</p>
            </div>
          )}

          {isCustomer && latest.status === "sent" && (
            <div className="space-y-3 rounded-xl border border-accent/30 bg-accent-soft/30 p-4">
              <p className="text-xs font-semibold text-foreground">
                Respons Anda terhadap Penawaran v{latest.version}
              </p>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan tambahan (opsional saat menyetujui, disarankan saat meminta perubahan)..."
                className="input text-xs"
              />

              {error && <p className="text-xs text-rose-400">{error}</p>}

              {!confirmAction ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmAction("approve")}
                    className="btn-primary text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Setujui Penawaran
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction("request_revision")}
                    className="btn-secondary text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Minta Perubahan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmAction("reject")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/20"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Tolak Penawaran
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background p-3 text-xs">
                  <span>
                    Konfirmasi:{" "}
                    <strong>
                      {confirmAction === "approve"
                        ? "Setujui penawaran ini?"
                        : confirmAction === "request_revision"
                          ? "Minta perubahan penawaran?"
                          : "Tolak penawaran dan batalkan order?"}
                    </strong>
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setConfirmAction(null)}
                      className="btn-secondary !px-3 !py-1.5 text-xs"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitResponse(latest.id, confirmAction)}
                      className="btn-primary !px-3 !py-1.5 text-xs"
                    >
                      {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Ya, Konfirmasi
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
