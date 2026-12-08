import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock } from "lucide-react";
import { GUIDES, getGuideBySlug } from "@/data/guides";
import { getCatalog, type ToolWithMeta } from "@/lib/data";
import { getTemplate } from "@/data/templates";
import { ToolLogo } from "@/components/tool-logo";
import { CopyButton } from "@/components/copy-button";
import { CustomServiceCta } from "@/components/custom-service-cta";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbSchema } from "@/lib/seo";
import { absoluteUrl, getSiteUrl } from "@/lib/site";

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuideBySlug(slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.summary,
    alternates: { canonical: `/guides/${g.slug}` },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const catalog = getCatalog();
  const relatedTools = guide.relatedToolSlugs
    .map((s) => catalog.bySlug.get(s))
    .filter((t): t is ToolWithMeta => Boolean(t));
  const relatedTemplates = guide.relatedTemplateSlugs
    .map((s) => getTemplate(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const articleUrl = absoluteUrl(`/guides/${guide.slug}`);
  const siteUrl = getSiteUrl();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.summary,
    datePublished: guide.publishedAt,
    url: articleUrl,
    mainEntityOfPage: articleUrl,
    author: {
      "@type": "Organization",
      name: "AktifKoding",
      url: `${siteUrl}/`,
    },
    publisher: {
      "@type": "Organization",
      name: "AktifKoding",
      url: `${siteUrl}/`,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/icon-512.png"),
      },
    },
  };
  const breadcrumbLd = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Guides", path: "/guides" },
    { name: guide.title, path: `/guides/${guide.slug}` },
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbLd} />
      <Link
        href="/guides"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Semua Panduan
      </Link>

      <header className="mt-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium text-accent">
            {guide.category}
          </span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="h-3 w-3" />
            {guide.readingMinutes} menit baca
          </span>
          <span className="text-muted-foreground">{guide.publishedAt}</span>
        </div>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">{guide.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{guide.summary}</p>
      </header>

      {guide.sections.length > 1 && (
        <nav
          aria-label="Daftar isi panduan"
          className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-xs"
        >
          <p className="font-semibold uppercase tracking-wider text-muted-foreground">Daftar Isi</p>
          <ol className="mt-2 space-y-1.5 pl-4 list-decimal">
            {guide.sections.map((sec, idx) => (
              <li key={sec.heading}>
                <a href={`#sec-${idx + 1}`} className="text-muted-foreground hover:text-accent">
                  {sec.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <article className="mt-8 space-y-8">
        {guide.sections.map((sec, idx) => (
          <section key={sec.heading} id={`sec-${idx + 1}`} className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-semibold tracking-tight">{sec.heading}</h2>
            {sec.paragraphs.map((p, pidx) => (
              <p key={pidx} className="text-sm leading-relaxed text-muted-foreground">
                {p}
              </p>
            ))}
            {sec.code && (
              <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
                <div className="flex items-center justify-between border-b border-border/70 px-3.5 py-2 text-[11px] text-muted-foreground">
                  <span className="font-mono uppercase">{sec.code.lang}</span>
                  <CopyButton text={sec.code.snippet} label={sec.code.lang} />
                </div>
                <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
                  <code>{sec.code.snippet}</code>
                </pre>
              </div>
            )}
          </section>
        ))}
      </article>

      {(relatedTools.length > 0 || relatedTemplates.length > 0) && (
        <section className="mt-10 space-y-5 border-t border-border pt-8">
          {relatedTools.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Tools Terkait di Katalog
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {relatedTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    href={`/tools/${tool.slug}`}
                    className="card flex items-center gap-3 p-3.5 transition-colors hover:border-accent/40"
                  >
                    <ToolLogo url={tool.url} name={tool.name} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{tool.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{tool.categoryName}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {relatedTemplates.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Starter Template Terkait
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {relatedTemplates.map((tpl) => (
                  <Link
                    key={tpl.slug}
                    href={`/templates/${tpl.slug}`}
                    className="card block p-4 transition-colors hover:border-accent/40"
                  >
                    <p className="text-sm font-semibold">{tpl.name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{tpl.tagline}</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <CustomServiceCta />
    </div>
  );
}
