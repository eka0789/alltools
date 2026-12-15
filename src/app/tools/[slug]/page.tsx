import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import {
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  GitCommitHorizontal,
  Link2,
  Star,
  TriangleAlert,
} from "lucide-react";

// Frozen at module load — the maintenance badge is a coarse (6/12-month)
// signal, so a per-instance timestamp is plenty accurate and keeps render
// pure for the compiler lint.
const MAINTENANCE_NOW = Date.now();

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.15c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.35.96.11-.75.4-1.25.72-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.78 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.26 5.66.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.55A11.52 11.52 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}
import { ToolLogo } from "@/components/tool-logo";
import { PricingBadge } from "@/components/tool-card";
import { FavoriteButton } from "@/components/favorite-button";
import { CompareButton } from "@/components/compare-button";
import { FeedbackButton } from "@/components/feedback-button";
import { TrackedOutboundLink } from "@/components/tracked-outbound-link";
import { CopyButton } from "@/components/copy-button";
import { RecentlyViewedStrip, RecentlyViewedTracker } from "@/components/recently-viewed";
import { TrackView } from "@/components/track-view";
import { ToolCommunity } from "@/components/tool-community";
import { LocalizedText } from "@/components/localized-text";
import { getToolBySlug, getCatalog } from "@/lib/data";
import { getToolReviewAggregate } from "@/lib/tool-community";
import { lookupRedirect } from "@/lib/redirects";
import { PLATFORM_LABEL, type Platform } from "@/data/types";
import { TASK_BY_SLUG } from "@/data/tasks";
import { formatCompact, formatDate, formatNumberExact, monthsSince } from "@/lib/slug";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbSchema } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const revalidate = 120;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return { title: "Tool not found" };
  const title = tool.seoTitle || `${tool.name} — ${tool.categoryName}`;
  const description = tool.seoDescription || tool.description;
  return {
    title,
    description,
    alternates: { canonical: `/tools/${tool.slug}` },
    ...(tool.seoNoindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      title: tool.seoTitle || `${tool.name} — AktifKoding`,
      description,
      type: "website",
      url: `/tools/${tool.slug}`,
    },
  };
}

function LinkButton({
  href,
  icon,
  children,
  external,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="btn-secondary"
    >
      {icon}
      {children}
    </a>
  );
}

function MetaRow({ label, children }: { label: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-2.5 last:border-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium">{children}</dd>
    </div>
  );
}

export default async function ToolPage({ params }: Props) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) {
    // Slug changed by an admin? Serve the recorded permanent redirect.
    const target = await lookupRedirect(`/tools/${slug}`);
    if (target) permanentRedirect(target);
    notFound();
  }
  if (tool.status === "deprecated") notFound();

  const catalog = getCatalog();
  const resolve = (slugs: string[]) =>
    slugs.map((s) => catalog.bySlug.get(s)).filter((t): t is NonNullable<typeof t> => !!t);
  const alternatives = resolve(tool.alternatives);
  const related = resolve(tool.relatedTools);
  const reviewAggregate = await getToolReviewAggregate(tool.slug);

  // Only emit an Offer when it is factually expressible: free = price 0.
  // Freemium/paid would need a real price we don't claim to know, and an
  // Offer without a price is invalid for Google rich results.
  const pageUrl = absoluteUrl(`/tools/${tool.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: tool.name,
    description: tool.description,
    url: tool.url,
    mainEntityOfPage: pageUrl,
    applicationCategory: tool.categoryName,
    ...(tool.platforms.length > 0 ? { operatingSystem: tool.platforms.join(", ") } : {}),
    ...(tool.openSource ? { license: "https://opensource.org/licenses" } : {}),
    ...(tool.pricing === "free"
      ? { offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }
      : {}),
    ...(reviewAggregate.reviewCount > 0 && reviewAggregate.avgRating !== null
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: reviewAggregate.avgRating,
            reviewCount: reviewAggregate.reviewCount,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
  const breadcrumbLd = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Categories", path: "/categories" },
    { name: tool.categoryName, path: `/categories/${tool.categorySlug}` },
    { name: tool.name, path: `/tools/${tool.slug}` },
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbLd} />

      <nav className="mb-6 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href="/categories" className="hover:text-foreground">Categories</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/categories/${tool.categorySlug}`} className="hover:text-foreground">
          {tool.categoryName}
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-foreground">{tool.name}</span>
      </nav>

      <RecentlyViewedTracker slug={tool.slug} />
      <TrackView slug={tool.slug} />

      {/* Header */}
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <ToolLogo url={tool.url} name={tool.name} size="lg" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{tool.name}</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              {tool.description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <Link
                href={`/categories/${tool.categorySlug}`}
                className="tag-badge hover:text-accent"
              >
                {tool.categoryName}
              </Link>
              {tool.subcategoryName && <span className="tag-badge">{tool.subcategoryName}</span>}
              {tool.openSource && <span className="tag-badge">Open Source</span>}
              {tool.selfHosted && <span className="tag-badge">Self-hostable</span>}
              <PricingBadge pricing={tool.pricing} />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <TrackedOutboundLink
            href={tool.url}
            slug={tool.slug}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary"
          >
            Open Website
            <ArrowUpRight className="h-4 w-4" />
          </TrackedOutboundLink>
          {tool.githubUrl && (
            <LinkButton href={tool.githubUrl} icon={<GithubIcon className="h-4 w-4" />} external>
              GitHub
            </LinkButton>
          )}
          {tool.documentationUrl && (
            <LinkButton href={tool.documentationUrl} icon={<BookOpen className="h-4 w-4" />} external>
              Docs
            </LinkButton>
          )}
          <FavoriteButton slug={tool.slug} name={tool.name} variant="button" />
          <CompareButton slug={tool.slug} name={tool.name} variant="button" />
        </div>
      </div>

      {/* Directory notice */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5">
          <Link2 className="h-3 w-3" />
          AktifKoding is a directory — this link opens the official {tool.name} website.
          {tool.verified ? (
            <span className="inline-flex items-center gap-1 text-success">
              <CheckCircle2 className="h-3 w-3" />
              Link verified {tool.lastVerifiedAt ? formatDate(tool.lastVerifiedAt) : ""}
            </span>
          ) : (
            <span>Link pending verification</span>
          )}
        </p>
        <FeedbackButton slug={tool.slug} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Installation */}
          {tool.installCommand && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Get started
              </h2>
              <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-border bg-muted px-3.5 py-2.5">
                <code className="min-w-0 overflow-x-auto whitespace-pre text-sm">
                  <span className="select-none text-muted-foreground">$ </span>
                  {tool.installCommand}
                </code>
                <CopyButton text={tool.installCommand} label="command" />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                Official install command — always check the documentation for your platform.
              </p>
            </section>
          )}

          {/* Real-world use cases (P1) */}
          {tool.realUseCases.length > 0 && (
            <section className="card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  <Briefcase className="h-4 w-4 text-accent" />
                  <LocalizedText id="Contoh penggunaan nyata" en="Real-world use cases" />
                </h2>
                <span className="text-[11px] text-muted-foreground">
                  <LocalizedText id="Terverifikasi dari sumber publik" en="Verified from public sources" />
                </span>
              </div>
              <div className="mt-4 space-y-4">
                {tool.realUseCases.map((uc) => (
                  <article
                    key={uc.title}
                    className="rounded-xl border border-border bg-background/60 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-foreground">{uc.title}</h3>
                      <span className="tag-badge shrink-0">{uc.role}</span>
                    </div>
                    <dl className="mt-3 space-y-2 text-xs leading-relaxed">
                      <div>
                        <dt className="inline font-semibold text-foreground">
                          <LocalizedText id="Masalah: " en="Problem: " />
                        </dt>
                        <dd className="inline text-muted-foreground">{uc.problem}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-foreground">
                          <LocalizedText id="Workflow: " en="Workflow: " />
                        </dt>
                        <dd className="inline text-muted-foreground">{uc.workflow}</dd>
                      </div>
                      <div>
                        <dt className="inline font-semibold text-success">
                          <LocalizedText id="Hasil: " en="Outcome: " />
                        </dt>
                        <dd className="inline text-foreground/90">{uc.outcome}</dd>
                      </div>
                    </dl>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {(uc.stack ?? []).map((item) => (
                          <span key={item} className="tag-badge">
                            {item}
                          </span>
                        ))}
                      </div>
                      <a
                        href={uc.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                      >
                        <LocalizedText id="Sumber publik" en="Public source" />
                        <ExternalLink className="h-3 w-3" />
                        {uc.verifiedAt && (
                          <span className="text-muted-foreground">({uc.verifiedAt})</span>
                        )}
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* Useful for */}
          {(tool.useCases.length > 0 || tool.tasks.length > 0) && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                <LocalizedText id="Cocok untuk" en="Useful for" />
              </h2>
              {tool.tasks.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {tool.tasks.map((taskSlug) => {
                    const task = TASK_BY_SLUG.get(taskSlug);
                    return (
                      <Link
                        key={taskSlug}
                        href={`/tools?task=${encodeURIComponent(taskSlug)}`}
                        className="chip text-xs hover:border-accent hover:text-accent"
                        title={task?.description}
                      >
                        {task?.shortLabel ?? taskSlug}
                      </Link>
                    );
                  })}
                </div>
              )}
              {tool.useCases.length > 0 && (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {tool.useCases.map((u) => (
                    <li key={u} className="flex items-start gap-2 text-sm">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      {u}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* Strengths & trade-offs — the decision aid */}
          {(tool.pros.length > 0 || tool.cons.length > 0) && (
            <section className="card p-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                <LocalizedText id="Kelebihan & Trade-off" en="Strengths & trade-offs" />
              </h2>
              <div className="mt-3 grid gap-6 sm:grid-cols-2">
                {tool.pros.length > 0 && (
                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-success">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <LocalizedText id="Kelebihan utama" en="Where it shines" />
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {tool.pros.map((p) => (
                        <li key={p} className="flex items-start gap-2 text-sm">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success/80" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {tool.cons.length > 0 && (
                  <div>
                    <h3 className="flex items-center gap-1.5 text-xs font-semibold text-warning">
                      <TriangleAlert className="h-3.5 w-3.5" />
                      <LocalizedText id="Perlu diperhatikan" en="Watch out for" />
                    </h3>
                    <ul className="mt-2 space-y-2">
                      {tool.cons.map((c) => (
                        <li key={c} className="flex items-start gap-2 text-sm">
                          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning/80" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                Editorial assessment — verify against your own requirements before committing.
              </p>
            </section>
          )}

          {/* Alternatives */}
          {alternatives.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold tracking-tight">
                <LocalizedText id={`Alternatif untuk ${tool.name}`} en={`Alternatives to ${tool.name}`} />
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {alternatives.map((alt) => (
                  <Link
                    key={alt.slug}
                    href={`/tools/${alt.slug}`}
                    className="card flex items-center gap-3 p-3.5 transition-colors hover:border-accent/40"
                  >
                    <ToolLogo url={alt.url} name={alt.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{alt.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {alt.description}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Related */}
          {related.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold tracking-tight">
                <LocalizedText id="Tools Terkait" en="Related Tools" />
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {related.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/tools/${rel.slug}`}
                    className="card flex items-center gap-3 p-3.5 transition-colors hover:border-accent/40"
                  >
                    <ToolLogo url={rel.url} name={rel.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{rel.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {rel.description}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Community Upvotes & Developer Reviews */}
          <ToolCommunity slug={tool.slug} toolName={tool.name} />
        </div>

        {/* Meta sidebar */}
        <aside>
          <div className="card p-5 lg:sticky lg:top-20">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              <LocalizedText id="Detail Tool" en="Details" />
            </h2>
            <dl className="mt-2">
              <MetaRow label={<LocalizedText id="Kategori" en="Category" />}>
                <Link href={`/categories/${tool.categorySlug}`} className="hover:text-accent">
                  {tool.categoryName}
                </Link>
              </MetaRow>
              {tool.subcategoryName && (
                <MetaRow label={<LocalizedText id="Subkategori" en="Subcategory" />}>
                  {tool.subcategoryName}
                </MetaRow>
              )}
              <MetaRow label={<LocalizedText id="Harga" en="Pricing" />}>
                <PricingBadge pricing={tool.pricing} />
              </MetaRow>
              <MetaRow label="Open Source">
                {tool.openSource ? <LocalizedText id="Ya" en="Yes" /> : <LocalizedText id="Tidak" en="No" />}
              </MetaRow>
              {tool.githubStars !== null && (
                <MetaRow label="GitHub stars">
                  <a
                    href={tool.githubUrl ?? undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-warning hover:text-accent"
                    title={`${formatNumberExact(tool.githubStars)} GitHub stars — live data from the GitHub API via the stats refresh job`}
                  >
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {formatCompact(tool.githubStars)}
                  </a>
                </MetaRow>
              )}
              {tool.githubLicense && <MetaRow label="License">{tool.githubLicense}</MetaRow>}
              {tool.githubPushedAt !== null && (
                <MetaRow label="Maintenance">
                  {(() => {
                    const months = monthsSince(tool.githubPushedAt, MAINTENANCE_NOW);
                    const label = formatDate(tool.githubPushedAt);
                    if (months < 6) {
                      return (
                        <span
                          className="inline-flex items-center gap-1 text-success"
                          title={`Last code push ${label}`}
                        >
                          <GitCommitHorizontal className="h-3.5 w-3.5" />
                          Actively maintained
                        </span>
                      );
                    }
                    if (months < 12) {
                      return (
                        <span className="inline-flex items-center gap-1" title={`Last code push ${label}`}>
                          <GitCommitHorizontal className="h-3.5 w-3.5" />
                          Last push {months} mo ago
                        </span>
                      );
                    }
                    return (
                      <span
                        className="inline-flex items-center gap-1 text-warning"
                        title={`Last code push ${label} — verify the project is still maintained`}
                      >
                        <TriangleAlert className="h-3.5 w-3.5" />
                        Maintenance uncertain
                      </span>
                    );
                  })()}
                </MetaRow>
              )}
              <MetaRow label="Self-hostable">
                {tool.selfHosted ? <LocalizedText id="Ya" en="Yes" /> : <LocalizedText id="Tidak" en="No" />}
              </MetaRow>
              {tool.platforms.length > 0 && (
                <MetaRow label={<LocalizedText id="Platform" en="Platforms" />}>
                  {tool.platforms
                    .map((p) => PLATFORM_LABEL[p as Platform] ?? p)
                    .join(" · ")}
                </MetaRow>
              )}
              {tool.languages.length > 0 && (
                <MetaRow label={<LocalizedText id="Bahasa" en="Languages" />}>
                  <span className="flex flex-wrap justify-end gap-1">
                    {tool.languages.map((l) => (
                      <Link key={l} href={`/search?lang=${encodeURIComponent(l)}`} className="tag-badge hover:text-accent">
                        {l}
                      </Link>
                    ))}
                  </span>
                </MetaRow>
              )}
              {tool.frameworks.length > 0 && (
                <MetaRow label={<LocalizedText id="Framework" en="Frameworks" />}>
                  <span className="flex flex-wrap justify-end gap-1">
                    {tool.frameworks.map((f) => (
                      <Link key={f} href={`/search?framework=${encodeURIComponent(f)}`} className="tag-badge hover:text-accent">
                        {f}
                      </Link>
                    ))}
                  </span>
                </MetaRow>
              )}
            </dl>
            {tool.tags.length > 0 && (
              <>
                <h3 className="mt-5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Tags
                </h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {tool.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/search?tag=${encodeURIComponent(tag)}`}
                      className="tag-badge hover:text-accent"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </>
            )}
            <p className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground">
              Metadata is editorially curated and periodically re-verified.
              Always confirm pricing on the official website.
            </p>
          </div>
        </aside>
      </div>

      <RecentlyViewedStrip exclude={tool.slug} />
    </div>
  );
}
