"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, Download, Search } from "lucide-react";
import {
  SNIPPET_CATEGORIES,
  type CodeSnippetDef,
  type SnippetCategory,
} from "@/data/snippets";

export function SnippetsClient({ snippets }: { snippets: CodeSnippetDef[] }) {
  const [category, setCategory] = useState<SnippetCategory | "All">("All");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return snippets.filter((s) => {
      if (category !== "All" && s.category !== category) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q)) ||
        s.filename.toLowerCase().includes(q)
      );
    });
  }, [snippets, category, query]);

  async function copyCode(id: string, code: string) {
    await navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  function downloadFile(filename: string, code: string) {
    const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setCategory("All")}
            className={`chip ${category === "All" ? "!border-accent !bg-accent-soft !text-accent" : ""}`}
          >
            Semua ({snippets.length})
          </button>
          {SNIPPET_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`chip ${category === cat ? "!border-accent !bg-accent-soft !text-accent" : ""}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari snippet atau tag..."
            className="input w-full pl-8 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center text-xs text-muted-foreground">
          Tidak ada snippet yang cocok dengan filter tersebut.
        </div>
      ) : (
        <div className="space-y-5">
          {filtered.map((s) => (
            <article key={s.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border bg-muted/20 p-4 sm:p-5">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium text-accent">
                      {s.category}
                    </span>
                    <code className="font-mono text-muted-foreground">{s.filename}</code>
                  </div>
                  <h2 className="mt-2 text-base font-bold tracking-tight">{s.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {s.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void copyCode(s.id, s.code)}
                    className="btn-secondary !px-2.5 !py-1.5 text-xs"
                  >
                    {copiedId === s.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedId === s.id ? "Disalin!" : "Salin"}
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadFile(s.filename, s.code)}
                    className="btn-secondary !px-2.5 !py-1.5 text-xs"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh
                  </button>
                </div>
              </div>

              <pre className="max-h-96 overflow-auto bg-background/60 p-4 font-mono text-xs leading-relaxed text-foreground">
                <code>{s.code}</code>
              </pre>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-[11px] text-muted-foreground">
                <div className="flex flex-wrap gap-1.5">
                  {s.tags.map((t) => (
                    <span key={t} className="tag-badge">
                      #{t}
                    </span>
                  ))}
                </div>
                {s.relatedToolSlugs.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Tools terkait:</span>
                    {s.relatedToolSlugs.map((slug) => (
                      <Link
                        key={slug}
                        href={`/tools/${slug}`}
                        className="font-mono text-accent hover:underline"
                      >
                        {slug}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
