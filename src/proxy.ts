import { NextRequest, NextResponse } from "next/server";
import { getCatalog } from "@/lib/data";
import { lookupRedirect } from "@/lib/redirects";
import { getSiteUrl } from "@/lib/site";

// Runs before rendering to enforce:
// 1. Bot/scraper flood protection on combinatorial `/search` and filtered `/tools?...` URLs.
// 2. Canonical host & HTTPS normalization (e.g. www <-> apex + http -> https)
//    without creating redirect loops behind Cloudflare/PM2.
// 3. Permanent 301 redirects for renamed tool slugs (/tools/<old-slug>).
export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};

const SEARCH_CRAWL_BOT_RE =
  /(bot|crawl|spider|slurp|bingpreview|ahrefs|semrush|mj12bot|dotbot|bytespider|petalbot|gptbot|claudebot|anthropic|ccbot|dataforseo|barkrowler|yandex|baidu|sogou|duckduckbot|applebot|amazonbot|perplexitybot|headless|scrapy|python-requests|aiohttp|httpx|urllib|go-http-client)/i;

type ProxyBucket = { count: number; resetAt: number };
const proxyBuckets = new Map<string, ProxyBucket>();

function proxyRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = proxyBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (proxyBuckets.size > 10_000) {
      for (const [k, v] of proxyBuckets) {
        if (v.resetAt <= now) proxyBuckets.delete(k);
      }
    }
    proxyBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

function getProxyClientIp(request: NextRequest): string {
  const cf = request.headers.get("cf-connecting-ip");
  if (cf) return cf.split(",")[0].trim();
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

function isLocalHostname(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "0.0.0.0" ||
    hostname.endsWith(".local")
  );
}

function isDomainVariant(incomingHost: string, primaryHost: string): boolean {
  if (incomingHost === primaryHost) return true;
  if (incomingHost === `www.${primaryHost}`) return true;
  if (`www.${incomingHost}` === primaryHost) return true;
  return false;
}

function isExplicitHttpRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) return forwardedProto === "http";

  const cfVisitor = request.headers.get("cf-visitor")?.toLowerCase() ?? "";
  if (cfVisitor.includes('"scheme":"http"')) return true;

  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;

  // 0. Shield SSR from combinatorial crawler traps on /search and filtered /tools?...
  const isSearchSurface =
    pathname === "/search" || (pathname === "/tools" && search.length > 1);
  if (isSearchSurface) {
    const ua = request.headers.get("user-agent") ?? "";
    const paramCount = Array.from(searchParams.keys()).length;
    if (SEARCH_CRAWL_BOT_RE.test(ua) && (pathname === "/search" || paramCount >= 2)) {
      return new NextResponse(
        "Filtered search pages are disallowed for automated crawlers. See /robots.txt.",
        {
          status: 403,
          headers: {
            "Cache-Control": "public, max-age=3600",
            "X-Robots-Tag": "noindex, nofollow",
          },
        },
      );
    }

    const ip = getProxyClientIp(request);
    // Guard against both single-IP scrapers and rotating-IP botnets hammering
    // combinatorial filter URLs (React SSR must not run for >25 req / 10s).
    const perIpAllowed =
      paramCount >= 4
        ? proxyRateLimit(`deep-search:${ip}`, 4, 30_000)
        : proxyRateLimit(`search-page:${ip}`, 15, 30_000);
    const globalAllowed =
      paramCount >= 4
        ? proxyRateLimit("global:deep-search", 10, 10_000)
        : proxyRateLimit("global:search-surface", 30, 10_000);

    if (!perIpAllowed || !globalAllowed) {
      return new NextResponse("Too many search filter requests. Please slow down.", {
        status: 429,
        headers: {
          "Retry-After": "60",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }
  }

  // 1. Canonical host + HTTPS redirect in production deployments.
  try {
    const primary = new URL(getSiteUrl());
    const rawHost =
      request.headers.get("x-forwarded-host") ||
      request.headers.get("host") ||
      request.nextUrl.host;
    const incomingHostname = rawHost.split(",")[0].trim().split(":")[0].toLowerCase();

    if (
      incomingHostname &&
      !isLocalHostname(incomingHostname) &&
      !isLocalHostname(primary.hostname) &&
      isDomainVariant(incomingHostname, primary.hostname.toLowerCase())
    ) {
      const hostMismatch = incomingHostname !== primary.hostname.toLowerCase();
      const needsHttps =
        primary.protocol === "https:" && isExplicitHttpRequest(request);

      if (hostMismatch || needsHttps) {
        const target = new URL(`${pathname}${search}`, primary.origin);
        return NextResponse.redirect(target, 301);
      }
    }
  } catch {
    // Ignore malformed NEXT_PUBLIC_SITE_URL and continue request handling.
  }

  // 2. Tool slug redirects (/tools/<slug> only).
  if (!/^\/tools\/[^/]+$/.test(pathname)) return NextResponse.next();

  const slug = pathname.slice("/tools/".length);
  try {
    if (getCatalog().bySlug.has(slug)) return NextResponse.next();
  } catch {
    // fall through to the redirect lookup
  }

  const target = await lookupRedirect(pathname);
  if (target) {
    const base = getSiteUrl() || request.nextUrl.origin;
    const url = new URL(target, base.endsWith("/") ? base : `${base}/`);
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}
