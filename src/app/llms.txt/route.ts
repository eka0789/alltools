import { NextResponse } from "next/server";
import { getCatalog } from "@/lib/data";
import { TEMPLATES } from "@/data/templates";
import { GUIDES } from "@/data/guides";
import { SITE_BRAND, SITE_CONTACT, getSiteUrl } from "@/lib/site";

export const revalidate = 3600;

export async function GET() {
  const siteUrl = getSiteUrl();
  const { total, categories } = getCatalog();

  const topCategories = categories
    .filter((c) => c.toolCount > 0)
    .slice(0, 16)
    .map((c) => `- [${c.name}](${siteUrl}/categories/${c.slug}): ${c.description} (${c.toolCount} tools)`)
    .join("\n");

  const body = `# ${SITE_BRAND.name}

> ${SITE_BRAND.tagline}. ${SITE_BRAND.name} helps developers, programmers, students, freelancers, and engineering teams discover ${total.toLocaleString()} curated developer tools across ${categories.length} categories, generate boilerplates and configs in the browser, download production project templates, run AI code reviews, and order custom software engineering support.

- Canonical Website: ${siteUrl}/
- Full AI Reference: ${siteUrl}/llms-full.txt
- Sitemap: ${siteUrl}/sitemap.xml
- Public JSON API: ${siteUrl}/api/v1/tools
- MCP Server (JSON-RPC 2.0): ${siteUrl}/api/mcp
- Contact: ${SITE_CONTACT.email} | ${siteUrl}/contact

## Core Platform Features

- [Developer Tools Directory](${siteUrl}/tools): Searchable, filterable directory of ${total.toLocaleString()} curated tools (API, AI, databases, DevOps, frontend, backend, security, testing) with automated link health verification and GitHub signals.
- [Stack Explorer](${siteUrl}/stacks): Curated toolboxes grouped by workflow stage for stacks like Next.js, Laravel, Flutter, Go, Python, and DevOps.
- [Tool Comparisons](${siteUrl}/compare): Side-by-side comparisons of popular developer tools including pricing, open-source licenses, platforms, and trade-offs.
- [Browser-Side Generators](${siteUrl}/generators): Privacy-first tools running locally in the browser — Boilerplate Generator (ZIP), API Docs & OpenAPI 3.1 Builder, Deployment Config Generator (Docker/Nginx/Caddy/CI), JSON to TS/Zod/Drizzle, Visual ERD Builder, Regex Tester, Cron Builder, Quick DevTools (JWT/.env/SQL), and Repo Audit.
- [Project Templates](${siteUrl}/templates): ${TEMPLATES.length} free and premium starter templates with live file preview and ZIP download.
- [AI Code Review](${siteUrl}/ai-review): Code and git-diff analyzer detecting security vulnerabilities, logic bugs, and performance issues with line numbers and Markdown export.
- [DevDict AI Assistant](${siteUrl}/ai-chat): Catalog-grounded developer assistant for tool discovery, language definitions, and stack recommendations.
- [Custom Development & Bug Fix Orders](${siteUrl}/order): Project request hub with interactive cost estimator, milestone quotes, and real-time developer chat.

## Selected Directory Categories

${topCategories}

## Important Public Pages

- [About AktifKoding](${siteUrl}/about): Platform mission, curation rules, and data quality policy.
- [Pricing & Plans](${siteUrl}/pricing): Free directory & generators, Pro Lifetime, Team 10-seat licenses, single templates, and vendor sponsorships.
- [Technical Guides](${siteUrl}/guides): ${GUIDES.length} engineering architecture and implementation guides.
- [Developer Glossary](${siteUrl}/glossary): Plain-English definitions of core software engineering terms.
- [Code Snippets & AI Rules](${siteUrl}/snippets): Reusable snippets and IDE AI rule files.
- [Public API & MCP Documentation](${siteUrl}/developers): Endpoints, rate limits, CLI usage, and IDE MCP integration.
- [Submit a Tool](${siteUrl}/submit): Community submission guidelines and moderator review queue.
- [Contact & Support](${siteUrl}/contact): Contact form, business email (${SITE_CONTACT.email}), and 15-minute consultation scheduling.
- [Privacy Policy](${siteUrl}/privacy) & [Terms of Service](${siteUrl}/terms)
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
