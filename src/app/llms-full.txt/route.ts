import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/data";
import { TEMPLATES } from "@/data/templates";
import { GUIDES } from "@/data/guides";
import { COLLECTIONS } from "@/data/collections";
import { STACKS } from "@/lib/stacks";
import { formatIdr } from "@/lib/products";
import { SITE_BRAND, SITE_CONTACT, getSiteUrl } from "@/lib/site";

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const { total, categories } = getCatalog();

  const categoryLines = categories
    .filter((c) => c.toolCount > 0)
    .map((c) => `- [${c.name}](${siteUrl}/categories/${c.slug}) (${c.toolCount} tools): ${c.description}`)
    .join("\n");

  const templateLines = TEMPLATES.map(
    (t) =>
      `- [${t.name}](${siteUrl}/templates/${t.slug}) (${t.priceIdr === 0 ? "Free" : formatIdr(t.priceIdr)}): ${t.tagline} — Tags: ${t.tags.join(", ")}`,
  ).join("\n");

  const guideLines = GUIDES.map(
    (g) => `- [${g.title}](${siteUrl}/guides/${g.slug}) (${g.category}, ${g.readingMinutes} min read): ${g.summary}`,
  ).join("\n");

  const collectionLines = COLLECTIONS.map(
    (c) => `- [${c.title}](${siteUrl}/collections/${c.slug}): ${c.tagline}`,
  ).join("\n");

  const stackLines = STACKS.map(
    (s) => `- [${s.name}](${siteUrl}/stacks/${s.slug}): ${s.description}`,
  ).join("\n");

  const body = `# ${SITE_BRAND.name} — Full Platform Reference

> ${SITE_BRAND.tagline}.

- Website: ${siteUrl}/
- Concise Summary: ${siteUrl}/llms.txt
- Sitemap: ${siteUrl}/sitemap.xml
- RSS Feed: ${siteUrl}/feed.xml
- Contact Email: ${SITE_CONTACT.email}
- Contact Page: ${siteUrl}/contact
- Consultation Booking: ${SITE_CONTACT.scheduleUrl}

## 1. Platform Identity

AktifKoding is a centralized developer tools directory and AI productivity platform serving developers, students, freelancers, and software engineering teams.

Core pillars:
1. Curated Developer Tools Directory (${total.toLocaleString()} active tools across ${categories.length} categories, automated link health verification, real GitHub stars/license metadata).
2. Browser-Only Developer Generators (no source code uploaded for client-side utilities).
3. Production-Ready Project Templates (Next.js, Express, Hono, Vite, FastAPI).
4. AI Code Review & DevDict AI Assistant.
5. Custom Software Engineering & Bug Fix Order Platform (${siteUrl}/order).

## 2. Generators & Developer Micro-Tools (${siteUrl}/generators)

- [Boilerplate Generator](${siteUrl}/generators/boilerplate): Assemble Next.js, Vite, Express, Hono, or FastAPI projects with Postgres/MySQL/SQLite, auth, Docker, and tests, downloadable as ZIP.
- [API Docs Builder](${siteUrl}/generators/api-docs): Generate OpenAPI 3.1 specifications and Markdown API documentation with JSON payload schema inference.
- [Deployment Config Generator](${siteUrl}/generators/deployment): Generate Dockerfile, docker-compose, GitHub Actions CI, and Nginx/Caddy configs for Vercel, Docker VPS, or PM2 VPS.
- [JSON to TS / Zod / Drizzle](${siteUrl}/generators/json-to-schema): Convert sample JSON payloads into TypeScript interfaces, Zod schemas, or Drizzle ORM tables.
- [Visual ERD & Schema Builder](${siteUrl}/generators/erd): Design tables and foreign keys visually and export to PostgreSQL, SQLite, Drizzle ORM, or Prisma.
- [Regex Tester & Explainer](${siteUrl}/generators/regex): Interactive regex tester with capture groups, Indonesian validation presets, and token explanations.
- [Cron Expression Builder](${siteUrl}/generators/cron): 5-field cron validator with plain-language explanations and upcoming execution previews.
- [Quick DevTools Suite](${siteUrl}/generators/devtools): Client-side JWT decoder, .env validator, SQL formatter, Base64/URL encoder, and UUID v4 generator.
- [Package & Repo Audit](${siteUrl}/generators/repo-audit): Inspect package.json and public GitHub repositories for outdated dependencies and missing CI/Docker setup.
- [cURL Converter](${siteUrl}/generators/curl-converter): Convert cURL commands to fetch(), Axios, or HTTPie locally in the browser.
- [OpenGraph & Meta Previewer](${siteUrl}/generators/og-preview): Preview SERP snippets and generate Next.js Metadata or HTML meta tags.
- [Webhook HMAC-SHA256 Debugger](${siteUrl}/generators/webhook-hmac): Compute and verify DOKU Checkout v1 and raw HMAC-SHA256 webhook signatures in the browser.
- [.env Validator & Zod Schema](${siteUrl}/generators/env-validator): Audit .env files for public secret leaks, generate .env.example, and emit Zod TypeScript validation schemas.

## 3. Project Templates (${siteUrl}/templates)

${templateLines}

## 4. All Directory Categories (${siteUrl}/categories)

${categoryLines}

## 5. Curated Collections (${siteUrl}/collections)

${collectionLines}

## 6. Stack Explorer Presets (${siteUrl}/stacks)

${stackLines}

## 7. Technical Guides (${siteUrl}/guides)

${guideLines}

## 8. Public API, CLI & MCP Integration (${siteUrl}/developers)

- \`GET ${siteUrl}/api/v1/tools\`: Paginated tools catalog (query params: \`page\`, \`perPage\`, \`category\`, \`tag\`, \`pricing\`, \`q\`, \`sort\`).
- \`GET ${siteUrl}/api/v1/tools/{slug}\`: Full public projection for a tool including alternatives, pros/cons, install command, and GitHub stats.
- \`GET ${siteUrl}/api/v1/search?q=...\`: Fuzzy & intent-aware search endpoint.
- \`GET ${siteUrl}/api/v1/categories\`: Categories and subcategories with live tool counts.
- \`POST ${siteUrl}/api/mcp\`: Model Context Protocol (JSON-RPC 2.0) server exposing \`search_tools\`, \`get_tool\`, \`compare_tools\`, \`list_categories\`, and \`lookup_term\`.

## 9. Governance, Policies & Support

- [About & Data Policy](${siteUrl}/about)
- [Contact & Support](${siteUrl}/contact)
- [Privacy Policy](${siteUrl}/privacy)
- [Terms of Service](${siteUrl}/terms)
- [Submit a Tool](${siteUrl}/submit)
- [Pricing & Vendor Sponsorships](${siteUrl}/pricing)
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
