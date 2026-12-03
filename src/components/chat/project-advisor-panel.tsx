"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Compass,
  Cpu,
  Layers,
  Loader2,
  Sparkles,
  Wallet,
} from "lucide-react";
import type { ProjectBlueprint } from "@/lib/chat/project-advisor";
import { ToolLogo } from "@/components/tool-logo";

const SAMPLE_IDEAS = [
  "SaaS booking klinik dengan jadwal dokter, pembayaran QRIS DOKU, dan WhatsApp reminder",
  "Aplikasi e-commerce UMKM + dashboard admin laporan stok & notifikasi real-time",
  "Perbaiki bug timeout API dan optimasi query lambat di aplikasi POS production",
];

function formatIdr(n: number): string {
  return `Rp${Math.round(n).toLocaleString("id-ID")}`;
}

export function ProjectAdvisorPanel() {
  const [idea, setIdea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blueprint, setBlueprint] = useState<ProjectBlueprint | null>(null);

  async function generate(rawIdea?: string) {
    const text = (rawIdea ?? idea).trim();
    if (text.length < 8) {
      setError("Ceritakan ide proyek minimal 8 karakter.");
      return;
    }
    if (rawIdea) setIdea(rawIdea);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/chat/advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: text }),
      });
      const data = (await res.json()) as { ok?: boolean; blueprint?: ProjectBlueprint; error?: string };
      if (!res.ok || !data.blueprint) {
        setError(data.error || "Gagal menyusun rancangan proyek.");
        return;
      }
      setBlueprint(data.blueprint);
    } catch {
      setError("Koneksi gagal. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-5 sm:p-6">
      <div className="space-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Compass className="h-4 w-4 text-accent" />
            Rancang Proyek &amp; Rekomendasi Arsitektur
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Jelaskan ide aplikasi atau masalah proyek Anda. AI Advisor menyusun tech stack dari
            katalog, rincian modul, dan estimasi biaya yang langsung terhubung ke Order Proyek.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-xs">
          {SAMPLE_IDEAS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void generate(s)}
              className="chip text-left"
            >
              {s.length > 52 ? `${s.slice(0, 52)}…` : s}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void generate();
          }}
          className="space-y-2"
        >
          <textarea
            rows={3}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Contoh: Saya mau buat SaaS booking klinik dengan WhatsApp reminder dan pembayaran QRIS..."
            className="input w-full text-xs leading-relaxed"
          />
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <button
            type="submit"
            disabled={busy || idea.trim().length < 8}
            className="btn-primary glow-accent text-xs disabled:opacity-50"
          >
            {busy ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Susun Blueprint &amp; Estimasi Proyek
          </button>
        </form>
      </div>

      {blueprint && (
        <div className="space-y-4 rounded-2xl border border-accent/40 bg-background/70 p-5 text-xs">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-[10px] font-semibold text-accent">
                {blueprint.subcategory}
              </span>
              <h3 className="mt-1.5 text-lg font-bold text-foreground">{blueprint.projectName}</h3>
              <p className="mt-1 leading-relaxed text-muted-foreground">
                {blueprint.architectureSummary}
              </p>
            </div>
            <Link href={blueprint.orderHref} className="btn-primary shrink-0 text-xs">
              Ajukan Order Ini
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="flex items-center gap-1 text-muted-foreground">
                <Wallet className="h-3.5 w-3.5 text-accent" />
                Estimasi Biaya
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-foreground">
                {formatIdr(blueprint.minPriceIdr)} – {formatIdr(blueprint.maxPriceIdr)}
              </p>
              <p className="text-[11px] text-accent">
                Optimal: {formatIdr(blueprint.recommendedBudgetIdr)}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-accent" />
                Estimasi Durasi
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-foreground">
                {blueprint.minDays}–{blueprint.maxDays} hari kerja
              </p>
              <p className="text-[11px] text-muted-foreground">{blueprint.timelineLabel}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="flex items-center gap-1 text-muted-foreground">
                <Layers className="h-3.5 w-3.5 text-accent" />
                Platform Target
              </p>
              <p className="mt-1 text-sm font-semibold text-foreground">
                {blueprint.platforms.join(", ")}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {blueprint.modules.length} modul direkomendasikan
              </p>
            </div>
          </div>

          {blueprint.modules.length > 0 && (
            <div>
              <p className="mb-2 font-semibold text-foreground">Rincian Modul Sistem</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {blueprint.modules.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg border border-border bg-card px-3 py-2"
                  >
                    <p className="font-semibold text-foreground">{m.label}</p>
                    <p className="text-[11px] text-muted-foreground">{m.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="mb-2 flex items-center gap-1.5 font-semibold text-foreground">
              <Cpu className="h-3.5 w-3.5 text-accent" />
              Tech Stack &amp; Tools Katalog AktifKoding
            </p>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {blueprint.recommendedStackLabels.map((s) => (
                <span key={s} className="tag-badge font-mono">
                  {s}
                </span>
              ))}
            </div>
            {blueprint.catalogTools.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {blueprint.catalogTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    className="card flex items-center gap-2.5 p-2.5 transition-colors hover:border-accent/40"
                  >
                    <ToolLogo url={tool.url} name={tool.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground">{tool.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {tool.categoryName}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
