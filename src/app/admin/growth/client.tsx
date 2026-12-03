"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Star, X } from "lucide-react";
import { formatIdr } from "@/lib/products";
import type {
  Affiliate,
  ProjectTestimonial,
  ReferralConversion,
  SponsoredListing,
} from "@/db/schema";

interface Props {
  initialTestimonials: ProjectTestimonial[];
  initialSponsors: SponsoredListing[];
  initialAffiliates: (Affiliate & { email: string })[];
  initialConversions: ReferralConversion[];
}

export function AdminGrowthClient({
  initialTestimonials,
  initialSponsors,
  initialAffiliates,
  initialConversions,
}: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function mutate(payload: Record<string, unknown>, key: string) {
    setBusy(key);
    try {
      await fetch("/api/admin/growth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-8 text-xs">
      {/* Testimonials */}
      <section className="card space-y-3 p-5">
        <h2 className="text-base font-semibold">Testimoni Proyek ({initialTestimonials.length})</h2>
        {initialTestimonials.length === 0 ? (
          <p className="text-muted-foreground">Belum ada testimoni masuk.</p>
        ) : (
          <ul className="space-y-2.5">
            {initialTestimonials.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{t.authorName}</span>
                    <span className="inline-flex items-center gap-0.5 text-amber-400">
                      <Star className="h-3 w-3 fill-current" />
                      {t.rating}/5
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        t.approved
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-amber-500/15 text-amber-400"
                      }`}
                    >
                      {t.approved ? "Tayang" : "Pending"}
                    </span>
                  </div>
                  <p className="mt-1 text-muted-foreground">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy === `t-${t.id}`}
                    onClick={() =>
                      void mutate(
                        { kind: "testimonial", id: t.id, approved: !t.approved },
                        `t-${t.id}`,
                      )
                    }
                    className="btn-secondary !px-2.5 !py-1 text-xs"
                  >
                    {t.approved ? "Sembunyikan" : "Setujui"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Sponsors */}
      <section className="card space-y-3 p-5">
        <h2 className="text-base font-semibold">Sponsored Listings ({initialSponsors.length})</h2>
        {initialSponsors.length === 0 ? (
          <p className="text-muted-foreground">Belum ada pengajuan sponsor.</p>
        ) : (
          <ul className="space-y-2.5">
            {initialSponsors.map((s) => (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3"
              >
                <div>
                  <p className="font-semibold">
                    {s.sponsorName} · <code className="font-mono text-accent">{s.toolSlug}</code>
                  </p>
                  <p className="text-muted-foreground">
                    Paket {s.plan} ({formatIdr(s.amountIdr)}) · {s.sponsorEmail} · Status:{" "}
                    <strong>{s.status}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {s.status !== "active" && (
                    <button
                      type="button"
                      disabled={busy === `s-${s.id}`}
                      onClick={() =>
                        void mutate(
                          { kind: "sponsor", id: s.id, status: "active", durationDays: 30 },
                          `s-${s.id}`,
                        )
                      }
                      className="btn-primary !px-2.5 !py-1 text-xs"
                    >
                      <Check className="h-3 w-3" />
                      Aktifkan 30h
                    </button>
                  )}
                  {s.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={busy === `s-${s.id}`}
                      onClick={() =>
                        void mutate({ kind: "sponsor", id: s.id, status: "rejected" }, `s-${s.id}`)
                      }
                      className="btn-secondary !px-2.5 !py-1 text-xs"
                    >
                      <X className="h-3 w-3" />
                      Tolak
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Affiliates */}
      <section className="card space-y-3 p-5">
        <h2 className="text-base font-semibold">
          Affiliates ({initialAffiliates.length}) &amp; Konversi ({initialConversions.length})
        </h2>
        {initialConversions.length === 0 ? (
          <p className="text-muted-foreground">Belum ada konversi komisi affiliate.</p>
        ) : (
          <ul className="space-y-2">
            {initialConversions.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background/60 p-3"
              >
                <div>
                  <code className="font-mono font-semibold">{c.orderInvoiceNo}</code>
                  <span className="ml-2 text-muted-foreground">
                    Order {formatIdr(c.orderAmountIdr)} → Komisi{" "}
                    <strong className="text-emerald-400">{formatIdr(c.commissionIdr)}</strong>
                  </span>
                </div>
                {c.status === "paid" ? (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                    Dibayar
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy === `c-${c.id}`}
                    onClick={() =>
                      void mutate({ kind: "conversion", id: c.id, status: "paid" }, `c-${c.id}`)
                    }
                    className="btn-primary !px-2.5 !py-1 text-xs"
                  >
                    Tandai Dibayar
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
