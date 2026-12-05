import { createHash } from "node:crypto";
import { desc, gte, sql } from "drizzle-orm";
import { DB_ACTIVE, db } from "@/db/client";
import { ensureAdminSchema } from "@/db/ensure-admin-schema";
import {
  siteDailyStats,
  siteDailyVisitors,
  sitePageViews,
} from "@/db/schema";

const BOT_UA_RE =
  /bot|crawl|spider|slurp|mediapartners|headless|lighthouse|pingdom|uptimerobot|bingpreview|facebookexternalhit|whatsapp|telegrambot|discordbot|curl\/|wget\/|python-requests/i;

export interface TrafficTotals {
  visitors: number;
  pageviews: number;
}

export interface SiteVisitorSummary {
  today: TrafficTotals;
  last7Days: TrafficTotals;
  rangeDays: TrafficTotals;
  allTime: TrafficTotals;
  dailySeries: {
    visitors: Record<string, number>;
    pageviews: Record<string, number>;
  };
  topPages: { path: string; views: number }[];
}

export function utcDayKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function utcDayKeys(days: number, now = new Date()): string[] {
  const out: string[] = [];
  const base = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  for (let i = days - 1; i >= 0; i--) {
    out.push(new Date(base - i * 86_400_000).toISOString().slice(0, 10));
  }
  return out;
}

/**
 * Normalizes a tracked public URL pathname and excludes admin/API/internal routes.
 */
export function normalizeTrackedPath(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/")) return null;
  if (/[\s\x00-\x1f\x7f]/.test(trimmed)) return null;

  const noHash = trimmed.split("#")[0] ?? "";
  const noQuery = (noHash.split("?")[0] ?? "").replace(/\/{2,}/g, "/");
  if (!noQuery.startsWith("/")) return null;

  const cleaned = noQuery.length > 1 ? noQuery.replace(/\/+$/, "") : "/";
  if (!cleaned) return null;

  if (
    cleaned === "/admin" ||
    cleaned.startsWith("/admin/") ||
    cleaned === "/api" ||
    cleaned.startsWith("/api/") ||
    cleaned === "/_next" ||
    cleaned.startsWith("/_next/")
  ) {
    return null;
  }

  return cleaned.slice(0, 200);
}

export function isLikelyBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return BOT_UA_RE.test(userAgent);
}

export async function recordSiteVisit(params: {
  path: unknown;
  visitorId: string;
  day?: string;
}): Promise<{ day: string; path: string; isNewDailyVisitor: boolean } | null> {
  if (!DB_ACTIVE) return null;

  const path = normalizeTrackedPath(params.path);
  if (!path) return null;

  const visitorId = params.visitorId.trim();
  if (!visitorId) return null;

  await ensureAdminSchema();

  const day =
    params.day && /^\d{4}-\d{2}-\d{2}$/.test(params.day)
      ? params.day
      : utcDayKey();

  const visitorHash = createHash("sha256")
    .update(`${day}:${visitorId}`)
    .digest("hex");

  const inserted = await db
    .insert(siteDailyVisitors)
    .values({ day, visitorHash })
    .onConflictDoNothing()
    .returning({ visitorHash: siteDailyVisitors.visitorHash });

  const isNewDailyVisitor = inserted.length > 0;
  const uniqueInc = isNewDailyVisitor ? 1 : 0;

  await db
    .insert(siteDailyStats)
    .values({ day, pageviews: 1, uniqueVisitors: uniqueInc })
    .onConflictDoUpdate({
      target: siteDailyStats.day,
      set: {
        pageviews: sql`${siteDailyStats.pageviews} + 1`,
        uniqueVisitors: sql`${siteDailyStats.uniqueVisitors} + ${uniqueInc}`,
      },
    });

  await db
    .insert(sitePageViews)
    .values({ path, day, views: 1 })
    .onConflictDoUpdate({
      target: [sitePageViews.path, sitePageViews.day],
      set: { views: sql`${sitePageViews.views} + 1` },
    });

  return { day, path, isNewDailyVisitor };
}

export function emptySiteVisitorSummary(): SiteVisitorSummary {
  return {
    today: { visitors: 0, pageviews: 0 },
    last7Days: { visitors: 0, pageviews: 0 },
    rangeDays: { visitors: 0, pageviews: 0 },
    allTime: { visitors: 0, pageviews: 0 },
    dailySeries: { visitors: {}, pageviews: {} },
    topPages: [],
  };
}

export async function getSiteVisitorSummary(
  days = 30,
  limitPages = 15,
): Promise<SiteVisitorSummary> {
  if (!DB_ACTIVE) return emptySiteVisitorSummary();

  await ensureAdminSchema();

  const safeDays = Math.max(1, Math.min(365, Math.floor(days)));
  const now = new Date();
  const todayKey = utcDayKey(now);
  const last7Keys = new Set(utcDayKeys(7, now));
  const rangeKeys = new Set(utcDayKeys(safeDays, now));
  const sinceRangeDay = utcDayKeys(safeDays, now)[0] ?? todayKey;

  const [allDailyRows, topPageRows] = await Promise.all([
    db.select().from(siteDailyStats),
    db
      .select({
        path: sitePageViews.path,
        views: sql<number>`sum(${sitePageViews.views})`,
      })
      .from(sitePageViews)
      .where(gte(sitePageViews.day, sinceRangeDay))
      .groupBy(sitePageViews.path)
      .orderBy(desc(sql`sum(${sitePageViews.views})`))
      .limit(limitPages),
  ]);

  const summary = emptySiteVisitorSummary();

  for (const row of allDailyRows) {
    const visitors = Number(row.uniqueVisitors ?? 0);
    const pageviews = Number(row.pageviews ?? 0);

    summary.allTime.visitors += visitors;
    summary.allTime.pageviews += pageviews;

    if (row.day === todayKey) {
      summary.today.visitors += visitors;
      summary.today.pageviews += pageviews;
    }
    if (last7Keys.has(row.day)) {
      summary.last7Days.visitors += visitors;
      summary.last7Days.pageviews += pageviews;
    }
    if (rangeKeys.has(row.day)) {
      summary.rangeDays.visitors += visitors;
      summary.rangeDays.pageviews += pageviews;
      summary.dailySeries.visitors[row.day] = visitors;
      summary.dailySeries.pageviews[row.day] = pageviews;
    }
  }

  summary.topPages = topPageRows.map((row) => ({
    path: row.path,
    views: Number(row.views ?? 0),
  }));

  return summary;
}
