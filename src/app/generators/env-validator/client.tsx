"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, Download, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import { analyzeEnvFile } from "@/lib/generators/env-validator";

const SAMPLE_ENV = `# Core app
NODE_ENV=development
PORT=3000
NEXT_PUBLIC_SITE_URL=https://www.aktifkoding.biz.id

# Database & Auth
DATABASE_URL=libsql://example-db.turso.io
AUTH_SECRET=super-long-random-session-secret

# Accidental public leak example:
NEXT_PUBLIC_DOKU_SECRET_KEY=replace-me-with-server-only

# Feature flags
ENABLE_SIGNUPS=true`;

export function EnvValidatorClient() {
  const [raw, setRaw] = useState(SAMPLE_ENV);
  const [tab, setTab] = useState<"zod" | "example" | "vars">("zod");
  const [copied, setCopied] = useState(false);

  const report = useMemo(() => analyzeEnvFile(raw), [raw]);
  const activeOutput = tab === "zod" ? report.zodSchema : report.envExample;

  async function copyOutput() {
    try {
      await navigator.clipboard.writeText(activeOutput);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  function downloadOutput() {
    const filename = tab === "zod" ? "env.ts" : ".env.example";
    const blob = new Blob([activeOutput], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between">
            <label htmlFor="env-input" className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Isi File .env (100% Lokal di Browser)
            </label>
            <button
              type="button"
              onClick={() => setRaw(SAMPLE_ENV)}
              className="chip text-xs"
            >
              <Sparkles className="h-3 w-3 text-accent" />
              Muat Contoh
            </button>
          </div>
          <textarea
            id="env-input"
            rows={15}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder="DATABASE_URL=postgres://..."
            className="input w-full font-mono text-xs leading-relaxed"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{report.entries.length} variabel terdeteksi</span>
            <span
              className={`font-mono font-semibold ${
                report.score >= 85
                  ? "text-emerald-400"
                  : report.score >= 60
                    ? "text-amber-400"
                    : "text-rose-400"
              }`}
            >
              Skor Keamanan .env: {report.score}/100
            </span>
          </div>
        </div>

        <div className="card flex flex-col space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg border border-border bg-muted/40 p-1 text-xs">
              <button
                type="button"
                onClick={() => setTab("zod")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  tab === "zod" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                src/env.ts (Zod)
              </button>
              <button
                type="button"
                onClick={() => setTab("example")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  tab === "example" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                .env.example
              </button>
              <button
                type="button"
                onClick={() => setTab("vars")}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  tab === "vars" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                Audit ({report.securityAlerts.length + report.warnings.length})
              </button>
            </div>

            {tab !== "vars" && (
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={copyOutput} className="btn-secondary !py-1 text-xs">
                  {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Tersalin" : "Salin"}
                </button>
                <button type="button" onClick={downloadOutput} className="btn-secondary !py-1 text-xs">
                  <Download className="h-3.5 w-3.5" />
                  Unduh
                </button>
              </div>
            )}
          </div>

          {tab !== "vars" ? (
            <pre className="flex-1 overflow-x-auto rounded-lg border border-border bg-muted/40 p-3.5 font-mono text-xs leading-relaxed">
              <code>{activeOutput || "# Tempel variabel .env untuk menghasilkan output"}</code>
            </pre>
          ) : (
            <div className="space-y-2.5 text-xs">
              {report.securityAlerts.length === 0 && report.warnings.length === 0 ? (
                <p className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-400">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  Tidak ditemukan kebocoran prefix publik, duplikat, maupun baris invalid.
                </p>
              ) : (
                <>
                  {report.securityAlerts.map((a, i) => (
                    <div
                      key={`sec-${i}`}
                      className={`rounded-lg border p-3 ${
                        a.severity === "critical"
                          ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
                          : "border-amber-500/40 bg-amber-500/10 text-amber-400"
                      }`}
                    >
                      <p className="flex items-center gap-1.5 font-semibold">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                        Baris {a.line} · {a.key}
                      </p>
                      <p className="mt-1 opacity-90">{a.message}</p>
                    </div>
                  ))}
                  {report.warnings.map((w, i) => (
                    <div
                      key={`warn-${i}`}
                      className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-amber-400"
                    >
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{w}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {report.securityAlerts.length > 0 && tab !== "vars" && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-400">
          <p className="flex items-center gap-1.5 font-semibold">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Peringatan Keamanan Terdeteksi ({report.securityAlerts.length})
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5">
            {report.securityAlerts.map((a, idx) => (
              <li key={idx}>
                <strong>{a.key}</strong> (baris {a.line}): {a.message}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
