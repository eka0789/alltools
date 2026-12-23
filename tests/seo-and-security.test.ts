import { afterEach, describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { absoluteUrl, getSiteUrl } from "@/lib/site";
import {
  buildBreadcrumbSchema,
  buildOrganizationSchema,
  buildWebSiteSchema,
  safeJsonLd,
} from "@/lib/seo";
import { GET as getLlmsTxt } from "@/app/llms.txt/route";
import { GET as getLlmsFullTxt } from "@/app/llms-full.txt/route";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { proxy } from "@/proxy";

describe("Canonical URL & SEO helpers", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
  });

  it("normalizes NEXT_PUBLIC_SITE_URL without trailing slashes", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id/";
    expect(getSiteUrl()).toBe("https://aktifkoding.biz.id");
    expect(absoluteUrl("/")).toBe("https://aktifkoding.biz.id/");
    expect(absoluteUrl("/tools/next-js")).toBe("https://aktifkoding.biz.id/tools/next-js");
  });

  it("emits valid Organization, WebSite, and BreadcrumbList JSON-LD schemas", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id";
    const org = buildOrganizationSchema();
    const web = buildWebSiteSchema();
    const bc = buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Tools", path: "/tools" },
    ]);

    expect(org["@type"]).toBe("Organization");
    expect(org.url).toBe("https://aktifkoding.biz.id/");
    expect(org.email).toBe("aktifkoding@gmail.com");
    expect(web["@type"]).toBe("WebSite");
    expect(web.potentialAction.target.urlTemplate).toBe(
      "https://aktifkoding.biz.id/search?q={search_term_string}",
    );
    expect(bc.itemListElement[1].item).toBe("https://aktifkoding.biz.id/tools");
  });

  it("escapes < characters in safeJsonLd to prevent script injection", () => {
    const out = safeJsonLd({ title: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("</script>");
    expect(out).toContain("\\u003c/script>");
  });
});

describe("llms.txt, robots.txt, and sitemap.xml", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
  });

  it("serves concise and full llms.txt with canonical URLs and cache headers", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id";
    const res = await getLlmsTxt();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/plain");
    expect(res.headers.get("cache-control")).toContain("public");
    const text = await res.text();
    expect(text).toContain("# AktifKoding");
    expect(text).toContain("https://aktifkoding.biz.id/llms-full.txt");
    expect(text).toContain("https://aktifkoding.biz.id/contact");

    const fullRes = await getLlmsFullTxt();
    expect(fullRes.status).toBe(200);
    const fullText = await fullRes.text();
    expect(fullText).toContain("## 2. Generators & Developer Micro-Tools");
    expect(fullText).toContain("https://aktifkoding.biz.id/api/v1/tools");
  });

  it("allows llms.txt and disallows private paths in robots.txt", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id";
    const r = robots();
    expect(r.sitemap).toBe("https://aktifkoding.biz.id/sitemap.xml");
    const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;
    expect(rule.allow).toContain("/llms.txt");
    expect(rule.disallow).toContain("/admin");
    expect(rule.disallow).toContain("/dashboard");
    expect(rule.disallow).toContain("/account");
  });

  it("includes contact, privacy, and terms in sitemap using canonical domain", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id";
    const entries = await sitemap();
    const urls = new Set(entries.map((e) => e.url));
    expect(urls.has("https://aktifkoding.biz.id/")).toBe(true);
    expect(urls.has("https://aktifkoding.biz.id/contact")).toBe(true);
    expect(urls.has("https://aktifkoding.biz.id/privacy")).toBe(true);
    expect(urls.has("https://aktifkoding.biz.id/terms")).toBe(true);
  });
});

describe("Canonical host & HTTPS proxy redirects", () => {
  const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (originalSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
    }
  });

  it("301-redirects non-primary www host to primary apex host", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id";
    const req = new NextRequest("https://www.aktifkoding.biz.id/tools?sort=popular", {
      headers: {
        host: "www.aktifkoding.biz.id",
        "x-forwarded-proto": "https",
      },
    });
    const res = await proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe(
      "https://aktifkoding.biz.id/tools?sort=popular",
    );
  });

  it("301-redirects explicit HTTP requests to HTTPS on primary host", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id";
    const req = new NextRequest("http://aktifkoding.biz.id/pricing", {
      headers: {
        host: "aktifkoding.biz.id",
        "x-forwarded-proto": "http",
      },
    });
    const res = await proxy(req);
    expect(res.status).toBe(301);
    expect(res.headers.get("location")).toBe("https://aktifkoding.biz.id/pricing");
  });

  it("does not redirect already-canonical HTTPS requests or localhost health checks", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://aktifkoding.biz.id";
    const canonicalReq = new NextRequest("https://aktifkoding.biz.id/pricing", {
      headers: {
        host: "aktifkoding.biz.id",
        "x-forwarded-proto": "https",
      },
    });
    const canonicalRes = await proxy(canonicalReq);
    expect(canonicalRes.status).toBe(200);

    const localReq = new NextRequest("http://127.0.0.1:3000/", {
      headers: { host: "127.0.0.1:3000" },
    });
    const localRes = await proxy(localReq);
    expect(localRes.status).toBe(200);
  });

  it("blocks automated crawlers on combinatorial /search and multi-filter /tools URLs while allowing normal /tools", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://www.aktifkoding.biz.id";
    const botSearchReq = new NextRequest(
      "https://www.aktifkoding.biz.id/search?category=api&docs=1&free=1&platform=web",
      {
        headers: {
          host: "www.aktifkoding.biz.id",
          "user-agent": "Mozilla/5.0 (compatible; Bytespider/1.0)",
        },
      },
    );
    const botSearchRes = await proxy(botSearchReq);
    expect(botSearchRes.status).toBe(403);
    expect(botSearchRes.headers.get("x-robots-tag")).toContain("noindex");

    const botToolsBaseReq = new NextRequest("https://www.aktifkoding.biz.id/tools", {
      headers: {
        host: "www.aktifkoding.biz.id",
        "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      },
    });
    const botToolsBaseRes = await proxy(botToolsBaseReq);
    expect(botToolsBaseRes.status).toBe(200);

    // Rotating-IP multi-filter flood should hit the global circuit breaker cleanly.
    let blockedStatus = 200;
    for (let i = 0; i < 15; i++) {
      const floodReq = new NextRequest(
        `https://www.aktifkoding.biz.id/search?category=api&docs=1&free=1&oss=1&tag=test${i}`,
        {
          headers: {
            host: "www.aktifkoding.biz.id",
            "cf-connecting-ip": `203.0.113.${i + 1}`,
            "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0",
          },
        },
      );
      const r = await proxy(floodReq);
      if (r.status === 429) {
        blockedStatus = 429;
        break;
      }
    }
    expect(blockedStatus).toBe(429);
  });

  it("ships public/ads.txt with verified Google AdSense publisher entry", () => {
    const adsTxt = fs.readFileSync(path.resolve("public", "ads.txt"), "utf8");
    expect(adsTxt.trim()).toBe(
      "google.com, pub-4910251245800972, DIRECT, f08c47fec0942fa0",
    );
  });
});
