import { NextRequest, NextResponse } from "next/server";
import { quickSearch } from "@/lib/search";
import { GUIDES } from "@/data/guides";
import { CODE_SNIPPETS } from "@/data/snippets";
import { GLOSSARY } from "@/data/glossary";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const limiter = await rateLimitPersistent(`search:${clientIp(req)}`, 120, 60_000);
  if (!limiter.ok) {
    return NextResponse.json(
      { error: "rate limited" },
      { status: 429, headers: { "Retry-After": String(limiter.retryAfter) } },
    );
  }

  const q = req.nextUrl.searchParams.get("q") ?? "";
  const limitRaw = Number(req.nextUrl.searchParams.get("limit") ?? 8);
  const limit = Math.min(20, Math.max(1, Number.isFinite(limitRaw) ? limitRaw : 8));

  const items = quickSearch(q, limit).map((t) => ({
    slug: t.slug,
    name: t.name,
    categoryName: t.categoryName,
    description: t.description,
    pricing: t.pricing,
  }));

  const needle = q.trim().toLowerCase();
  const resources: { kind: "Guide" | "Snippet" | "Glossary"; title: string; hint: string; href: string }[] = [];
  if (needle.length >= 2) {
    for (const g of GUIDES) {
      if (
        g.title.toLowerCase().includes(needle) ||
        g.summary.toLowerCase().includes(needle) ||
        g.category.toLowerCase().includes(needle)
      ) {
        resources.push({
          kind: "Guide",
          title: g.title,
          hint: `${g.category} · ${g.readingMinutes} min read`,
          href: `/guides/${g.slug}`,
        });
      }
    }
    for (const s of CODE_SNIPPETS) {
      if (
        s.title.toLowerCase().includes(needle) ||
        s.description.toLowerCase().includes(needle) ||
        s.tags.some((t) => t.toLowerCase().includes(needle))
      ) {
        resources.push({
          kind: "Snippet",
          title: s.title,
          hint: `${s.category} · ${s.filename}`,
          href: "/snippets",
        });
      }
    }
    for (const term of GLOSSARY) {
      if (
        term.term.toLowerCase().includes(needle) ||
        term.short.toLowerCase().includes(needle)
      ) {
        resources.push({
          kind: "Glossary",
          title: term.term,
          hint: term.short,
          href: `/glossary/${term.slug}`,
        });
      }
    }
  }

  return NextResponse.json(
    { items, resources: resources.slice(0, 6) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
