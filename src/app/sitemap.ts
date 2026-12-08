import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/data";
import { STACKS } from "@/lib/stacks";
import { getAllCollections, getAllGlossaryTerms } from "@/lib/managed-content";
import { getSeoLandingPages } from "@/lib/programmatic-seo";
import { getTopComparePairs } from "@/lib/compare-seo";
import { TEMPLATES } from "@/data/templates";
import { GUIDES } from "@/data/guides";
import { getSiteUrl } from "@/lib/site";

// Revalidate hourly instead of force-dynamic per request: keeps lastModified
// honest for search engines and avoids treating every crawler hit as fresh.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const { tools, categories } = getCatalog();
  const [collections, glossary] = await Promise.all([
    getAllCollections(),
    getAllGlossaryTerms(),
  ]);

  // Stable anchor timestamp: uses the latest tool updatedAt in the catalog
  // rather than new Date() on every request, so search crawlers can trust
  // the lastModified signal.
  const latestToolUpdate = tools.reduce(
    (max, t) => (t.updatedAt > max ? t.updatedAt : max),
    0,
  );
  const catalogDate = latestToolUpdate ? new Date(latestToolUpdate) : new Date("2026-10-07");

  // Deprecated tools 404 — they must never appear in the sitemap.
  const listed = tools.filter((t) => t.status !== "deprecated");

  // Programmatic SEO landing pages (categories × modifiers with ≥3 tools)
  const seoPages = getSeoLandingPages();
  const comparePairs = getTopComparePairs(100);

  return [
    { url: `${base}/`, lastModified: catalogDate, changeFrequency: "daily", priority: 1 },
    { url: `${base}/tools`, lastModified: catalogDate, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/categories`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/best`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/collections`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/glossary`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/whats-new`, lastModified: catalogDate, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/tags`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/stacks`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/ai-chat`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/generators`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/generators/boilerplate`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/api-docs`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/deployment`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/json-to-schema`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/erd`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/regex`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/cron`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/devtools`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/repo-audit`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/curl-converter`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/og-preview`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/webhook-hmac`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/generators/env-validator`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/showcase`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.65 },
    { url: `${base}/snippets`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.75 },
    { url: `${base}/order`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/portfolio`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/guides`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.75 },
    { url: `${base}/affiliates`, lastModified: catalogDate, changeFrequency: "monthly", priority: 0.5 },
    ...GUIDES.map((g) => ({
      url: `${base}/guides/${g.slug}`,
      lastModified: catalogDate,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${base}/ai-review`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/templates`, lastModified: catalogDate, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/developers`, lastModified: catalogDate, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/submit`, lastModified: catalogDate, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/pricing`, lastModified: catalogDate, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/about`, lastModified: catalogDate, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/contact`, lastModified: catalogDate, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/privacy`, lastModified: catalogDate, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/terms`, lastModified: catalogDate, changeFrequency: "yearly", priority: 0.3 },
    ...collections.map((c) => ({
      url: `${base}/collections/${c.slug}`,
      lastModified: catalogDate,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...glossary.map((t) => ({
      url: `${base}/glossary/${t.slug}`,
      lastModified: catalogDate,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...categories.map((c) => ({
      url: `${base}/categories/${c.slug}`,
      lastModified: catalogDate,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...seoPages.map((p) => ({
      url: `${base}${p.url}`,
      lastModified: catalogDate,
      changeFrequency: "weekly" as const,
      priority: 0.75,
    })),
    ...listed.map((t) => ({
      url: `${base}/tools/${t.slug}`,
      lastModified: new Date(t.updatedAt || latestToolUpdate),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...TEMPLATES.map((t) => ({
      url: `${base}/templates/${t.slug}`,
      lastModified: catalogDate,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...STACKS.map((s) => ({
      url: `${base}/stacks/${s.slug}`,
      lastModified: catalogDate,
      changeFrequency: "weekly" as const,
      priority: 0.5,
    })),
    ...comparePairs.map((p) => ({
      url: `${base}/compare/${p.pair}`,
      lastModified: catalogDate,
      changeFrequency: "weekly" as const,
      priority: 0.65,
    })),
  ];
}
