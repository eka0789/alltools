"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  FolderGit2,
  Loader2,
  ScanSearch,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  auditPackageJson,
  formatAuditMarkdown,
  type RepoAuditReport,
} from "@/lib/generators/repo-audit";
import { ToolLogo } from "@/components/tool-logo";

interface CatalogToolInfo {
  slug: string;
  name: string;
  description: string;
  categoryName: string;
  url: string;
}

const SAMPLE_PKG = `{
  "name": "legacy-shop-api",
  "version": "1.2.0",
  "dependencies": {
    "express": "^4.18.2",
    "moment": "^2.29.4",
    "dayjs": "^1.11.10",
    "axios": "^1.6.0",
    "request": "^2.88.2",
    "uuid": "^9.0.0"
  },
  "devDependencies": {
    "tslint": "^6.1.3"
  }
}`;

const SEVERITY_CLS = {
  critical: "border-rose-500/40 bg-rose-500/10 text-rose-400",
  warning: "border-amber-500/40 bg-amber-500/10 text-amber-400",
  info: "border-border bg-muted/50 text-muted-foreground",
};

export function RepoAuditClient({
  catalogTools,
}: {
  catalogTools: Record<string, CatalogToolInfo>;
}) {
  const [mode, setMode] = useState<"json" | "github">("json");
  const [rawJson, setRawJson] = useState(SAMPLE_PKG);
  const [repoUrl, setRepoUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [remoteReport, setRemoteReport] = useState<RepoAuditReport | null>(null);
  const [remoteTools, setRemoteTools] = useState<CatalogToolInfo[]>([]);
  const [remoteError, setRemoteError] = useState<string | null>(null);
  const [copiedMd, setCopiedMd] = useState(false);

  const localAudit = useMemo(() => auditPackageJson(rawJson), [rawJson]);

  async function runGithubAudit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setRemoteError(null);
    setRemoteReport(null);
    try {
      const res = await fetch("/api/generators/repo-audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoUrl }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        report?: RepoAuditReport;
        recommendedTools?: CatalogToolInfo[];
        error?: string;
      };
      if (!res.ok || !data.report) {
        setRemoteError(data.error || "Gagal mengaudit repository GitHub.");
        return;
      }
      setRemoteReport(data.report);
      setRemoteTools(data.recommendedTools ?? []);
    } catch {
      setRemoteError("Koneksi gagal. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  const activeReport: RepoAuditReport | null =
    mode === "json" ? (localAudit.ok ? localAudit.report : null) : remoteReport;

  const activeTools: CatalogToolInfo[] =
    mode === "json"
      ? (activeReport?.recommendedToolSlugs ?? [])
          .map((s) => catalogTools[s])
          .filter((t): t is CatalogToolInfo => Boolean(t))
      : remoteTools;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-border bg-muted/40 p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("json")}
            className={`rounded-md px-3 py-1.5 font-medium ${
              mode === "json"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Tempel package.json (Lokal)
          </button>
          <button
            type="button"
            onClick={() => setMode("github")}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium ${
              mode === "github"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FolderGit2 className="h-3.5 w-3.5" />
            URL Repo GitHub Publik
          </button>
        </div>

        {mode === "json" && (
          <button
            type="button"
            onClick={() => setRawJson(SAMPLE_PKG)}
            className="chip text-xs"
          >
            <Sparkles className="h-3 w-3 text-accent" />
            Muat Contoh Legacy
          </button>
        )}
      </div>

      {mode === "json" ? (
        <div className="card space-y-2 p-4">
          <p className="text-xs font-semibold text-muted-foreground">Isi package.json</p>
          <textarea
            rows={12}
            value={rawJson}
            onChange={(e) => setRawJson(e.target.value)}
            className="input w-full font-mono text-xs leading-relaxed"
            placeholder="Tempel isi package.json proyek Anda..."
          />
          {!localAudit.ok && (
            <p className="text-xs text-rose-400">{localAudit.error}</p>
          )}
        </div>
      ) : (
        <form onSubmit={(e) => void runGithubAudit(e)} className="card space-y-3 p-5 text-xs">
          <label className="block font-semibold text-foreground">
            URL Repository GitHub Publik
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="url"
              required
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              className="input min-w-[240px] flex-1 font-mono text-xs"
            />
            <button type="submit" disabled={busy} className="btn-primary text-xs">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ScanSearch className="h-3.5 w-3.5" />}
              Audit Repository
            </button>
          </div>
          {remoteError && <p className="text-rose-400">{remoteError}</p>}
        </form>
      )}

      {activeReport && (
        <div className="space-y-5">
          <div className="card grid gap-4 p-5 sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">Proyek</p>
              <p className="mt-1 truncate font-mono text-sm font-bold">{activeReport.packageName}</p>
              <p className="text-[11px] text-muted-foreground">v{activeReport.version}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Skor Kesehatan</p>
              <p
                className={`mt-1 font-mono text-2xl font-bold ${
                  activeReport.score >= 80
                    ? "text-emerald-400"
                    : activeReport.score >= 55
                      ? "text-amber-400"
                      : "text-rose-400"
                }`}
              >
                {activeReport.score}/100
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Dependensi</p>
              <p className="mt-1 font-mono text-sm font-semibold">
                {activeReport.dependencyCount} prod · {activeReport.devDependencyCount} dev
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Stack Terdeteksi</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {activeReport.detectedStack.length > 0 ? (
                  activeReport.detectedStack.map((s) => (
                    <span key={s} className="tag-badge">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-muted-foreground">Umum / Custom</span>
                )}
              </div>
            </div>
          </div>

          {activeReport.repoMeta && (
            <div className="card flex flex-wrap items-center gap-3 p-4 text-xs">
              <span className="font-mono font-semibold text-foreground">
                {activeReport.repoMeta.fullName}
              </span>
              <span className="tag-badge">★ {activeReport.repoMeta.stars}</span>
              <span className="tag-badge">
                Dockerfile: {activeReport.repoMeta.hasDockerfile ? "Ada" : "Belum"}
              </span>
              <span className="tag-badge">
                CI Workflows: {activeReport.repoMeta.hasCiWorkflow ? "Ada" : "Belum"}
              </span>
              <span className="tag-badge">
                tsconfig: {activeReport.repoMeta.hasTsConfig ? "Ada" : "Belum"}
              </span>
              <span className="tag-badge">
                Lockfile: {activeReport.repoMeta.hasLockfile ? "Ada" : "Belum"}
              </span>
              <span className="tag-badge">
                .env.example: {activeReport.repoMeta.hasEnvExample ? "Ada" : "Belum"}
              </span>
            </div>
          )}

          <section className="card space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Temuan Audit ({activeReport.findings.length})
              </h2>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(formatAuditMarkdown(activeReport));
                    setCopiedMd(true);
                    setTimeout(() => setCopiedMd(false), 1800);
                  } catch {
                    // ignore
                  }
                }}
                className="btn-secondary !py-1 text-xs"
              >
                {copiedMd ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedMd ? "Markdown tersalin" : "Salin Laporan Markdown"}
              </button>
            </div>
            {activeReport.findings.length === 0 ? (
              <p className="flex items-center gap-2 text-sm text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Mantap! Tidak ditemukan dependensi usang, duplikat, atau celah kebersihan repo.
              </p>
            ) : (
              <ul className="space-y-2.5 text-xs">
                {activeReport.findings.map((f, idx) => (
                  <li key={idx} className={`rounded-xl border p-3.5 ${SEVERITY_CLS[f.severity]}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-sm font-semibold">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        {f.title}
                      </p>
                      <span className="rounded bg-background/60 px-2 py-0.5 font-mono text-[10px] uppercase">
                        {f.category}
                      </span>
                    </div>
                    <p className="mt-1 opacity-90">{f.detail}</p>
                    <p className="mt-1.5 font-medium text-foreground">Saran: {f.suggestion}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {activeTools.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Tools Rekomendasi dari Katalog AktifKoding
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activeTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    className="card flex items-center gap-3 p-3.5 transition-colors hover:border-accent/40"
                  >
                    <ToolLogo url={tool.url} name={tool.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{tool.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{tool.categoryName}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="card-glow flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <p className="text-sm font-semibold">Ingin Audit Mendalam atau Refactoring?</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Cek potongan kode bermasalah di AI Code Review atau serahkan perbaikan ke tim
                engineer kami.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <Link href="/ai-review" className="btn-secondary">
                <ScanSearch className="h-3.5 w-3.5" />
                Buka AI Code Review
              </Link>
              <Link
                href={`/order/new?category=fix_project&subcategory=Refactoring&projectName=${encodeURIComponent(`Upgrade & Refactor ${activeReport.packageName}`)}`}
                className="btn-primary"
              >
                <Wrench className="h-3.5 w-3.5" />
                Order Fix / Refactor
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
