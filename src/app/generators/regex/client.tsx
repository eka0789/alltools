"use client";

import { useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import { evaluateRegex, REGEX_PRESETS } from "@/lib/generators/regex-explainer";

export function RegexClient() {
  const [pattern, setPattern] = useState(REGEX_PRESETS[0].pattern);
  const [flags, setFlags] = useState(REGEX_PRESETS[0].flags);
  const [sample, setSample] = useState(REGEX_PRESETS[0].sample);

  const evalResult = useMemo(
    () => evaluateRegex(pattern, flags, sample),
    [pattern, flags, sample],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-accent" />
          Preset:
        </span>
        {REGEX_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setPattern(p.pattern);
              setFlags(p.flags);
              setSample(p.sample);
            }}
            className="chip"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="card grid gap-3 p-4 sm:grid-cols-[1fr_140px]">
        <div>
          <label className="text-xs font-medium text-muted-foreground">Pattern Regex</label>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="input mt-1 font-mono text-xs"
            placeholder="^[a-z0-9-]+$"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-muted-foreground">Flags</label>
          <input
            type="text"
            value={flags}
            onChange={(e) => setFlags(e.target.value)}
            className="input mt-1 font-mono text-xs"
            placeholder="gm"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-2 p-4">
          <p className="text-xs font-semibold text-muted-foreground">Teks Uji</p>
          <textarea
            rows={10}
            value={sample}
            onChange={(e) => setSample(e.target.value)}
            className="input w-full font-mono text-xs leading-relaxed"
          />
        </div>

        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted-foreground">Hasil Match</p>
            {evalResult.ok && (
              <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-accent">
                {evalResult.matches.length} cocok
              </span>
            )}
          </div>
          {!evalResult.ok ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
              {evalResult.error}
            </p>
          ) : evalResult.matches.length === 0 ? (
            <p className="text-xs text-muted-foreground">Tidak ada teks yang cocok dengan pola.</p>
          ) : (
            <ul className="max-h-60 space-y-2 overflow-auto text-xs">
              {evalResult.matches.map((m, idx) => (
                <li
                  key={`${m.index}-${idx}`}
                  className="rounded-lg border border-border bg-background/60 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <code className="font-mono font-semibold text-emerald-400">{m.match}</code>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      index {m.index}
                    </span>
                  </div>
                  {m.groups.length > 0 && (
                    <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                      Groups: {m.groups.map((g, i) => `$${i + 1}="${g ?? ""}"`).join(", ")}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {evalResult.ok && evalResult.explanations.length > 0 && (
        <div className="card space-y-3 p-4">
          <p className="text-xs font-semibold text-muted-foreground">Penjelasan Token</p>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {evalResult.explanations.map((ex, i) => (
              <div
                key={`${ex.token}-${i}`}
                className="flex items-start gap-2 rounded-lg border border-border bg-background/60 p-2.5 text-xs"
              >
                <code className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-accent">
                  {ex.token}
                </code>
                <span className="text-muted-foreground">{ex.meaning}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
