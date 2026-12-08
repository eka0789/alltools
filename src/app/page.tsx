import Link from "next/link";
import { ArrowRight, CheckCircle2, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { SearchBox } from "@/components/search-box";
import { HeroVantaGlobe } from "@/components/hero-vanta-globe";
import { RoughHighlight } from "@/components/rough-highlight";
import { LottieFeature } from "@/components/lottie-feature";
import { ScrollWordReveal } from "@/components/scroll-word-reveal";
import { MotionCard } from "@/components/motion-card";
import toolkitLoopAnimation from "@/data/lottie/toolkit-loop.json";
import { ToolCard, ToolCardCompact } from "@/components/tool-card";
import { CategoryIcon } from "@/components/category-icon";
import { JsonLd } from "@/components/json-ld";
import { LocalizedText } from "@/components/localized-text";
import { getCatalog } from "@/lib/data";
import { STACKS } from "@/lib/stacks";
import { COLLECTIONS } from "@/data/collections";
import { buildOrganizationSchema, buildWebSiteSchema } from "@/lib/seo";
import { SITE_CONTACT } from "@/lib/site";

export const revalidate = 120;

const POPULAR_SEARCHES = ["JSON", "API", "Regex", "Docker", "Git", "AI", "SQL"];

const UTILITY_LINKS = [
  { label: "JSON", q: "json formatter" },
  { label: "Regex", q: "regex tester" },
  { label: "JWT", q: "jwt decoder" },
  { label: "Base64", q: "base64" },
  { label: "SQL", q: "sql formatter" },
  { label: "Colors", q: "color palette" },
  { label: "CSS", q: "css generator" },
  { label: "Converters", q: "convert" },
];

const AI_LINKS = [
  { label: "AI Coding", href: "/search?category=ai&sub=ai-coding" },
  { label: "AI Models & APIs", href: "/search?category=ai&sub=ai-models" },
  { label: "Agent Frameworks", href: "/search?category=ai&sub=ai-frameworks" },
  { label: "Vector DB", href: "/search?category=ai&sub=vector-db" },
  { label: "MCP", href: "/search?category=ai&sub=mcp" },
];

function SectionHeading({
  title,
  href,
  linkLabel,
}: {
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <ScrollWordReveal
        text={title}
        as="h2"
        className="text-lg font-semibold tracking-tight"
      />
      {href && (
        <Link
          href={href}
          className="-my-2 inline-flex min-h-9 items-center gap-1 rounded-lg py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          {linkLabel ?? "View all"}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}

export default function HomePage() {
  const { featured, categories, recent, tools, total, popular } = getCatalog();
  const homeCats = categories
    .filter((c) => c.homeOrder !== null)
    .sort((a, b) => (a.homeOrder ?? 0) - (b.homeOrder ?? 0));
  // Trending ranked by real GitHub stars (fallback: catalog order for
  // repos the stats job hasn't covered yet) — not synthetic dates.
  const trending = tools
    .filter(
      (t) => t.status === "active" && t.openSource && t.tags.includes("trending"),
    )
    .sort(
      (a, b) =>
        (b.githubStars ?? 0) - (a.githubStars ?? 0) ||
        b.createdAt - a.createdAt,
    )
    .slice(0, 8);

  return (
    <div>
      <JsonLd data={buildOrganizationSchema()} />
      <JsonLd data={buildWebSiteSchema()} />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border bg-background">
        <div className="hero-grid absolute inset-0" aria-hidden />
        <HeroVantaGlobe />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-16 sm:pt-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card/90 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm">
              <Sparkles className="h-3 w-3 text-accent" />
              AktifKoding · Developer Tools &amp; AI Productivity Platform
            </p>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              AktifKoding — Developer Tools &amp; AI Productivity,{" "}
              <RoughHighlight type="highlight" delayMs={200} className="text-accent">
                In One Place.
              </RoughHighlight>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
              Discover {total.toLocaleString()} curated developer tools, generate boilerplates and
              configs in your browser, download production templates, and review code with AI —
              built for developers, students, freelancers, and engineering teams.
            </p>
            <div className="mt-7">
              <SearchBox size="lg" />
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Link href="/tools" className="btn-primary text-xs sm:text-sm">
                <LocalizedText
                  id={`Jelajahi ${total.toLocaleString()} Tools`}
                  en={`Explore ${total.toLocaleString()} Tools`}
                />
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link href="/ai-review" className="btn-secondary text-xs sm:text-sm">
                <LocalizedText id="Coba AI Code Review" en="Try AI Code Review" />
              </Link>
              <Link href="/order" className="btn-secondary text-xs sm:text-sm">
                <LocalizedText id="Order Proyek Kustom" en="Order Custom Project" />
              </Link>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-muted-foreground">Popular searches:</span>
              {POPULAR_SEARCHES.map((s) => (
                <Link key={s} href={`/search?q=${encodeURIComponent(s)}`} className="chip">
                  {s}
                </Link>
              ))}
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              {total.toLocaleString()} curated tools · {categories.length}{" "}
              categories · automated link health checks · privacy-first browser generators
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link href="/templates" className="chip">
                Project Templates
              </Link>
              <Link href="/generators/boilerplate" className="chip">
                Boilerplate Generator
              </Link>
              <Link href="/generators/api-docs" className="chip">
                API Docs Builder
              </Link>
              <Link href="/ai-review" className="chip">
                AI Code Review
              </Link>
              <Link href="/generators/deployment" className="chip">
                Deploy Config
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* AktifKoding Pro Showcase — direct access to templates, generators & AI review */}
      <section className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-border bg-card/80 p-1.5 shadow-sm">
                <LottieFeature
                  animationData={toolkitLoopAnimation}
                  speed={0.45}
                  loop
                  ariaLabel="Animasi AktifKoding Pro Toolkit"
                  className="h-full w-full"
                />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  AktifKoding Pro Toolkit
                </p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">
                  Not just a directory —{" "}
                  <RoughHighlight type="underline" delayMs={150} strokeWidth={2.4}>
                    ship faster
                  </RoughHighlight>{" "}
                  with built-in developer tools
                </h2>
              </div>
            </div>
            <Link
              href="/pricing"
              className="-my-2.5 inline-flex min-h-11 shrink-0 items-center gap-1 self-start rounded-lg py-2.5 text-sm font-medium text-accent hover:underline sm:self-end"
            >
              See Pro &amp; Team plans
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <MotionCard index={0} className="h-full">
              <Link href="/templates" className="card group flex h-full flex-col p-4 transition-colors hover:border-accent/50 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold group-hover:text-accent">Project Templates</span>
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                    Free &amp; Pro
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Production-ready Next.js SaaS, Express Clean Architecture, Admin Dashboard &amp; API starters with live file preview.
                </p>
              </Link>
            </MotionCard>
            <MotionCard index={1} className="h-full">
              <Link href="/generators/boilerplate" className="card group flex h-full flex-col p-4 transition-colors hover:border-accent/50 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold group-hover:text-accent">Boilerplate Generator</span>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                    Free
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Combine Next.js, Vite, Express, Hono, or FastAPI with Postgres/MySQL/SQLite, Auth &amp; Docker — download as ZIP.
                </p>
              </Link>
            </MotionCard>
            <MotionCard index={2} className="h-full">
              <Link href="/ai-review" className="card group flex h-full flex-col p-4 transition-colors hover:border-accent/50 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold group-hover:text-accent">AI Code Review</span>
                  <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                    3×/day Free
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Detect security bugs, SQLi, XSS, performance issues with line numbers, copyable fixes &amp; Markdown reports.
                </p>
              </Link>
            </MotionCard>
            <MotionCard index={3} className="h-full">
              <Link href="/generators" className="card group flex h-full flex-col p-4 transition-colors hover:border-accent/50 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold group-hover:text-accent">API Docs &amp; Deploy</span>
                  <span className="rounded-full bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
                    Browser-only
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Generate OpenAPI 3.1 specs, Markdown API docs, Dockerfiles, Nginx/Caddy &amp; GitHub Actions locally.
                </p>
              </Link>
            </MotionCard>
          </div>
        </div>
      </section>

      {/* Popular on AktifKoding — real outbound clicks; hidden until there is
          honest click data, so a fresh deployment doesn't fake it. */}
      {popular.length >= 4 && (
        <section className="mx-auto max-w-6xl px-4 pt-12">
          <SectionHeading
            title="Popular on AktifKoding"
            href="/tools?sort=popular"
            linkLabel="See all popular"
          />
          <p className="-mt-3 mb-4 text-xs text-muted-foreground">
            Ranked by the tools visitors actually open — weekly first.
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((tool, index) => (
              <ToolCardCompact key={tool.slug} tool={tool} index={index} />
            ))}
          </div>
        </section>
      )}

      {/* Editor's Picks (editorial featured flag — not a ranking) */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeading title="Editor's Picks" href="/tools" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featured.slice(0, 8).map((tool, index) => (
            <ToolCard key={tool.slug} tool={tool} index={index} />
          ))}
        </div>
      </section>

      {/* Trending Open Source */}
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <SectionHeading
          title="Trending Open Source"
          href="/search?tag=trending&oss=1"
          linkLabel="See all trending"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {trending.map((tool, index) => (
            <ToolCardCompact key={tool.slug} tool={tool} index={index} />
          ))}
        </div>
      </section>

      {/* Browse Categories */}
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <SectionHeading title="Browse Categories" href="/categories" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {homeCats.map((cat, index) => (
              <MotionCard key={cat.slug} index={index} hoverY={-3} className="h-full">
                <Link
                  href={`/categories/${cat.slug}`}
                  className="card flex h-full flex-col gap-2 p-4 transition-colors hover:border-accent/40 hover:shadow-sm"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
                    <CategoryIcon name={cat.icon} />
                  </span>
                  <span className="text-sm font-medium leading-tight">{cat.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {cat.toolCount} tools
                  </span>
                </Link>
              </MotionCard>
            ))}
          </div>
        </div>
      </section>

      {/* Developer Utilities */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeading title="Developer Utilities" />
        <div className="flex flex-wrap gap-2">
          {UTILITY_LINKS.map((u) => (
            <Link key={u.label} href={`/search?q=${encodeURIComponent(u.q)}`} className="chip">
              {u.label}
            </Link>
          ))}
        </div>
        <div className="mt-10">
          <SectionHeading title="AI Developer Tools" href="/search?category=ai" />
          <div className="flex flex-wrap gap-2">
            {AI_LINKS.map((u) => (
              <Link key={u.label} href={u.href} className="chip">
                {u.label}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Curated Collections */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeading
          title="Curated Collections"
          href="/collections"
          linkLabel="All collections"
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COLLECTIONS.map((c, index) => (
            <MotionCard key={c.slug} index={index} hoverY={-3} className="h-full">
              <Link
                href={`/collections/${c.slug}`}
                className="card flex h-full items-start gap-3 p-4 transition-colors hover:border-accent/40 hover:shadow-sm"
              >
                <span className="text-2xl" aria-hidden>{c.emoji}</span>
                <span>
                  <span className="block text-sm font-medium leading-tight">{c.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{c.tagline}</span>
                </span>
              </Link>
            </MotionCard>
          ))}
        </div>
      </section>

      {/* Explore by Stack */}
      <section className="border-y border-border bg-muted/40">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <SectionHeading
            title="Explore by Stack"
            href="/stacks"
            linkLabel="All stacks"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {STACKS.slice(0, 10).map((stack, index) => (
              <MotionCard key={stack.slug} index={index} hoverY={-3} className="h-full">
                <Link
                  href={`/stacks/${stack.slug}`}
                  className="card block h-full p-4 transition-colors hover:border-accent/40 hover:shadow-sm"
                >
                  <span className="block text-sm font-medium">{stack.name}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {stack.description}
                  </span>
                </Link>
              </MotionCard>
            ))}
          </div>
        </div>
      </section>

      {/* Latest in the Catalog */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <SectionHeading title="Latest in the Catalog" href="/tools?sort=newest" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {recent.map((tool, index) => (
            <ToolCardCompact key={tool.slug} tool={tool} index={index} />
          ))}
        </div>
      </section>

      {/* Platform Trust, Transparency & Conversion CTA */}
      <section className="border-t border-border bg-muted/30">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                <LocalizedText
                  id="Dibangun untuk Alur Kerja Nyata"
                  en="Built for Real Engineering Workflows"
                />
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight">
                <LocalizedText
                  id="Mengapa developer memilih AktifKoding"
                  en="Why developers choose AktifKoding"
                />
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                AktifKoding combines an editorially curated developer directory with practical
                workflow tools so you spend less time searching and wiring boilerplate, and more time
                shipping reliable software.
              </p>
              <ul className="mt-5 grid gap-2.5 text-sm sm:grid-cols-2">
                <li className="flex items-start gap-2 text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  <span>Verified official URLs &amp; automated link checks</span>
                </li>
                <li className="flex items-start gap-2 text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  <span>Browser-only generators (your config stays local)</span>
                </li>
                <li className="flex items-start gap-2 text-muted-foreground">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  <span>Real GitHub stars, licenses &amp; maintenance signals</span>
                </li>
                <li className="flex items-start gap-2 text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                  <span>Public JSON API, CLI &amp; IDE MCP integration</span>
                </li>
              </ul>
            </div>

            <div className="card-glow p-6">
              <h3 className="text-base font-semibold">
                Ready to build faster with AktifKoding?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                Start free in the directory and browser generators, unlock unlimited AI Code Review
                &amp; all project templates with Pro Lifetime, or request custom engineering support.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link href="/pricing" className="btn-primary text-xs">
                  See Pro &amp; Team Plans
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link href="/order" className="btn-secondary text-xs">
                  Order Custom Project
                </Link>
                <Link href="/contact" className="btn-secondary text-xs">
                  <Mail className="h-3.5 w-3.5" />
                  Contact Support
                </Link>
              </div>
              <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                Questions? Email{" "}
                <a href={`mailto:${SITE_CONTACT.email}`} className="text-accent hover:underline">
                  {SITE_CONTACT.email}
                </a>{" "}
                or read{" "}
                <Link href="/about" className="text-accent hover:underline">
                  About &amp; Data Policy
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
