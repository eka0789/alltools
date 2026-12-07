import { NextRequest, NextResponse } from "next/server";
import { getCatalog } from "@/lib/data";
import { lookupRedirect } from "@/lib/redirects";
import { getSiteUrl } from "@/lib/site";

// Runs before rendering to enforce:
// 1. Canonical host & HTTPS normalization (e.g. www <-> apex + http -> https)
//    without creating redirect loops behind Cloudflare/PM2.
// 2. Permanent 301 redirects for renamed tool slugs (/tools/<old-slug>).
export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico).*)"],
};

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
  const { pathname, search } = request.nextUrl;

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
