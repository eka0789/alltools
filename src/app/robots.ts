import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/compare/", "/llms.txt", "/llms-full.txt"],
        // /search produces unbounded near-duplicate query URLs — keep
        // crawlers on the canonical browsable pages instead. /favorites and
        // /compare (exact) render per-visitor (localStorage) shells, while
        // /compare/[pair] are indexable SEO comparison pages in sitemap.xml.
        disallow: [
          "/admin",
          "/dashboard",
          "/account",
          "/login",
          "/checkout",
          "/api",
          "/search",
          "/favorites",
          "/compare$",
          "/stacks/custom",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
