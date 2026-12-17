import Link from "next/link";
import Image from "next/image";
import { getCatalog } from "@/lib/data";
import { SITE_BRAND, SITE_CONTACT } from "@/lib/site";
import { LocalizedText } from "@/components/localized-text";
import { MonetagSupportLink } from "@/components/monetag-support-link";

export function Footer() {
  const { categories, total } = getCatalog();
  const topCats = categories.slice(0, 8);

  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt="AktifKoding Logo"
                width={28}
                height={28}
                loading="lazy"
                className="h-7 w-7 rounded-lg object-cover"
              />
              <span className="text-sm font-semibold">{SITE_BRAND.name}</span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-muted-foreground">
              {SITE_BRAND.category}. {total.toLocaleString()} curated developer tools, browser-only
              generators, project templates, and AI code review — built for developers, students,
              freelancers, and engineering teams.
            </p>
            <p className="mt-3 text-xs text-muted-foreground">
              Support:{" "}
              <a
                href={`mailto:${SITE_CONTACT.email}`}
                className="text-accent hover:underline"
              >
                {SITE_CONTACT.email}
              </a>
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Directory entries belong to their respective owners and link to official sources.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <LocalizedText id="Direktori" en="Directory" />
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/tools" className="text-muted-foreground hover:text-foreground">All Developer Tools</Link></li>
              {topCats.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/categories/${c.slug}`}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
              <li><Link href="/categories" className="text-muted-foreground hover:text-foreground">All Categories</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <LocalizedText id="Platform & Tools" en="Platform & Tools" />
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/templates" className="text-muted-foreground hover:text-foreground">Project Templates</Link></li>
              <li><Link href="/generators" className="text-muted-foreground hover:text-foreground">All Generators</Link></li>
              <li><Link href="/generators/boilerplate" className="text-muted-foreground hover:text-foreground">Boilerplate Generator</Link></li>
              <li><Link href="/generators/api-docs" className="text-muted-foreground hover:text-foreground">API Docs Builder</Link></li>
              <li><Link href="/generators/deployment" className="text-muted-foreground hover:text-foreground">Deployment Config Generator</Link></li>
              <li><Link href="/ai-review" className="text-muted-foreground hover:text-foreground">AI Code Review</Link></li>
              <li><Link href="/ai-chat" className="text-muted-foreground hover:text-foreground">DevDict AI Chat</Link></li>
              <li><Link href="/snippets" className="text-muted-foreground hover:text-foreground">Code Snippets &amp; AI Rules</Link></li>
              <li><Link href="/guides" className="text-muted-foreground hover:text-foreground">Technical Guides</Link></li>
              <li><Link href="/developers" className="text-muted-foreground hover:text-foreground">Documentation (API &amp; MCP)</Link></li>
              <li><Link href="/stacks" className="text-muted-foreground hover:text-foreground">Stack Explorer</Link></li>
              <li><Link href="/showcase" className="text-muted-foreground hover:text-foreground">Developer Showcase</Link></li>
              <li><Link href="/collections" className="text-muted-foreground hover:text-foreground">Collections</Link></li>
              <li><Link href="/glossary" className="text-muted-foreground hover:text-foreground">Developer Glossary</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <LocalizedText id="Perusahaan & Legal" en="Company & Legal" />
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/about" className="text-muted-foreground hover:text-foreground">About AktifKoding</Link></li>
              <li><Link href="/contact" className="text-muted-foreground hover:text-foreground">Contact &amp; Support</Link></li>
              <li><Link href="/order" className="text-muted-foreground hover:text-foreground">Order Custom Project</Link></li>
              <li><Link href="/pricing" className="text-muted-foreground hover:text-foreground">Pricing &amp; Plans</Link></li>
              <li><Link href="/submit" className="text-muted-foreground hover:text-foreground">Submit a Tool</Link></li>
              <li><Link href="/portfolio" className="text-muted-foreground hover:text-foreground">Portfolio &amp; Case Studies</Link></li>
              <li><Link href="/affiliates" className="text-muted-foreground hover:text-foreground">Affiliate Program (20%)</Link></li>
              <li><Link href="/sponsors/apply" className="text-muted-foreground hover:text-foreground">Vendor Sponsorship</Link></li>
              <li><MonetagSupportLink slot="footer" /></li>
              <li><Link href="/privacy" className="text-muted-foreground hover:text-foreground">Privacy Policy</Link></li>
              <li><Link href="/terms" className="text-muted-foreground hover:text-foreground">Terms of Service</Link></li>
              <li><a href="/feed.xml" className="text-muted-foreground hover:text-foreground">RSS Feed</a></li>
              <li><a href="/llms.txt" className="text-muted-foreground hover:text-foreground">llms.txt</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} AktifKoding. Not affiliated with any listed third-party tool.</span>
          <span>Developer Tools &amp; AI Productivity Platform</span>
        </div>
      </div>
    </footer>
  );
}
