import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  curlToAxios,
  curlToFetch,
  curlToHttpie,
  parseCurlCommand,
} from "@/lib/generators/curl-converter";
import {
  analyzeOgInput,
  generateHtmlMetaTags,
  generateNextMetadataSnippet,
} from "@/lib/generators/og-preview";
import {
  buildDokuStringToSign,
  hmacSha256,
  sha256Base64,
} from "@/lib/generators/webhook-hmac";
import { heuristicReview, toSarifReport } from "@/lib/ai-review";
import { analyzeEnvFile } from "@/lib/generators/env-validator";
import { auditPackageJson, formatAuditMarkdown } from "@/lib/generators/repo-audit";
import { POST as mcpPost } from "@/app/api/mcp/route";

describe("cURL converter micro-tool", () => {
  it("parses method, headers, and JSON payload into fetch, axios, and httpie", () => {
    const parsed = parseCurlCommand(
      `curl -X POST "https://api.example.com/v1/items" -H "Authorization: Bearer tok" -H "Content-Type: application/json" -d '{"ok":true}'`,
    );
    expect(parsed.method).toBe("POST");
    expect(parsed.url).toBe("https://api.example.com/v1/items");
    expect(parsed.headers.Authorization).toBe("Bearer tok");
    expect(curlToFetch(parsed)).toContain('method: "POST"');
    expect(curlToAxios(parsed)).toContain("axios.request");
    expect(curlToHttpie(parsed)).toContain("http POST");
  });
});

describe("OpenGraph & Meta preview generator", () => {
  it("flags overly long titles and generates Next.js Metadata + HTML tags", () => {
    const input = {
      title: "AktifKoding Developer Tools Platform",
      description:
        "Discover curated developer tools, browser-only code generators, production project templates, and AI Code Review in one platform.",
      url: "https://aktifkoding.biz.id/",
      siteName: "AktifKoding",
      imageUrl: "https://aktifkoding.biz.id/opengraph-image",
      type: "website" as const,
      twitterCard: "summary_large_image" as const,
    };
    const diag = analyzeOgInput(input);
    expect(diag.warnings).toHaveLength(0);
    expect(generateHtmlMetaTags(input)).toContain('<link rel="canonical" href="https://aktifkoding.biz.id/" />');
    expect(generateNextMetadataSnippet(input)).toContain("export const metadata: Metadata");
  });
});

describe("Webhook HMAC-SHA256 debugger", () => {
  it("computes SHA-256 digest and HMAC-SHA256 matching Node crypto", async () => {
    const digest = await sha256Base64('{"ok":true}');
    const sts = buildDokuStringToSign({
      clientId: "BRN-1",
      requestId: "req-1",
      requestTimestamp: "2026-12-08T00:00:00Z",
      requestTarget: "/api/payments/doku/notify",
      digestBase64: digest,
    });
    expect(sts).toContain("Client-Id:BRN-1");
    expect(sts).toContain(`Digest:${digest}`);
    const sig = await hmacSha256("secret", sts);
    expect(sig.hex).toHaveLength(64);
    expect(sig.base64.length).toBeGreaterThan(20);
  });
});

describe("Enhanced AI Code Review rules & SARIF export", () => {
  it("detects NEXT_PUBLIC_ secret leaks, sql.raw interpolation, and produces valid SARIF 2.1.0", () => {
    const sample = [
      'const s = process.env.NEXT_PUBLIC_JWT_SECRET;',
      'await db.execute(sql.raw(`SELECT * FROM users WHERE id = ${id}`));',
    ].join("\n");
    const res = heuristicReview(sample, "typescript");
    expect(res.findings.some((f) => f.title.includes("NEXT_PUBLIC_"))).toBe(true);
    expect(res.findings.some((f) => f.title.includes("sql.raw"))).toBe(true);
    expect(res.categoryBreakdown?.security).toBeGreaterThanOrEqual(2);

    const sarif = toSarifReport(res, "src/route.ts");
    expect(sarif.version).toBe("2.1.0");
    expect(sarif.runs[0].results.length).toBe(res.findings.length);
  });
});

describe("Expanded MCP server tools", () => {
  it("exposes and executes get_snippet, recommend_stack, and generate_boilerplate", async () => {
    const listReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const listRes = await mcpPost(listReq);
    const listJson = (await listRes.json()) as {
      result: { tools: { name: string }[] };
    };
    const names = listJson.result.tools.map((t) => t.name);
    expect(names).toContain("get_snippet");
    expect(names).toContain("recommend_stack");
    expect(names).toContain("generate_boilerplate");

    const callReq = new NextRequest("http://localhost:3000/api/mcp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "get_snippet",
          arguments: { query: "cursorrules" },
        },
      }),
    });
    const callRes = await mcpPost(callReq);
    const callJson = (await callRes.json()) as {
      result: { content: { text: string }[] };
    };
    expect(callJson.result.content[0].text).toContain(".cursorrules");
  });
});

describe(".env Validator & Zod schema generator", () => {
  it("flags public secret leaks, creates redacted .env.example, and emits typed Zod schema", () => {
    const sample = [
      "NODE_ENV=production",
      "PORT=3000",
      "DATABASE_URL=https://db.example.com",
      "NEXT_PUBLIC_API_SECRET=my_super_secret",
    ].join("\n");
    const res = analyzeEnvFile(sample);
    expect(res.securityAlerts.some((a) => a.key === "NEXT_PUBLIC_API_SECRET")).toBe(true);
    expect(res.envExample).not.toContain("my_super_secret");
    expect(res.zodSchema).toContain("PORT: z.coerce.number().int().positive()");
    expect(res.zodSchema).toContain("DATABASE_URL: z.string().url()");
  });
});

describe("Enhanced repo-audit lockfile, scripts, and Markdown export", () => {
  it("detects missing lockfile, typecheck script, and formats Markdown summary", () => {
    const pkg = JSON.stringify({
      name: "demo-app",
      version: "1.0.0",
      dependencies: { next: "^16.0.0" },
      devDependencies: { typescript: "^5.0.0" },
    });
    const out = auditPackageJson(pkg, {
      fullName: "org/demo-app",
      stars: 10,
      defaultBranch: "main",
      files: ["package.json", "tsconfig.json"],
    });
    expect(out.ok).toBe(true);
    if (out.ok) {
      expect(out.report.repoMeta?.hasLockfile).toBe(false);
      expect(out.report.findings.some((f) => f.title.includes("Lockfile"))).toBe(true);
      expect(out.report.findings.some((f) => f.title.includes("typecheck"))).toBe(true);
      const md = formatAuditMarkdown(out.report);
      expect(md).toContain("# Repo Audit: demo-app (v1.0.0)");
    }
  });
});
