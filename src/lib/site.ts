const DEFAULT_PROD_SITE_URL = "https://aktifkoding.biz.id";
const DEFAULT_DEV_SITE_URL = "http://localhost:3000";

/**
 * Returns the normalized canonical origin (no trailing slash).
 * Uses `NEXT_PUBLIC_SITE_URL` when configured, falling back to the
 * production domain in production builds and localhost in dev/test.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    return raw.replace(/\/+$/, "");
  }
  return process.env.NODE_ENV === "production"
    ? DEFAULT_PROD_SITE_URL
    : DEFAULT_DEV_SITE_URL;
}

/**
 * Builds an absolute canonical URL against `getSiteUrl()`.
 */
export function absoluteUrl(path = "/"): string {
  const base = getSiteUrl();
  if (!path || path === "/") return `${base}/`;
  if (/^https?:\/\//i.test(path)) return path;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export const SITE_BRAND = {
  name: "AktifKoding",
  category: "Developer Tools & AI Productivity Platform",
  tagline: "Your Complete Developer Tools & AI Productivity Platform",
  description:
    "AktifKoding is a developer tools and AI productivity platform: search hundreds of curated developer tools, generate boilerplates, API docs and deployment configs in your browser, download production project templates, and run AI code reviews.",
  logoPath: "/icon-512.png",
} as const;

export const SITE_CONTACT = {
  email: "aktifkoding@gmail.com",
  scheduleUrl: "https://cal.com/aktifkoding-1qk4c6/15min",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.trim() || "",
} as const;
