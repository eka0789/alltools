"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Search } from "lucide-react";
import type { TechnicalGuide } from "@/data/guides";

export function GuidesBrowser({ guides }: { guides: TechnicalGuide[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(guides.map((g) => g.category)))],
    [guides],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guides.filter((g) => {
      if (category !== "all" && g.category !== category) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [guides, query, category]);

  return (
    <div className="mt-8 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari panduan (DOKU, Drizzle, SSE, CSP)..."
            aria-label="Cari panduan teknis"
            className="input w-full pl-9 text-xs"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`chip text-xs ${
                category === cat ? "border-accent bg-accent-soft text-accent" : ""
              }`}
            >
              {cat === "all" ? `Semua (${guides.length})` : cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card p-6 text-center text-sm text-muted-foreground">
          Tidak ada panduan yang cocok dengan pencarian Anda.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((g) => (
            <Link
              key={g.slug}
              href={`/guides/${g.slug}`}
              className="card group flex flex-col justify-between p-6 transition-colors hover:border-accent/50"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium text-accent">
                    {g.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {g.readingMinutes} mnt baca
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold tracking-tight group-hover:text-accent">
                  {g.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{g.summary}</p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent">
                Baca panduan
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
