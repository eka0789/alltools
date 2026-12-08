import { getCatalog } from "@/lib/data";
import { COLLECTIONS } from "@/data/collections";
import { GUIDES } from "@/data/guides";
import { siteUrl } from "@/lib/email";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function escapeXml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

// RSS 2.0 feed of the newest catalog entries — a low-friction follow channel
// that doesn't need an account or a deployed newsletter.
export async function GET() {
  const base = siteUrl();
  const { tools, total } = getCatalog();

  const newest = [...tools]
    .filter((t) => t.status !== "deprecated")
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 45);

  const guideEntries = GUIDES.map((g) => ({
    title: `[Guide] ${g.title}`,
    link: `${base}/guides/${g.slug}`,
    description: g.summary,
    date: new Date(g.publishedAt).getTime(),
  }));

  const toolEntries = newest.map((t) => ({
    title: `${t.name} — ${t.categoryName}`,
    link: `${base}/tools/${t.slug}`,
    description: t.description,
    date: t.createdAt,
  }));

  const items = [...guideEntries, ...toolEntries]
    .sort((a, b) => b.date - a.date)
    .slice(0, 50)
    .map(
      (entry) => `    <item>
      <title>${escapeXml(entry.title)}</title>
      <link>${entry.link}</link>
      <guid isPermaLink="true">${entry.link}</guid>
      <description>${escapeXml(entry.description)}</description>
      <pubDate>${new Date(entry.date).toUTCString()}</pubDate>
    </item>`,
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AktifKoding — Developer Tools &amp; Engineering Guides</title>
    <link>${base}</link>
    <atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml" />
    <description>Newest of ${total} curated developer tools and engineering guides. Curated collections: ${escapeXml(COLLECTIONS.map((c) => c.title).join(", "))}.</description>
    <language>id</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=1800",
    },
  });
}
