import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

describe("Site Visitor Analytics", () => {
  let tmpDir = "";
  let dbClient: typeof import("@/db/client").dbClient;
  let siteAnalytics: typeof import("@/lib/site-analytics");

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aktifkoding-visits-test-"));
    const dbFile = path.join(tmpDir, "test.db");

    const g = globalThis as unknown as { __alltoolsDb?: unknown };
    delete g.__alltoolsDb;
    process.env.ALLTOOLS_DB = dbFile;
    vi.resetModules();

    const dbMod = await import("@/db/client");
    dbClient = dbMod.dbClient;
    siteAnalytics = await import("@/lib/site-analytics");
  }, 30_000);

  afterAll(async () => {
    try {
      dbClient?.close?.();
    } catch {
      // ignore close errors
    }
    const g = globalThis as unknown as { __alltoolsDb?: unknown };
    delete g.__alltoolsDb;
    delete process.env.ALLTOOLS_DB;
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {
      // Windows may briefly hold an open handle on the temp SQLite file
    }
  });

  it("normalizes public paths and excludes admin, api, and malformed routes", () => {
    expect(siteAnalytics.normalizeTrackedPath("/")).toBe("/");
    expect(siteAnalytics.normalizeTrackedPath("/tools/")).toBe("/tools");
    expect(siteAnalytics.normalizeTrackedPath("/tools/docker?ref=home#top")).toBe("/tools/docker");
    expect(siteAnalytics.normalizeTrackedPath("//snippets//")).toBe("/snippets");

    expect(siteAnalytics.normalizeTrackedPath("/admin")).toBeNull();
    expect(siteAnalytics.normalizeTrackedPath("/admin/analytics")).toBeNull();
    expect(siteAnalytics.normalizeTrackedPath("/api/track-visit")).toBeNull();
    expect(siteAnalytics.normalizeTrackedPath("/_next/static/chunk.js")).toBeNull();
    expect(siteAnalytics.normalizeTrackedPath("tools")).toBeNull();
    expect(siteAnalytics.normalizeTrackedPath("/bad path")).toBeNull();
  });

  it("identifies common crawlers and CLI clients while allowing real browser UAs", () => {
    expect(siteAnalytics.isLikelyBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).toBe(true);
    expect(siteAnalytics.isLikelyBot("curl/8.4.0")).toBe(true);
    expect(siteAnalytics.isLikelyBot("Mozilla/5.0 HeadlessChrome/120.0")).toBe(true);
    expect(
      siteAnalytics.isLikelyBot(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
      ),
    ).toBe(false);
    expect(siteAnalytics.isLikelyBot(null)).toBe(false);
  });

  it("deduplicates daily unique visitors while counting all public pageviews", async () => {
    const [yesterday, today] = siteAnalytics.utcDayKeys(2);

    const r1 = await siteAnalytics.recordSiteVisit({
      path: "/",
      visitorId: "visitor-alpha-1234",
      day: today,
    });
    expect(r1).toEqual({ day: today, path: "/", isNewDailyVisitor: true });

    const r2 = await siteAnalytics.recordSiteVisit({
      path: "/tools?from=hero",
      visitorId: "visitor-alpha-1234",
      day: today,
    });
    expect(r2).toEqual({ day: today, path: "/tools", isNewDailyVisitor: false });

    const r3 = await siteAnalytics.recordSiteVisit({
      path: "/tools/",
      visitorId: "visitor-beta-5678",
      day: today,
    });
    expect(r3).toEqual({ day: today, path: "/tools", isNewDailyVisitor: true });

    const ignoredAdmin = await siteAnalytics.recordSiteVisit({
      path: "/admin/analytics",
      visitorId: "visitor-alpha-1234",
      day: today,
    });
    expect(ignoredAdmin).toBeNull();

    await siteAnalytics.recordSiteVisit({
      path: "/snippets",
      visitorId: "visitor-alpha-1234",
      day: yesterday,
    });

    const summary = await siteAnalytics.getSiteVisitorSummary(30, 10);
    expect(summary.today).toEqual({ visitors: 2, pageviews: 3 });
    expect(summary.last7Days).toEqual({ visitors: 3, pageviews: 4 });
    expect(summary.rangeDays).toEqual({ visitors: 3, pageviews: 4 });
    expect(summary.allTime).toEqual({ visitors: 3, pageviews: 4 });

    expect(summary.dailySeries.visitors[today]).toBe(2);
    expect(summary.dailySeries.pageviews[today]).toBe(3);
    expect(summary.dailySeries.visitors[yesterday]).toBe(1);
    expect(summary.dailySeries.pageviews[yesterday]).toBe(1);

    expect(summary.topPages[0]).toEqual({ path: "/tools", views: 2 });
    expect(summary.topPages).toContainEqual({ path: "/", views: 1 });
    expect(summary.topPages).toContainEqual({ path: "/snippets", views: 1 });
  });
});
