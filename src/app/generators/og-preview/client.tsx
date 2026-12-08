"use client";

import { useMemo, useState } from "react";
import { Check, Copy, TriangleAlert } from "lucide-react";
import {
  analyzeOgInput,
  generateHtmlMetaTags,
  generateNextMetadataSnippet,
  type OgInput,
} from "@/lib/generators/og-preview";

const INITIAL: OgInput = {
  title: "AktifKoding — Developer Tools & AI Productivity Platform",
  description:
    "Search 850+ curated developer tools, generate boilerplates & configs locally in your browser, download production templates, and review code with AI.",
  url: "https://aktifkoding.biz.id/",
  siteName: "AktifKoding",
  imageUrl: "https://aktifkoding.biz.id/opengraph-image",
  type: "website",
  twitterCard: "summary_large_image",
};

export function OgPreviewClient() {
  const [input, setInput] = useState<OgInput>(INITIAL);
  const [tab, setTab] = useState<"nextjs" | "html">("nextjs");
  const [copied, setCopied] = useState(false);

  const diag = useMemo(() => analyzeOgInput(input), [input]);
  const code = useMemo(
    () =>
      tab === "nextjs"
        ? generateNextMetadataSnippet(input)
        : generateHtmlMetaTags(input),
    [input, tab],
  );

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card space-y-4 p-5">
        <div>
          <div className="flex justify-between text-xs">
            <label htmlFor="og-title" className="font-semibold">Title</label>
            <span className="text-muted-foreground">{diag.titleLength}/60</span>
          </div>
          <input
            id="og-title"
            value={input.title}
            onChange={(e) => setInput({ ...input, title: e.target.value })}
            className="input mt-1.5"
          />
        </div>

        <div>
          <div className="flex justify-between text-xs">
            <label htmlFor="og-desc" className="font-semibold">Meta Description</label>
            <span className="text-muted-foreground">{diag.descriptionLength}/160</span>
          </div>
          <textarea
            id="og-desc"
            rows={3}
            value={input.description}
            onChange={(e) => setInput({ ...input, description: e.target.value })}
            className="input mt-1.5"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="og-url" className="text-xs font-semibold">Canonical / OG URL</label>
            <input
              id="og-url"
              value={input.url}
              onChange={(e) => setInput({ ...input, url: e.target.value })}
              className="input mt-1.5"
            />
          </div>
          <div>
            <label htmlFor="og-site" className="text-xs font-semibold">Site Name</label>
            <input
              id="og-site"
              value={input.siteName}
              onChange={(e) => setInput({ ...input, siteName: e.target.value })}
              className="input mt-1.5"
            />
          </div>
        </div>

        <div>
          <label htmlFor="og-img" className="text-xs font-semibold">OG Image URL (1200×630)</label>
          <input
            id="og-img"
            value={input.imageUrl}
            onChange={(e) => setInput({ ...input, imageUrl: e.target.value })}
            className="input mt-1.5"
          />
        </div>

        {diag.warnings.length > 0 && (
          <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
            <p className="flex items-center gap-1.5 font-semibold">
              <TriangleAlert className="h-3.5 w-3.5" />
              Saran SEO
            </p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {diag.warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="card overflow-hidden p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Google SERP &amp; Social Card Preview
          </p>
          <div className="mt-3 rounded-lg border border-border bg-background p-4">
            <p className="truncate text-xs text-muted-foreground">{input.url || "https://example.com/"}</p>
            <p className="mt-0.5 line-clamp-1 text-base font-semibold text-accent">
              {input.title || "Page Title"}
            </p>
            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {input.description || "Meta description preview..."}
            </p>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setTab("nextjs")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  tab === "nextjs"
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                Next.js Metadata
              </button>
              <button
                type="button"
                onClick={() => setTab("html")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  tab === "html"
                    ? "bg-accent text-accent-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                HTML Tags
              </button>
            </div>
            <button
              type="button"
              onClick={() => void copyCode()}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Disalin" : "Salin"}
            </button>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 font-mono text-xs leading-relaxed">
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
