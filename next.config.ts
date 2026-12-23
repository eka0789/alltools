import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

function originOf(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    return new URL(rawUrl.trim()).origin;
  } catch {
    return null;
  }
}

function buildCsp(): string {
  const isDev = process.env.NODE_ENV === "development";
  const siteOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim() ?? "";
  const isHttpsSite =
    process.env.NODE_ENV === "production" && siteOrigin.startsWith("https://");

  const umamiOrigin = originOf(process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL);
  const sentryOrigin = originOf(process.env.NEXT_PUBLIC_SENTRY_DSN);
  const plausibleOrigin = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim()
    ? "https://plausible.io"
    : null;
  const gaDisabled =
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim().toLowerCase() === "off" &&
    process.env.NEXT_PUBLIC_GTM_ID?.trim().toLowerCase() === "off";
  const monetagOrigins = [
    "https://5gvci.com",
    "https://*.5gvci.com",
    "https://3nbf4.com",
    "https://*.3nbf4.com",
    "https://nap5k.com",
    "https://*.nap5k.com",
    "https://n6wxm.com",
    "https://*.n6wxm.com",
  ];

  const adsenseDisabled =
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim().toLowerCase() === "off" ||
    process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim().toLowerCase() === "false";
  const adsenseScriptOrigins = adsenseDisabled
    ? []
    : [
        "https://pagead2.googlesyndication.com",
        "https://*.googlesyndication.com",
        "https://googleads.g.doubleclick.net",
        "https://*.googleadservices.com",
        "https://*.adtrafficquality.google",
        "https://www.google.com",
      ];
  const adsenseConnectOrigins = adsenseDisabled
    ? []
    : [
        "https://pagead2.googlesyndication.com",
        "https://*.googlesyndication.com",
        "https://*.doubleclick.net",
        "https://*.googleadservices.com",
        "https://*.adtrafficquality.google",
        "https://www.google.com",
      ];
  const adsenseImgOrigins = adsenseDisabled
    ? []
    : [
        "https://pagead2.googlesyndication.com",
        "https://*.googlesyndication.com",
        "https://*.doubleclick.net",
        "https://*.googleadservices.com",
        "https://*.adtrafficquality.google",
      ];
  const adsenseFrameOrigins = adsenseDisabled
    ? []
    : [
        "https://pagead2.googlesyndication.com",
        "https://*.googlesyndication.com",
        "https://googleads.g.doubleclick.net",
        "https://*.doubleclick.net",
        "https://*.adtrafficquality.google",
        "https://www.google.com",
      ];

  const unique = (items: string[]) => Array.from(new Set(items));

  const scriptSources = unique([
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []),
    ...(!gaDisabled
      ? ["https://www.googletagmanager.com", "https://www.google-analytics.com"]
      : []),
    ...adsenseScriptOrigins,
    ...monetagOrigins,
    ...(plausibleOrigin ? [plausibleOrigin] : []),
    ...(umamiOrigin ? [umamiOrigin] : []),
  ]);

  const connectSources = unique([
    "'self'",
    ...(!gaDisabled
      ? [
          "https://www.google-analytics.com",
          "https://*.google-analytics.com",
          "https://*.analytics.google.com",
          "https://www.googletagmanager.com",
        ]
      : []),
    ...adsenseConnectOrigins,
    ...monetagOrigins,
    ...(plausibleOrigin ? [plausibleOrigin] : []),
    ...(umamiOrigin ? [umamiOrigin] : []),
    ...(sentryOrigin ? [sentryOrigin] : []),
  ]);

  const imgSources = unique([
    "'self'",
    "data:",
    "blob:",
    "https://www.google.com",
    "https://*.gstatic.com",
    ...(!gaDisabled
      ? [
          "https://www.google-analytics.com",
          "https://*.google-analytics.com",
          "https://www.googletagmanager.com",
        ]
      : []),
    ...adsenseImgOrigins,
    ...monetagOrigins,
  ]);

  const frameSources = unique([
    ...(!gaDisabled ? ["https://www.googletagmanager.com"] : []),
    ...adsenseFrameOrigins,
    ...monetagOrigins,
  ]);

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSources.join(" ")}`,
    "font-src 'self' data:",
    `connect-src ${connectSources.join(" ")}`,
    ...(frameSources.length > 0 ? [`frame-src ${frameSources.join(" ")}`] : []),
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(isHttpsSite ? ["upgrade-insecure-requests"] : []),
  ];

  return directives.join("; ");
}

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  // Keep the libSQL/Turso driver out of the server bundle. When bundled, its
  // Hrana transport uses Next's patched global fetch, which stalled ~30 s per
  // query on the self-hosted runtime (every page blocked → health check fail).
  serverExternalPackages: ["@libsql/client", "@libsql/hrana-client", "libsql"],
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // Vercel/serverless: bake the seeded SQLite database into every traced
  // serverless bundle so the catalog is available at runtime (read-only).
  // "/**" already covers every route — per-route entries are redundant.
  outputFileTracingIncludes: {
    "/**": ["./data/**/*"],
  },
  async headers() {
    const isProd = process.env.NODE_ENV === "production";
    const securityHeaders = [
      { key: "Content-Security-Policy", value: buildCsp() },
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      {
        key: "Permissions-Policy",
        value: "camera=(), microphone=(), geolocation=()",
      },
      ...(isProd
        ? [
            {
              key: "Strict-Transport-Security",
              value: "max-age=31536000; includeSubDomains",
            },
          ]
        : []),
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
      {
        source: "/ads.txt",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/manifest.webmanifest",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/:asset(logo\\.png|logo-square\\.png|icon-192\\.png|icon-512\\.png|apple-touch-icon\\.png|favicon\\.ico|alldevtools\\.jpg)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/:private(admin|dashboard|account|login|checkout)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, no-cache, must-revalidate",
          },
        ],
      },
      {
        source: "/api/:private(admin|account|dashboard)/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "private, no-store, no-cache, must-revalidate",
          },
        ],
      },
    ];
  },
};

// Sourcemap upload + build instrumentation only activate when Sentry env
// vars are present (SENTRY_AUTH_TOKEN etc.); without them this wrapper is
// inert and the build produces exactly the previous output.
export default withSentryConfig(nextConfig, {
  // Picked up from the environment by the Sentry CLI at build time.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Skip sourcemap upload (and its cost) until a token exists.
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  silent: true,
  telemetry: false,
});
