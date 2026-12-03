"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calculator, Check, Clock, Sparkles } from "lucide-react";
import {
  calculateProjectEstimate,
  ESTIMATOR_MODULES,
  ESTIMATOR_PROJECT_TYPES,
  ESTIMATOR_TIMELINES,
} from "@/lib/project-orders/estimator";
import { formatRupiah } from "@/lib/project-orders/validation";
import type { DeadlinePresetId } from "@/lib/project-orders/constants";

export function CostEstimator() {
  const [projectTypeId, setProjectTypeId] = useState(ESTIMATOR_PROJECT_TYPES[1].id);
  const [moduleIds, setModuleIds] = useState<string[]>(["auth", "dashboard"]);
  const [timelineId, setTimelineId] = useState<DeadlinePresetId>("1_2_weeks");

  function toggleModule(id: string) {
    setModuleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  const estimate = useMemo(
    () => calculateProjectEstimate({ projectTypeId, moduleIds, timelineId }),
    [projectTypeId, moduleIds, timelineId],
  );

  const wizardHref = useMemo(() => {
    const params = new URLSearchParams();
    params.set("category", estimate.projectType.category);
    params.set("subcategory", estimate.projectType.subcategory);
    params.set("budget", String(estimate.recommendedBudgetIdr));
    params.set("deadline", estimate.timeline.id);
    params.set("priority", estimate.timeline.priority);
    if (estimate.projectType.platforms.length > 0) {
      params.set("platforms", estimate.projectType.platforms.join(","));
    }
    if (estimate.selectedModules.length > 0) {
      params.set(
        "features",
        estimate.selectedModules.map((m) => `- ${m.label}`).join("\n"),
      );
    }
    return `/order/new?${params.toString()}`;
  }, [estimate]);

  return (
    <section className="card-glow mt-10 p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">
            <Calculator className="h-3.5 w-3.5" />
            Kalkulator Estimasi Biaya Proyek
          </span>
          <h2 className="mt-2 text-xl font-bold tracking-tight">
            Hitung Perkiraan Budget &amp; Durasi Secara Instan
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Pilih jenis proyek, modul tambahan, dan target waktu. Hasil bisa langsung dipakai untuk
            mengisi form order.
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          {/* Type */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              1. Jenis Kebutuhan
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ESTIMATOR_PROJECT_TYPES.map((t) => {
                const active = t.id === projectTypeId;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setProjectTypeId(t.id)}
                    className={`rounded-xl border p-3 text-left text-xs transition-colors ${
                      active
                        ? "border-accent bg-accent-soft/60 text-foreground"
                        : "border-border bg-background/60 text-muted-foreground hover:border-accent/40 hover:text-foreground"
                    }`}
                  >
                    <span className="block font-semibold text-foreground">{t.label}</span>
                    <span className="mt-0.5 block font-mono text-[11px] text-accent">
                      Mulai {formatRupiah(t.basePriceIdr)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Modules */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              2. Fitur &amp; Modul Tambahan
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ESTIMATOR_MODULES.map((m) => {
                const checked = moduleIds.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModule(m.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left text-xs transition-colors ${
                      checked
                        ? "border-accent bg-accent-soft/50 text-foreground"
                        : "border-border bg-background/60 text-muted-foreground hover:border-accent/40"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border"
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" />}
                      </span>
                      <span className="font-medium text-foreground">{m.label}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                      +{formatRupiah(m.priceIdr)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Timeline */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              3. Target Pengerjaan
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {ESTIMATOR_TIMELINES.map((tl) => {
                const active = tl.id === timelineId;
                return (
                  <button
                    key={tl.id}
                    type="button"
                    onClick={() => setTimelineId(tl.id)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? "border-accent bg-accent-soft/60 font-semibold text-foreground"
                        : "border-border bg-background/60 text-muted-foreground hover:border-accent/40"
                    }`}
                  >
                    {tl.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-accent/40 bg-background/80 p-5">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-accent">
              <Sparkles className="h-3.5 w-3.5" />
              Estimasi Rekomendasi
            </p>
            <p className="mt-3 font-mono text-2xl font-bold text-foreground sm:text-3xl">
              {formatRupiah(estimate.minPriceIdr)} – {formatRupiah(estimate.maxPriceIdr)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Budget optimal disarankan:{" "}
              <strong className="font-mono text-foreground">
                {formatRupiah(estimate.recommendedBudgetIdr)}
              </strong>
            </p>

            <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
              <Clock className="h-4 w-4 text-accent" />
              <span>
                Perkiraan durasi:{" "}
                <strong className="text-foreground">
                  {estimate.minDays}–{estimate.maxDays} hari kerja
                </strong>
              </span>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-border pt-3 text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Ringkasan pilihan:</p>
              <p>• {estimate.projectType.label}</p>
              {estimate.selectedModules.length > 0 ? (
                estimate.selectedModules.map((m) => <p key={m.id}>• {m.label}</p>)
              ) : (
                <p>• Tanpa modul tambahan</p>
              )}
              <p>• Timeline: {estimate.timeline.label}</p>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <Link href={wizardHref} className="btn-primary glow-accent w-full text-xs">
              Lanjut Ajukan Order dengan Estimasi Ini
              <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="text-center text-[11px] text-muted-foreground">
              Nominal ini bersifat estimasi awal — tetap bisa dinegosiasikan di quotation.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
