import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/data";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbSchema, buildOrganizationSchema } from "@/lib/seo";
import { SITE_BRAND, SITE_CONTACT } from "@/lib/site";

export const metadata: Metadata = {
  title: "About AktifKoding & Data Policy",
  description:
    "AktifKoding is a developer tools and AI productivity platform: curated dev tools directory, browser-only code generators, project templates, and AI code review.",
  alternates: { canonical: "/about" },
};

// Shows the live tool/category totals from the catalog.
export const revalidate = 120;

export default function AboutPage() {
  const { total, categories } = getCatalog();
  const breadcrumbLd = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "About", path: "/about" },
  ]);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <JsonLd data={buildOrganizationSchema()} />
      <JsonLd data={breadcrumbLd} />

      <nav className="mb-6 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="inline-flex min-h-6 items-center hover:text-foreground">Home</Link>
        <span className="mx-1.5">/</span>
        <span className="text-foreground">About</span>
      </nav>

      <h1 className="text-2xl font-bold tracking-tight">About AktifKoding</h1>
      <div className="mt-6 space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>
          <strong className="text-foreground">
            {SITE_BRAND.name} — {SITE_BRAND.category}
          </strong>{" "}
          helps developers, programmers, students, freelancers, and engineering teams discover
          reliable tools and ship software faster. Rather than cloning third-party utilities,
          AktifKoding curates, categorizes, and verifies official developer tools while providing
          built-in browser generators, starter templates, AI code review, and custom project
          collaboration.
        </p>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-foreground">What AktifKoding provides</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-foreground">Curated Tools Directory:</strong>{" "}
              {total.toLocaleString()} curated tools across {categories.length} categories with
              fuzzy search, task-based intents, tags, pricing, platforms, docs, and GitHub signals.
            </li>
            <li>
              <strong className="text-foreground">Browser-Side Generators:</strong>{" "}
              <Link href="/generators" className="text-accent hover:underline">
                Boilerplate, OpenAPI 3.1, deployment configs, JSON-to-schema, ERD, regex, cron, and quick DevTools
              </Link>{" "}
              running locally in your browser.
            </li>
            <li>
              <strong className="text-foreground">Project Templates &amp; AI Review:</strong>{" "}
              <Link href="/templates" className="text-accent hover:underline">
                Production templates
              </Link>{" "}
              with live file preview and{" "}
              <Link href="/ai-review" className="text-accent hover:underline">
                AI Code Review
              </Link>{" "}
              for security and code quality checks.
            </li>
            <li>
              <strong className="text-foreground">Stack Explorer, API &amp; MCP:</strong>{" "}
              <Link href="/stacks" className="text-accent hover:underline">
                Stack Explorer
              </Link>{" "}
              plus free{" "}
              <Link href="/developers" className="text-accent hover:underline">
                Public JSON API &amp; MCP server
              </Link>
              .
            </li>
          </ul>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-foreground">What AktifKoding is not</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>A clone or iframe wrapper — every “Open Website” action opens the official vendor site.</li>
            <li>
              A pay-to-rank directory — sponsored placements are always explicitly labeled{" "}
              <strong>Sponsored</strong> and never alter editorial assessments.
            </li>
            <li>
              A source of fabricated metrics — we never display invented user counts, fake reviews,
              or synthetic popularity numbers.
            </li>
          </ul>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-foreground">Data quality &amp; submission guidelines</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Every directory entry must link to a real, official product or repository URL.</li>
            <li>URLs are periodically verified by an automated link health checker; broken links are flagged for review.</li>
            <li>Pricing, platform, and strengths/trade-offs metadata are kept conservative and factual.</li>
            <li>
              Community tool submissions via{" "}
              <Link href="/submit" className="text-accent hover:underline">
                /submit
              </Link>{" "}
              require duplicate-URL checks and moderator approval before publishing.
            </li>
          </ul>
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-foreground">Support, Contact &amp; Policies</h2>
          <p className="mt-2">
            AktifKoding is operated independently for the Indonesian and global developer community.
            For support, billing inquiries, partnership requests, or data removal requests:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              Email:{" "}
              <a href={`mailto:${SITE_CONTACT.email}`} className="text-accent hover:underline">
                {SITE_CONTACT.email}
              </a>
            </li>
            <li>
              Contact Form:{" "}
              <Link href="/contact" className="text-accent hover:underline">
                /contact
              </Link>
            </li>
            <li>
              Custom Development &amp; Bug Fixes:{" "}
              <Link href="/order" className="text-accent hover:underline">
                /order
              </Link>
            </li>
            <li>
              Legal:{" "}
              <Link href="/privacy" className="text-accent hover:underline">Privacy Policy</Link>
              {" · "}
              <Link href="/terms" className="text-accent hover:underline">Terms of Service</Link>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
