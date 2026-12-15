import { db, DB_ACTIVE } from "@/db/client";
import { ensureAdminSchema } from "@/db/ensure-admin-schema";
import { categories, subcategories, toolClicks, tools } from "@/db/schema";
import type { Category, Subcategory, Tool } from "@/db/schema";
import { eq, sql, isNull, and, gt } from "drizzle-orm";
import catalogJson from "@/data/catalog.generated.json";
import type { RealUseCase } from "@/data/types";
import { deriveTasksForTool } from "@/data/tasks";
import { REAL_USE_CASES } from "@/data/real-use-cases";

type ToolJsonField =
  | "tags"
  | "platforms"
  | "languages"
  | "frameworks"
  | "useCases"
  | "realUseCases"
  | "tasks"
  | "pros"
  | "cons"
  | "alternatives"
  | "relatedTools";

export type ToolWithMeta = Omit<Tool, ToolJsonField> & {
  tags: string[];
  platforms: string[];
  languages: string[];
  frameworks: string[];
  useCases: string[];
  realUseCases: RealUseCase[];
  tasks: string[];
  pros: string[];
  cons: string[];
  alternatives: string[];
  relatedTools: string[];
  categoryName: string;
  categorySlug: string;
  categoryIcon: string;
  subcategoryName: string | null;
  subcategorySlug: string | null;
  // Outbound-click counters from tool_clicks (bundled JSON carries them
  // too; rows without the fields default to 0).
  clicks: number;
  weeklyClicks: number;
  weekStart: number | null;
};

export interface Catalog {
  tools: ToolWithMeta[];
  bySlug: Map<string, ToolWithMeta>;
  byId: Map<number, ToolWithMeta>;
  byUrl: Map<string, number>; // normalized website URL → tool id (duplicate detection)
  categories: (Category & { toolCount: number })[];
  subcategories: Subcategory[];
  total: number;
  featured: ToolWithMeta[];
  recent: ToolWithMeta[];
  // Active tools with real outbound clicks, weekly-first ranking.
  popular: ToolWithMeta[];
}

interface RawRow {
  [key: string]: unknown;
}

function parseJsonArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function parseRealUseCases(value: unknown): RealUseCase[] {
  let arr: unknown = value;
  if (typeof value === "string") {
    try {
      arr = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(arr)) return [];
  const out: RealUseCase[] = [];
  for (const item of arr) {
    if (!item || typeof item !== "object") continue;
    const r = item as Record<string, unknown>;
    if (
      typeof r.title !== "string" ||
      typeof r.role !== "string" ||
      typeof r.problem !== "string" ||
      typeof r.workflow !== "string" ||
      typeof r.outcome !== "string" ||
      typeof r.sourceUrl !== "string" ||
      !r.sourceUrl.startsWith("http")
    ) {
      continue;
    }
    out.push({
      title: r.title,
      role: r.role,
      problem: r.problem,
      workflow: r.workflow,
      outcome: r.outcome,
      stack: Array.isArray(r.stack)
        ? r.stack.filter((s): s is string => typeof s === "string")
        : undefined,
      sourceUrl: r.sourceUrl,
      verifiedAt: typeof r.verifiedAt === "string" ? r.verifiedAt : undefined,
    });
  }
  return out;
}

export function getToolTags(tool: ToolWithMeta | RawRow): string[] {
  return parseJsonArray(tool.tags);
}
export function getToolPlatforms(tool: ToolWithMeta | RawRow): string[] {
  return parseJsonArray(tool.platforms);
}

// Canonical form for duplicate-URL detection: case-insensitive host, no
// trailing slash. Without this, `https://a.com` and `https://a.com/` pass
// the admin dup check and land as two tools.
export function normalizeUrlKey(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, "");
  try {
    const u = new URL(trimmed);
    return `${u.protocol}//${u.hostname.toLowerCase()}${u.port ? `:${u.port}` : ""}${u.pathname}${u.search}`;
  } catch {
    return trimmed.toLowerCase();
  }
}

function mapToolRow(
  t: RawRow,
  catById: Map<number, RawRow>,
  subById: Map<number, RawRow>,
): ToolWithMeta {
  const cat = catById.get(t.categoryId as number);
  const sub = t.subcategoryId ? subById.get(t.subcategoryId as number) : undefined;
  const slug = String(t.slug ?? "");
  const categorySlug = (cat?.slug as string) ?? "uncategorized";
  const subcategorySlug = sub ? (sub.slug as string) : null;
  const tags = parseJsonArray(t.tags);
  const useCases = parseJsonArray(t.useCases);
  const dbRealUseCases = parseRealUseCases(t.realUseCases);
  const realUseCases =
    dbRealUseCases.length > 0 ? dbRealUseCases : (REAL_USE_CASES[slug] ?? []);
  const dbTasks = parseJsonArray(t.tasks);
  const tasks =
    dbTasks.length > 0
      ? dbTasks
      : deriveTasksForTool({
          categorySlug,
          subcategorySlug,
          description: String(t.description ?? ""),
          tags,
          useCases,
          realUseCases,
        });

  return {
    ...(t as unknown as Tool),
    tags,
    platforms: parseJsonArray(t.platforms),
    languages: parseJsonArray(t.languages),
    frameworks: parseJsonArray(t.frameworks),
    useCases,
    realUseCases,
    tasks,
    pros: parseJsonArray(t.pros),
    cons: parseJsonArray(t.cons),
    alternatives: parseJsonArray(t.alternatives),
    relatedTools: parseJsonArray(t.relatedTools),
    categoryName: (cat?.name as string) ?? "Uncategorized",
    categorySlug,
    categoryIcon: (cat?.icon as string) ?? "Box",
    subcategoryName: sub ? (sub.name as string) : null,
    subcategorySlug,
    clicks: Number(t.clicks ?? 0),
    weeklyClicks: Number(t.weeklyClicks ?? 0),
    weekStart: Number(t.weekStart ?? 0) || null,
  };
}

// Shared row → meta mapping, used for both the SQLite source and the
// statically-imported catalog JSON (serverless fallback).
function buildCatalog(
  catRows: RawRow[],
  subRows: RawRow[],
  toolRows: RawRow[],
): Catalog {
  const catById = new Map(catRows.map((c) => [c.id as number, c]));
  const subById = new Map(subRows.map((s) => [s.id as number, s]));
  const now = Date.now();

  const toolsWithMeta: ToolWithMeta[] = toolRows
    .filter(
      (t) =>
        // Soft-deleted tools stay in the DB but never in the public catalog.
        !t.deletedAt &&
        // Scheduled tools are hidden until their publishAt timestamp.
        (!t.publishAt || Number(t.publishAt) <= now),
    )
    .map((t) => mapToolRow(t, catById, subById));

  const counts = new Map<number, number>();
  for (const t of toolsWithMeta) {
    counts.set(t.categoryId, (counts.get(t.categoryId) ?? 0) + 1);
  }

  const sortedCats = catRows
    .slice()
    .sort((a, b) => (a.sortOrder as number) - (b.sortOrder as number))
    .map((c) => ({ ...(c as unknown as Category), toolCount: counts.get(c.id as number) ?? 0 }));

  const bySlug = new Map(toolsWithMeta.map((t) => [t.slug, t]));
  const byId = new Map(toolsWithMeta.map((t) => [t.id, t]));
  const byUrl = new Map(toolsWithMeta.map((t) => [normalizeUrlKey(t.url), t.id]));

  const featured = toolsWithMeta
    .filter((t) => t.featured && t.status === "active")
    .sort(
      (a, b) =>
        (a.featuredOrder ?? Number.MAX_SAFE_INTEGER) -
          (b.featuredOrder ?? Number.MAX_SAFE_INTEGER) ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 12);

  const recent = toolsWithMeta
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, 8);

  // Popularity pipeline: real outbound clicks, weekly bucket first, then
  // all-time. Empty until visitors actually click — the homepage hides the
  // section until there is something honest to show.
  const popular = toolsWithMeta
    .filter((t) => t.status === "active" && t.clicks > 0)
    .sort(
      (a, b) =>
        b.weeklyClicks - a.weeklyClicks ||
        b.clicks - a.clicks ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 8);

  return {
    tools: toolsWithMeta,
    bySlug,
    byId,
    byUrl,
    categories: sortedCats,
    subcategories: subRows as unknown as Subcategory[],
    total: toolsWithMeta.length,
    featured,
    recent,
    popular,
  };
}

let cache: Catalog | null = null;
// When the cached catalog was built (0 = invalid). Remote mode refreshes the
// cache in the background once it is older than CATALOG_TTL_MS — without this,
// a serverless instance would serve its first DB snapshot forever unless the
// mutation happened to run on that same instance.
let cacheAt = 0;
let refreshInFlight = false;
const CATALOG_TTL_MS = 30_000;

function catalogFromBundledJson(): Catalog {
  // Serverless fallback: the catalog JSON is bundled at build time.
  const j = catalogJson as unknown as {
    categories: RawRow[];
    subcategories: RawRow[];
    tools: RawRow[];
  };
  return buildCatalog(j.categories, j.subcategories, j.tools);
}

// Attach outbound-click counters onto tool rows before catalog building.
// The click table is separate from tools, so both catalog sources merge it
// in here (bundled JSON rows already carry the fields from export time).
function attachClicks(toolRows: RawRow[], clickRows: RawRow[]) {
  const byslug = new Map<string, { clicks: number; weeklyClicks: number }>();
  for (const c of clickRows) {
    byslug.set(String(c.slug), {
      clicks: Number(c.clicks ?? 0),
      weeklyClicks: Number(c.weeklyClicks ?? 0),
    });
  }
  for (const t of toolRows) {
    const c = byslug.get(String(t.slug));
    t.clicks = c?.clicks ?? 0;
    t.weeklyClicks = c?.weeklyClicks ?? 0;
  }
}

// Rebuild the in-memory catalog from the database. Awaited by admin
// mutations so the next rendered page already reflects them.
export async function refreshCatalogFromDb(): Promise<void> {
  // Guarantee additive admin columns exist before `select *` — the live
  // database may predate the soft-delete/rejection columns on first deploy.
  try {
    await ensureAdminSchema();
  } catch {
    // If the DDL check fails the queries below will error and the caller
    // keeps the current snapshot; no need to abort here.
  }
  const catRows = (await db.select().from(categories)) as unknown as RawRow[];
  const subRows = (await db.select().from(subcategories)) as unknown as RawRow[];
  const toolRows = (await db.select().from(tools)) as unknown as RawRow[];
  let clickRows: RawRow[] = [];
  try {
    clickRows = (await db.select().from(toolClicks)) as unknown as RawRow[];
  } catch {
    // click table missing on a stale remote schema — popularity stays 0
  }
  attachClicks(toolRows, clickRows);
  cache = buildCatalog(catRows, subRows, toolRows);
  cacheAt = Date.now();
  const { invalidateSearchIndex } = await import("./search");
  invalidateSearchIndex();
}

async function rehydrateCatalogFromDb(): Promise<void> {
  try {
    await refreshCatalogFromDb();
  } catch {
    // Remote DB unreachable right now — keep the current snapshot and let
    // the TTL schedule the next attempt.
    cacheAt = Date.now();
  } finally {
    refreshInFlight = false;
  }
}

function kickCatalogRefresh() {
  if (refreshInFlight) return;
  refreshInFlight = true;
  // Stamp now so concurrent renders don't pile up more refresh attempts
  // while this one is in flight (or right after a failure).
  cacheAt = Date.now();
  void rehydrateCatalogFromDb();
}

export function getCatalog(): Catalog {
  // getCatalog is synchronous while @libsql/client queries are async, so
  // serve the current snapshot (bundled JSON on a cold instance) and swap in
  // the database-backed catalog in the background, refreshed every TTL.
  if (DB_ACTIVE) {
    if (!cache) cache = catalogFromBundledJson();
    if (Date.now() - cacheAt >= CATALOG_TTL_MS) kickCatalogRefresh();
    return cache;
  }

  if (!cache) cache = catalogFromBundledJson();
  return cache;
}

export function invalidateCatalog() {
  cache = null;
  cacheAt = 0;
}

// Bump the click counters on the already-cached catalog in place and
// re-rank the popular section. A tracked click previously invalidated the
// whole catalog + search index — a full rebuild per click — and in remote
// mode dropped the cache back to the stale bundled JSON until the refresh
// landed (visible counter rollback). Returns false when there is no cache
// (remote cold start): the next TTL refresh picks the row up anyway.
export function applyClickToCache(slug: string): boolean {
  if (!cache) return false;
  const tool = cache.bySlug.get(slug);
  if (!tool) return false;
  const now = Date.now();
  const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  if (tool.weekStart && tool.weekStart < now - WEEK_MS) {
    tool.weekStart = now;
    tool.weeklyClicks = 1;
  } else {
    tool.weeklyClicks += 1;
  }
  tool.weekStart = tool.weekStart ?? now;
  tool.clicks += 1;
  cache.popular = cache.tools
    .filter((t) => t.status === "active" && t.clicks > 0)
    .sort(
      (a, b) =>
        b.weeklyClicks - a.weeklyClicks ||
        b.clicks - a.clicks ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 8);
  return true;
}

export function getToolBySlug(slug: string): ToolWithMeta | null {
  return getCatalog().bySlug.get(slug) ?? null;
}

export async function needsReviewCount(): Promise<number> {
  if (!DB_ACTIVE) return 0;
  try {
    const rows = await db
      .select({ n: sql<number>`count(*)` })
      .from(tools)
      .where(
        and(
          eq(tools.status, "needs_review"),
          isNull(tools.deletedAt),
          isNull(tools.linkIgnoredAt),
        ),
      );
    return rows[0]?.n ?? 0;
  } catch {
    return 0;
  }
}

// Admin-only helpers for rows the public catalog hides: scheduled tools
// (publishAt in the future) and a single tool by id regardless of schedule.
// Reuses the same row→meta mapping so the admin edit form sees full data.
async function loadTaxonomy(): Promise<{
  catById: Map<number, RawRow>;
  subById: Map<number, RawRow>;
}> {
  const catRows = (await db.select().from(categories)) as unknown as RawRow[];
  const subRows = (await db.select().from(subcategories)) as unknown as RawRow[];
  return {
    catById: new Map(catRows.map((c) => [c.id as number, c])),
    subById: new Map(subRows.map((s) => [s.id as number, s])),
  };
}

export async function getScheduledTools(): Promise<ToolWithMeta[]> {
  if (!DB_ACTIVE) return [];
  try {
    await ensureAdminSchema();
    const rows = (await db
      .select()
      .from(tools)
      .where(and(isNull(tools.deletedAt), gt(tools.publishAt, Date.now())))) as unknown as RawRow[];
    if (rows.length === 0) return [];
    const { catById, subById } = await loadTaxonomy();
    return rows.map((row) => mapToolRow(row, catById, subById));
  } catch {
    return [];
  }
}

export async function getToolMetaByIdFromDb(id: number): Promise<ToolWithMeta | null> {
  if (!DB_ACTIVE) return null;
  try {
    await ensureAdminSchema();
    const rows = (await db.select().from(tools).where(eq(tools.id, id)).limit(1)) as unknown as RawRow[];
    if (!rows[0]) return null;
    const { catById, subById } = await loadTaxonomy();
    return mapToolRow(rows[0], catById, subById);
  } catch {
    return null;
  }
}
