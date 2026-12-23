import Link from "next/link";
import { getCatalog } from "@/lib/data";
import { parseFilters, type SearchFilters, type SearchResult } from "@/lib/search";
import { TASK_BY_SLUG } from "@/data/tasks";

export interface BrowserSearchParams {
  q?: string;
  category?: string;
  sub?: string;
  pricing?: string;
  platform?: string;
  task?: string;
  tag?: string;
  lang?: string;
  framework?: string;
  oss?: string;
  selfhosted?: string;
  docs?: string;
  github?: string;
  free?: string;
  page?: string;
  sort?: string;
}

export function buildHref(
  current: BrowserSearchParams,
  patch: Partial<BrowserSearchParams>,
  basePath: string,
): string {
  const merged: Record<string, string> = {};
  for (const [k, v] of Object.entries(current)) {
    if (v !== undefined && v !== "") merged[k] = Array.isArray(v) ? v[0] : v;
  }
  // Changing any filter must reset to page 1 — keeping the old page number
  // lands users on an empty page of the narrowed result set. Pagination
  // links pass `page` explicitly in the patch, so they are unaffected.
  if (patch.page === undefined) delete merged.page;
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined || v === "") delete merged[k];
    else merged[k] = v;
  }
  const qs = new URLSearchParams(merged).toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

const PLATFORMS = [
  { key: "web", label: "Web" },
  { key: "desktop", label: "Desktop" },
  { key: "cli", label: "CLI" },
  { key: "mobile", label: "Mobile" },
  { key: "extension", label: "Extension" },
];

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-border py-4 first:pt-0 last:border-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <div className="flex flex-col items-start gap-1.5">{children}</div>
    </div>
  );
}

function FilterLink({
  href,
  active,
  children,
  count,
  title,
}: {
  href: string;
  active: boolean;
  children: React.ReactNode;
  count?: number;
  title?: string;
}) {
  return (
    <Link
      href={href}
      title={title}
      rel="nofollow"
      prefetch={false}
      className={`inline-flex min-h-6 items-center py-0.5 text-sm transition-colors ${
        active ? "font-medium text-accent" : "text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
      {count !== undefined && (
        <span className="ml-1.5 text-xs text-muted-foreground/70">{count}</span>
      )}
    </Link>
  );
}

import { MobileFilterDrawer } from "./mobile-filter-drawer";

export function Filters({
  params,
  basePath,
  facets,
  categories,
}: {
  params: BrowserSearchParams;
  basePath: string;
  facets: SearchResult["facets"];
  categories: { slug: string; name: string; toolCount: number }[];
}) {
  const filters = parseFilters(params as Record<string, string>);
  const cat = categories.find((c) => c.slug === filters.category);
  const activeCount = Object.values(filters).filter((v) => v !== undefined).length;
  const hasActive = activeCount > 0;
  const isFreeAndOss = filters.pricing === "free" && Boolean(filters.oss);
  const topTasks = facets.tasks.slice(0, 8);
  const moreTasks = facets.tasks.slice(8);
  const activeTaskInMore = Boolean(
    filters.task && moreTasks.some((t) => t.slug === filters.task),
  );

  return (
    <MobileFilterDrawer activeCount={activeCount}>
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Filters</h2>
          {hasActive && (
            <Link href={basePath} rel="nofollow" prefetch={false} className="inline-flex min-h-6 items-center text-xs text-accent hover:underline">
              Clear all
            </Link>
          )}
        </div>
        {facets.tasks.length > 0 && (
          <FilterGroup title="Task / Use Case">
            <FilterLink
              href={buildHref(params, { task: undefined }, basePath)}
              active={!filters.task}
            >
              Any task
            </FilterLink>
            {topTasks.map((t) => (
              <FilterLink
                key={t.slug}
                href={buildHref(params, { task: filters.task === t.slug ? undefined : t.slug }, basePath)}
                active={filters.task === t.slug}
                count={t.count}
                title={TASK_BY_SLUG.get(t.slug)?.description}
              >
                {t.label}
              </FilterLink>
            ))}
            {moreTasks.length > 0 && (
              <details open={activeTaskInMore} className="w-full pt-0.5">
                <summary className="cursor-pointer list-none text-xs font-medium text-accent hover:underline">
                  More tasks ({moreTasks.length})
                </summary>
                <div className="mt-1.5 flex flex-col items-start gap-1.5">
                  {moreTasks.map((t) => (
                    <FilterLink
                      key={t.slug}
                      href={buildHref(params, { task: filters.task === t.slug ? undefined : t.slug }, basePath)}
                      active={filters.task === t.slug}
                      count={t.count}
                      title={TASK_BY_SLUG.get(t.slug)?.description}
                    >
                      {t.label}
                    </FilterLink>
                  ))}
                </div>
              </details>
            )}
          </FilterGroup>
        )}
        <FilterGroup title="Category">
          <FilterLink
            href={buildHref(params, { category: undefined, sub: undefined }, basePath)}
            active={!filters.category}
          >
            All categories
          </FilterLink>
          {(facets.categories.length > 0
            ? facets.categories.map((f) => ({ slug: f.slug, name: f.name, count: f.count }))
            : categories.map((c) => ({ slug: c.slug, name: c.name, count: c.toolCount }))
          ).map((c) => (
              <FilterLink
                key={c.slug}
                href={buildHref(params, { category: c.slug, sub: undefined }, basePath)}
                active={filters.category === c.slug}
                count={c.count}
              >
                {c.name}
              </FilterLink>
            ))}
        </FilterGroup>
        {cat && (
          <FilterGroup title={`In ${cat.name}`}>
            <FilterLink href={buildHref(params, { sub: undefined }, basePath)} active={!filters.sub}>
              All subcategories
            </FilterLink>
            <SubLinks params={params} basePath={basePath} categorySlug={cat.slug} current={filters.sub} />
          </FilterGroup>
        )}
        <FilterGroup title="Pricing">
          <FilterLink
            href={buildHref(params, { pricing: undefined, free: undefined }, basePath)}
            active={!filters.pricing && !filters.free}
          >
            Any
          </FilterLink>
          {facets.pricing.map((p) => (
            <FilterLink
              key={p.key}
              href={buildHref(params, { pricing: p.key, free: undefined }, basePath)}
              active={filters.pricing === p.key && !filters.free}
              count={p.count}
            >
              {p.key === "free" ? "Free" : p.key === "freemium" ? "Freemium" : "Paid"}
            </FilterLink>
          ))}
          <div className="mt-1.5 w-full border-t border-border/60 pt-1.5 flex flex-col items-start gap-1">
            <FilterLink
              href={buildHref(
                params,
                isFreeAndOss
                  ? { pricing: undefined, oss: undefined }
                  : { pricing: "free", oss: "1", free: undefined },
                basePath,
              )}
              active={isFreeAndOss}
              count={facets.quick.freeAndOss}
              title="Exact match: free pricing AND open-source license"
            >
              Free + Open Source
            </FilterLink>
            <FilterLink
              href={buildHref(
                params,
                filters.free ? { free: undefined } : { free: "1", pricing: undefined },
                basePath,
              )}
              active={!!filters.free}
              count={facets.quick.freeOrOss}
              title="Matches free tools OR open-source tools (including freemium open source)"
            >
              Free or Open Source
            </FilterLink>
            <p className="text-[11px] leading-snug text-muted-foreground/80">
              “Free or Open Source” includes freemium open-source tools.
            </p>
          </div>
        </FilterGroup>
        <FilterGroup title="License & Hosting">
          <FilterLink
            href={buildHref(params, { oss: filters.oss ? undefined : "1" }, basePath)}
            active={!!filters.oss}
            count={facets.quick.openSource}
          >
            Open Source
          </FilterLink>
          <FilterLink
            href={buildHref(params, { selfhosted: filters.selfhosted ? undefined : "1" }, basePath)}
            active={!!filters.selfhosted}
            count={facets.quick.selfHosted}
          >
            Self-hostable
          </FilterLink>
        </FilterGroup>
        <FilterGroup title="Platform">
          <FilterLink href={buildHref(params, { platform: undefined }, basePath)} active={!filters.platform}>
            Any
          </FilterLink>
          {PLATFORMS.map((p) => (
            <FilterLink
              key={p.key}
              href={buildHref(params, { platform: p.key }, basePath)}
              active={filters.platform === p.key}
            >
              {p.label}
            </FilterLink>
          ))}
        </FilterGroup>
        <FilterGroup title="Attributes">
          <FilterLink href={buildHref(params, { github: filters.github ? undefined : "1" }, basePath)} active={!!filters.github}>
            GitHub available
          </FilterLink>
          <FilterLink href={buildHref(params, { docs: filters.docs ? undefined : "1" }, basePath)} active={!!filters.docs}>
            Documentation available
          </FilterLink>
        </FilterGroup>
      </div>
    </MobileFilterDrawer>
  );
}

function SubLinks({
  params,
  basePath,
  categorySlug,
  current,
}: {
  params: BrowserSearchParams;
  basePath: string;
  categorySlug: string;
  current?: string;
}) {
  const { categories, subcategories } = getCatalog();
  const cat = categories.find((c) => c.slug === categorySlug);
  if (!cat) return null;
  const subs = subcategories
    .filter((s) => s.categoryId === cat.id)
    .map((s) => ({ slug: s.slug, name: s.name }));
  return (
    <>
      {subs.map((s) => (
        <FilterLink
          key={s.slug}
          href={buildHref(params, { sub: s.slug }, basePath)}
          active={current === s.slug}
        >
          {s.name}
        </FilterLink>
      ))}
    </>
  );
}

export function activeFilterChips(
  filters: SearchFilters,
): { label: string; patch: Partial<BrowserSearchParams> }[] {
  const chips: { label: string; patch: Partial<BrowserSearchParams> }[] = [];
  if (filters.category) chips.push({ label: `Category: ${filters.category}`, patch: { category: undefined, sub: undefined } });
  if (filters.sub) chips.push({ label: `Sub: ${filters.sub}`, patch: { sub: undefined } });
  if (filters.pricing) chips.push({ label: `Pricing: ${filters.pricing}`, patch: { pricing: undefined } });
  if (filters.platform) chips.push({ label: `Platform: ${filters.platform}`, patch: { platform: undefined } });
  if (filters.task) {
    const taskLabel = TASK_BY_SLUG.get(filters.task)?.shortLabel ?? filters.task;
    chips.push({ label: `Task: ${taskLabel}`, patch: { task: undefined } });
  }
  if (filters.tag) chips.push({ label: `Tag: ${filters.tag}`, patch: { tag: undefined } });
  // lang/framework arrive from tool-detail deep links; without chips users
  // could not see (or remove) the filter that silently narrowed the results.
  if (filters.lang) chips.push({ label: `Language: ${filters.lang}`, patch: { lang: undefined } });
  if (filters.framework) chips.push({ label: `Framework: ${filters.framework}`, patch: { framework: undefined } });
  if (filters.oss) chips.push({ label: "Open Source", patch: { oss: undefined } });
  if (filters.selfhosted) chips.push({ label: "Self-hostable", patch: { selfhosted: undefined } });
  if (filters.docs) chips.push({ label: "Has docs", patch: { docs: undefined } });
  if (filters.github) chips.push({ label: "Has GitHub", patch: { github: undefined } });
  if (filters.free) chips.push({ label: "Free or Open Source", patch: { free: undefined } });
  return chips;
}

const SORTS = [
  { key: "popular", label: "Popular" },
  { key: "name", label: "Name A–Z" },
  { key: "newest", label: "Newest" },
] as const;

// Sort control — the sort param was honored in the URL but had no UI, so
// users could enter "newest" via homepage links and never leave it.
export function SortLinks({
  params,
  basePath,
  active,
}: {
  params: BrowserSearchParams;
  basePath: string;
  active: string;
}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Sort results">
      <span className="mr-1 text-xs text-muted-foreground">Sort:</span>
      {SORTS.map((s) => (
        <Link
          key={s.key}
          href={buildHref(params, { sort: s.key }, basePath)}
          rel="nofollow"
          prefetch={false}
          aria-current={active === s.key ? "true" : undefined}
          className={`inline-flex min-h-6 items-center rounded-lg border px-2.5 py-1 text-xs transition-colors ${
            active === s.key
              ? "border-accent bg-accent-soft text-accent"
              : "border-border text-muted-foreground hover:text-foreground"
          }`}
        >
          {s.label}
        </Link>
      ))}
    </div>
  );
}
