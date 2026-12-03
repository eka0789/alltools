"use client";

import { useMemo, useState } from "react";
import { Check, Clock, Copy, Sparkles } from "lucide-react";
import { CRON_PRESETS, describeCronId, getNextCronRuns } from "@/lib/generators/cron";

export function CronClient() {
  const [expr, setExpr] = useState("0 2 * * *");
  const [anchor] = useState(() => new Date());
  const [copied, setCopied] = useState(false);

  const desc = useMemo(() => describeCronId(expr), [expr]);
  const nextRuns = useMemo(() => getNextCronRuns(expr, 6, anchor), [expr, anchor]);

  async function copyExpr() {
    await navigator.clipboard.writeText(expr);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          Preset:
        </span>
        {CRON_PRESETS.map((p) => (
          <button key={p.expr} type="button" onClick={() => setExpr(p.expr)} className="chip">
            {p.label}
          </button>
        ))}
      </div>

      <div className="card space-y-4 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            className="input flex-1 text-center font-mono text-lg font-bold tracking-widest"
            aria-label="Ekspresi Cron"
          />
          <button type="button" onClick={() => void copyExpr()} className="btn-secondary text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Disalin!" : "Salin"}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2 text-center font-mono text-[11px] text-muted-foreground">
          <span>Menit (0-59)</span>
          <span>Jam (0-23)</span>
          <span>Tanggal (1-31)</span>
          <span>Bulan (1-12)</span>
          <span>Hari (0-6)</span>
        </div>

        {desc.ok ? (
          <div className="rounded-xl border border-accent/30 bg-accent-soft/40 p-4 text-center">
            <p className="text-sm font-semibold text-foreground">&ldquo;{desc.summary}&rdquo;</p>
          </div>
        ) : (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400">
            {desc.error}
          </div>
        )}
      </div>

      {nextRuns.ok && (
        <div className="card space-y-3 p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Clock className="h-4 w-4 text-accent" />
            6 Jadwal Eksekusi Berikutnya (Waktu Lokal)
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {nextRuns.runs.map((d, idx) => (
              <li
                key={idx}
                className="rounded-lg border border-border bg-background/60 px-3 py-2 font-mono text-xs"
              >
                {d.toLocaleString("id-ID", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
