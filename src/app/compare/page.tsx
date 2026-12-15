"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Plus, Scale, Search, Share2, X } from "lucide-react";
import { setCompare, useCompare } from "@/lib/client-store";
import { useBulkTools, type BulkTool } from "@/lib/use-bulk-tools";
import { ToolLogo } from "@/components/tool-logo";
import { useLanguage } from "@/lib/i18n";
import { PRICING_LABEL, PLATFORM_LABEL, type Pricing, type Platform } from "@/data/types";
import { TASK_BY_SLUG } from "@/data/tasks";

const PRESET_COMPARISONS = [
  { label: "Next.js vs Astro vs Vite", slugs: ["next-js", "astro", "vite"] },
  { label: "Drizzle vs Prisma", slugs: ["drizzle-orm", "prisma"] },
  { label: "PostgreSQL vs SQLite vs Supabase", slugs: ["postgresql", "sqlite", "supabase"] },
  { label: "Docker vs Podman", slugs: ["docker", "podman"] },
];

function List({ items }: { items: string[] }) {
  if (items.length === 0) return <span className="text-muted-foreground">—</span>;
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {items.map((i) => (
        <span key={i} className="tag-badge">
          {i}
        </span>
      ))}
    </div>
  );
}

function Row({ label }: { label: string }) {
  return (
    <div className="border-t border-border/60 px-3 py-2.5 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">
      {label}
    </div>
  );
}

function Cell({ children }: { children: React.ReactNode }) {
  return <div className="border-t border-border/60 px-3 py-2.5 text-center text-sm">{children}</div>;
}

function CompareInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { lang } = useLanguage();
  const [localCompare, toggleLocal] = useCompare();
  const [copied, setCopied] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [pickerResults, setPickerResults] = useState<
    { slug: string; name: string; categoryName: string }[]
  >([]);

  useEffect(() => {
    const q = pickerQuery.trim();
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=6`, {
          signal: ctrl.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as {
            items?: { slug: string; name: string; categoryName: string }[];
          };
          setPickerResults(data.items ?? []);
        }
      } catch {
        // ignore abort
      }
    }, 150);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [pickerQuery]);

  const urlToolsParam = searchParams.get("tools") ?? "";
  const urlSlugs = urlToolsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);
  const usingSharedUrl = urlSlugs.length > 0;
  const activeSlugs = usingSharedUrl ? urlSlugs : localCompare;

  const { tools, loading } = useBulkTools(activeSlugs);
  const ordered = activeSlugs
    .map((slug) => tools.find((t) => t.slug === slug))
    .filter((t): t is BulkTool => !!t);

  const cols = `minmax(100px, 0.65fr) repeat(${Math.max(ordered.length, 1)}, minmax(160px, 1fr))`;

  function removeSlug(slug: string) {
    if (usingSharedUrl) {
      const next = urlSlugs.filter((s) => s !== slug);
      router.replace(next.length > 0 ? `/compare?tools=${encodeURIComponent(next.join(","))}` : "/compare");
    } else {
      toggleLocal(slug);
    }
  }

  function addSlug(slug: string) {
    if (activeSlugs.includes(slug) || activeSlugs.length >= 4) return;
    if (usingSharedUrl) {
      const next = [...urlSlugs, slug].slice(0, 4);
      router.replace(`/compare?tools=${encodeURIComponent(next.join(","))}`);
    } else {
      toggleLocal(slug);
    }
    setPickerQuery("");
    setPickerResults([]);
  }

  const canonicalPairSlug =
    ordered.length === 2
      ? [ordered[0].slug, ordered[1].slug].sort((a, b) => a.localeCompare(b)).join("-vs-")
      : null;

  async function copyShareLink() {
    if (activeSlugs.length === 0) return;
    const shareUrl = `${window.location.origin}/compare?tools=${encodeURIComponent(activeSlugs.join(","))}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  const visiblePickerResults = pickerQuery.trim().length >= 2 ? pickerResults : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Scale className="h-6 w-6 text-accent" />
            {lang === "id" ? "Bandingkan Tools" : "Compare tools"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {lang === "id"
              ? "Pilih hingga 4 tool lewat kolom pencarian di bawah atau tombol timbangan di kartu tool, lalu bagikan link perbandingannya."
              : "Pick up to 4 tools with the search box below or the scale button on any tool card, compare side by side, or share the link."}
          </p>
        </div>
        {ordered.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {canonicalPairSlug && (
              <Link href={`/compare/${canonicalPairSlug}`} className="btn-secondary !py-1.5 text-xs">
                Permanent SEO Page
              </Link>
            )}
            {usingSharedUrl && (
              <button
                type="button"
                onClick={() => {
                  setCompare(activeSlugs);
                  router.replace("/compare");
                }}
                className="btn-secondary !py-1.5 text-xs"
              >
                Save to my compare tray
              </button>
            )}
            <button type="button" onClick={copyShareLink} className="btn-primary !py-1.5 text-xs">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
              {copied ? "Share link copied!" : "Copy share link"}
            </button>
          </div>
        )}
      </div>

      {/* Inline quick tool picker so visitors can build comparisons directly */}
      <div className="relative mt-6 max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={pickerQuery}
          onChange={(e) => setPickerQuery(e.target.value)}
          disabled={activeSlugs.length >= 4}
          placeholder={
            activeSlugs.length >= 4
              ? "Maksimal 4 tool terpilih"
              : "Tambah tool langsung (ketik Next.js, Drizzle, Docker...)"
          }
          aria-label="Tambah tool untuk dibandingkan"
          className="input w-full pl-9 text-xs"
        />
        {visiblePickerResults.length > 0 && (
          <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl border border-border bg-card shadow-xl">
            {visiblePickerResults.map((item) => {
              const selected = activeSlugs.includes(item.slug);
              return (
                <button
                  key={item.slug}
                  type="button"
                  disabled={selected}
                  onClick={() => addSlug(item.slug)}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-muted disabled:opacity-50"
                >
                  <span>
                    <span className="font-medium text-foreground">{item.name}</span>
                    <span className="ml-2 text-muted-foreground">{item.categoryName}</span>
                  </span>
                  {selected ? (
                    <span className="text-[11px] text-success">Selected</span>
                  ) : (
                    <Plus className="h-3.5 w-3.5 text-accent" />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {activeSlugs.length === 0 ? (
        <div className="card mt-8 flex flex-col items-center gap-4 px-6 py-14 text-center">
          <Scale className="h-8 w-8 text-muted-foreground/50" />
          <div>
            <p className="font-medium">Nothing to compare yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Add tools from any card&apos;s scale icon, or try a popular comparison below:
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {PRESET_COMPARISONS.map((p) => (
              <Link
                key={p.label}
                href={`/compare?tools=${encodeURIComponent(p.slugs.join(","))}`}
                className="chip"
              >
                {p.label}
              </Link>
            ))}
          </div>
          <Link href="/tools" className="btn-primary mt-2">
            Browse all tools
          </Link>
        </div>
      ) : loading ? (
        <div className="card mt-8 h-64 animate-pulse bg-muted/40" />
      ) : (
        <div className="card mt-8 overflow-x-auto">
          <div
            className="grid min-w-[640px]"
            style={{ gridTemplateColumns: cols }}
          >
            {/* header row */}
            <div />
            {ordered.map((t) => (
              <div key={t.slug} className="flex flex-col items-center gap-2 px-3 pb-4 pt-2 text-center">
                <div className="flex w-full items-start justify-end">
                  <button
                    type="button"
                    onClick={() => removeSlug(t.slug)}
                    aria-label={`Remove ${t.name} from comparison`}
                    className="text-muted-foreground transition-colors hover:text-warning"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <ToolLogo url={t.url} name={t.name} size="lg" />
                <Link href={`/tools/${t.slug}`} className="font-semibold hover:text-accent">
                  {t.name}
                </Link>
                <span className="text-xs text-muted-foreground">{t.categoryName}</span>
              </div>
            ))}

            <Row label="Pricing" />
            {ordered.map((t) => (
              <Cell key={`p-${t.slug}`}>{PRICING_LABEL[t.pricing as Pricing] ?? t.pricing}</Cell>
            ))}

            <Row label="Open source" />
            {ordered.map((t) => (
              <Cell key={`o-${t.slug}`}>{t.openSource ? "✅ Yes" : "— No"}</Cell>
            ))}

            <Row label="Self-hostable" />
            {ordered.map((t) => (
              <Cell key={`s-${t.slug}`}>{t.selfHosted ? "✅ Yes" : "— No"}</Cell>
            ))}

            <Row label="GitHub stars" />
            {ordered.map((t) => (
              <Cell key={`g-${t.slug}`}>
                {t.githubStars !== null ? `★ ${t.githubStars.toLocaleString()}` : "—"}
              </Cell>
            ))}

            <Row label="Install" />
            {ordered.map((t) => (
              <Cell key={`ic-${t.slug}`}>
                {t.installCommand ? (
                  <code className="inline-block max-w-full overflow-x-auto rounded bg-muted px-2 py-1 font-mono text-[11px]">
                    {t.installCommand}
                  </code>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </Cell>
            ))}

            <Row label="Real-world use case" />
            {ordered.map((t) => {
              const uc = t.realUseCases?.[0];
              return (
                <Cell key={`uc-${t.slug}`}>
                  {uc ? (
                    <div className="space-y-1 text-left text-xs">
                      <p className="font-medium text-foreground">{uc.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        <span className="font-medium text-accent">{uc.role}</span> · {uc.outcome}
                      </p>
                    </div>
                  ) : t.useCases && t.useCases.length > 0 ? (
                    <p className="text-left text-xs text-muted-foreground">
                      {t.useCases.slice(0, 2).join(" · ")}
                    </p>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </Cell>
              );
            })}

            <Row label="Tasks" />
            {ordered.map((t) => (
              <Cell key={`tk-${t.slug}`}>
                <List
                  items={(t.tasks ?? []).map(
                    (slug) => TASK_BY_SLUG.get(slug)?.shortLabel ?? slug,
                  )}
                />
              </Cell>
            ))}

            <Row label="Strengths" />
            {ordered.map((t) => (
              <Cell key={`pr-${t.slug}`}>
                {t.pros && t.pros.length > 0 ? (
                  <ul className="space-y-1 text-left text-xs text-muted-foreground">
                    {t.pros.slice(0, 3).map((p) => (
                      <li key={p}>+ {p}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </Cell>
            ))}

            <Row label="Trade-offs" />
            {ordered.map((t) => (
              <Cell key={`cn-${t.slug}`}>
                {t.cons && t.cons.length > 0 ? (
                  <ul className="space-y-1 text-left text-xs text-muted-foreground">
                    {t.cons.slice(0, 3).map((c) => (
                      <li key={c}>– {c}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted-foreground">—</span>
                )}
              </Cell>
            ))}

            <Row label="Platforms" />
            {ordered.map((t) => (
              <Cell key={`pl-${t.slug}`}>
                <List items={t.platforms.map((p) => PLATFORM_LABEL[p as Platform] ?? p)} />
              </Cell>
            ))}

            <Row label="Languages" />
            {ordered.map((t) => (
              <Cell key={`l-${t.slug}`}>
                <List items={t.languages} />
              </Cell>
            ))}

            <Row label="Frameworks" />
            {ordered.map((t) => (
              <Cell key={`f-${t.slug}`}>
                <List items={t.frameworks} />
              </Cell>
            ))}

            <Row label="Links" />
            {ordered.map((t) => (
              <Cell key={`lk-${t.slug}`}>
                <div className="flex flex-wrap justify-center gap-1.5 text-xs">
                  <a href={t.url} target="_blank" rel="noopener noreferrer" className="btn-secondary !px-2 !py-1">
                    Website
                  </a>
                  {t.githubUrl && (
                    <a href={t.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary !px-2 !py-1">
                      GitHub
                    </a>
                  )}
                  {t.documentationUrl && (
                    <a href={t.documentationUrl} target="_blank" rel="noopener noreferrer" className="btn-secondary !px-2 !py-1">
                      Docs
                    </a>
                  )}
                </div>
              </Cell>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10"><div className="card h-64 animate-pulse bg-muted/40" /></div>}>
      <CompareInner />
    </Suspense>
  );
}
