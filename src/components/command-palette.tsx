"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, CornerDownLeft } from "lucide-react";

interface QuickResult {
  slug: string;
  name: string;
  categoryName: string;
  description: string;
}

interface ResourceResult {
  kind: "Guide" | "Snippet" | "Glossary";
  title: string;
  hint: string;
  href: string;
}

const QUICK_LINKS = [
  { href: "/templates", label: "Project Templates", hint: "Production-ready starter packs" },
  { href: "/generators", label: "Generators & Micro-Tools", hint: "Boilerplate, .env Validator, cURL, HMAC" },
  { href: "/generators/env-validator", label: ".env Validator & Zod", hint: "Leak check & schema generator" },
  { href: "/generators/curl-converter", label: "cURL Converter", hint: "cURL → fetch / Axios / HTTPie" },
  { href: "/generators/og-preview", label: "OpenGraph & Meta Preview", hint: "SERP preview & Next.js Metadata" },
  { href: "/generators/webhook-hmac", label: "Webhook HMAC Debugger", hint: "DOKU v1 & HMAC-SHA256 verifier" },
  { href: "/ai-review", label: "AI Code Review", hint: "Security & SARIF v2.1.0 analysis" },
  { href: "/guides", label: "Engineering Guides", hint: "DOKU, Drizzle, SSE & CSP tutorials" },
  { href: "/snippets", label: "Snippets & AI Rules", hint: ".cursorrules, AGENTS.md & patterns" },
  { href: "/showcase", label: "Developer Showcase", hint: "Public developer stacks & profiles" },
  { href: "/order", label: "Order Custom Project", hint: "Web apps, APIs, bug fixes & audits" },
  { href: "/pricing", label: "Pricing & Pro", hint: "Lifetime, Team & Templates" },
  { href: "/account", label: "My Account", hint: "Purchases, downloads & API keys" },
  { href: "/tools", label: "All tools", hint: "Browse the full directory" },
  { href: "/categories", label: "Categories", hint: "Browse by topic" },
  { href: "/glossary", label: "Glossary", hint: "Terms in plain English" },
  { href: "/collections", label: "Collections", hint: "Curated starter packs" },
  { href: "/stacks", label: "Stacks", hint: "Pick your stack" },
  { href: "/developers", label: "Public API & MCP", hint: "JSON API, IDE server & CLI" },
  { href: "/whats-new", label: "What's new", hint: "Latest catalog additions" },
  { href: "/ai-chat", label: "DevDict AI", hint: "Ask the assistant" },
  { href: "/favorites", label: "Your shortlist", hint: "Saved tools" },
  { href: "/compare", label: "Compare", hint: "Side-by-side" },
  { href: "/submit", label: "Submit a tool", hint: "Suggest an addition" },
];

// Global Ctrl/Cmd+K command palette: quick navigation plus live catalog
// search, reachable from every page.
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{
    q: string;
    items: QuickResult[];
    resources: ResourceResult[];
  }>({
    q: "",
    items: [],
    resources: [],
  });
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  // Global shortcut + Escape + a custom event so the navbar search button
  // can open the palette programmatically.
  useEffect(() => {
    function open() {
      setQuery("");
      setSearch({ q: "", items: [], resources: [] });
      setHighlight(0);
      setOpen(true);
    }
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => {
          if (!v) open();
          return !v;
        });
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("alltools:open-palette", open);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("alltools:open-palette", open);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Focus on open (no state updates — ref only)
  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // aria-modal without a focus trap leaves the background tabbable; trap Tab
  // inside the dialog and restore focus to the trigger on close.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    return () => previouslyFocused?.focus?.();
  }, [open]);

  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
      'button, input, [href], [tabindex]:not([tabindex="-1"])',
    );
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  // Debounced search — results carry their query so display is always
  // consistent with the current input without sync setState.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const controller = new AbortController();
    const id = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=6`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as {
            items?: QuickResult[];
            resources?: ResourceResult[];
          };
          setSearch({ q, items: data.items ?? [], resources: data.resources ?? [] });
          setHighlight(0);
        }
      } catch {
        // aborted
      }
    }, 140);
    return () => {
      clearTimeout(id);
      controller.abort();
    };
  }, [query]);

  const trimmed = query.trim();
  const showQuickLinks = trimmed.length < 2;
  const isFetching = !showQuickLinks && search.q !== trimmed;
  const results = !isFetching && !showQuickLinks ? search.items : [];
  const resources = !isFetching && !showQuickLinks ? search.resources : [];
  const resultHrefs = [
    ...results.map((r) => `/tools/${r.slug}`),
    ...resources.map((res) => res.href),
  ];
  const totalItems = showQuickLinks ? QUICK_LINKS.length : resultHrefs.length;

  const go = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router],
  );

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(h + 1, Math.max(totalItems - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (showQuickLinks) {
        go(QUICK_LINKS[highlight]?.href ?? "/tools");
      } else if (resultHrefs[highlight]) {
        go(resultHrefs[highlight]);
      } else if (query.trim()) {
        go(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onKeyDown={trapTab}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search tools or jump to a page…"
            aria-label="Search tools or jump to a page"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
            role="combobox"
            aria-expanded
            aria-controls="palette-list"
            aria-activedescendant={totalItems > 0 ? `palette-opt-${highlight}` : undefined}
          />
          <kbd className="hidden rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:block">
            Esc
          </kbd>
        </div>

        <div id="palette-list" role="listbox" className="max-h-[46vh] overflow-y-auto p-2">
          {showQuickLinks ? (
            <>
              <p className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Jump to
              </p>
              {QUICK_LINKS.map((l, i) => (
                <button
                  key={l.href}
                  type="button"
                  role="option"
                  id={`palette-opt-${i}`}
                  aria-selected={i === highlight}
                  onMouseEnter={() => setHighlight(i)}
                  onClick={() => go(l.href)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
                    i === highlight ? "bg-muted" : ""
                  }`}
                >
                  <span>
                    <span className="font-medium">{l.label}</span>
                    <span className="ml-2 text-xs text-muted-foreground">{l.hint}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              ))}
            </>
          ) : isFetching ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              Searching catalog…
            </p>
          ) : results.length === 0 && resources.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No matches. Press Enter to run a full search.
            </p>
          ) : (
            <>
              {results.length > 0 && (
                <>
                  <p className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Catalog results
                  </p>
                  {results.map((r, i) => (
                    <button
                      key={r.slug}
                      type="button"
                      role="option"
                      id={`palette-opt-${i}`}
                      aria-selected={i === highlight}
                      onMouseEnter={() => setHighlight(i)}
                      onClick={() => go(`/tools/${r.slug}`)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                        i === highlight ? "bg-muted" : ""
                      }`}
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{r.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {r.categoryName} — {r.description}
                        </span>
                      </span>
                      <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </>
              )}
              {resources.length > 0 && (
                <>
                  <p className="px-2 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Guides, Snippets &amp; Glossary
                  </p>
                  {resources.map((res, j) => {
                    const idx = results.length + j;
                    return (
                      <button
                        key={`${res.kind}-${res.href}-${res.title}`}
                        type="button"
                        role="option"
                        id={`palette-opt-${idx}`}
                        aria-selected={idx === highlight}
                        onMouseEnter={() => setHighlight(idx)}
                        onClick={() => go(res.href)}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm ${
                          idx === highlight ? "bg-muted" : ""
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                              {res.kind}
                            </span>
                            <span className="truncate font-medium">{res.title}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {res.hint}
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      </button>
                    );
                  })}
                </>
              )}
              <button
                type="button"
                onClick={() => go(`/search?q=${encodeURIComponent(query.trim())}`)}
                className="mt-1 block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-accent hover:bg-muted"
              >
                See all results for “{query.trim()}”
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
