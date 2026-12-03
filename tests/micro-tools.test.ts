import { describe, expect, it } from "vitest";
import { generateFromJson } from "@/lib/generators/json-schema";
import { ERD_PRESETS, exportErd } from "@/lib/generators/erd";
import { evaluateRegex, explainRegex, REGEX_PRESETS } from "@/lib/generators/regex-explainer";
import { describeCronId, getNextCronRuns } from "@/lib/generators/cron";
import { decodeJwt, formatSqlBasic, validateEnvText } from "@/lib/generators/quick-utils";
import { calculateProjectEstimate } from "@/lib/project-orders/estimator";
import { normalizeIndonesianPhone } from "@/lib/whatsapp";
import { buildProjectBlueprint } from "@/lib/chat/project-advisor";
import { auditPackageJson, parseGithubRepoUrl } from "@/lib/generators/repo-audit";
import { CODE_SNIPPETS } from "@/data/snippets";

describe("Micro-Tools & Estimator Unit Tests", () => {
  it("generates TypeScript, Zod, and Drizzle schemas from JSON", () => {
    const sample = JSON.stringify({
      id: "550e8400-e29b-41d4-a716-446655440000",
      email: "dev@aktifkoding.biz.id",
      credits: 100,
      isPro: true,
    });

    const ts = generateFromJson(sample, "Account", "typescript");
    expect(ts.ok).toBe(true);
    if (ts.ok) expect(ts.output).toContain("export interface Account");

    const zodRes = generateFromJson(sample, "Account", "zod");
    expect(zodRes.ok).toBe(true);
    if (zodRes.ok) {
      expect(zodRes.output).toContain("z.string().uuid()");
      expect(zodRes.output).toContain("z.string().email()");
    }

    const pg = generateFromJson(sample, "Account", "drizzle-pg");
    expect(pg.ok).toBe(true);
    if (pg.ok) expect(pg.output).toContain('pgTable("account"');

    const sqlite = generateFromJson(sample, "Account", "drizzle-sqlite");
    expect(sqlite.ok).toBe(true);
    if (sqlite.ok) expect(sqlite.output).toContain('sqliteTable("account"');

    const invalid = generateFromJson("{bad json", "Account", "typescript");
    expect(invalid.ok).toBe(false);
  });

  it("exports ERD tables with foreign keys to SQL, Drizzle, and Prisma", () => {
    const tables = ERD_PRESETS[0].tables;
    expect(exportErd(tables, "postgres")).toContain("REFERENCES users(id)");
    expect(exportErd(tables, "sqlite")).toContain("PRIMARY KEY AUTOINCREMENT");
    expect(exportErd(tables, "drizzle-pg")).toContain(".references(() => users.id");
    expect(exportErd(tables, "prisma")).toContain("model Users");
  });

  it("evaluates regex matches, capture groups, and token explanations", () => {
    const phonePreset = REGEX_PRESETS[0];
    const res = evaluateRegex(phonePreset.pattern, phonePreset.flags, phonePreset.sample);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.matches.length).toBe(2);
      expect(res.explanations.length).toBeGreaterThan(3);
    }

    const semver = REGEX_PRESETS[3];
    const semRes = evaluateRegex(semver.pattern, semver.flags, "v1.4.0");
    expect(semRes.ok).toBe(true);
    if (semRes.ok) {
      expect(semRes.matches[0]?.groups.slice(0, 3)).toEqual(["1", "4", "0"]);
    }

    expect(explainRegex("^\\d+$").length).toBeGreaterThanOrEqual(3);
    const invalid = evaluateRegex("[unclosed", "g", "abc");
    expect(invalid.ok).toBe(false);
  });

  it("parses 5-field cron expressions and computes next runs", () => {
    const d1 = describeCronId("*/5 * * * *");
    expect(d1.ok).toBe(true);
    if (d1.ok) expect(d1.summary).toContain("5 menit");

    const d2 = describeCronId("0 9 * * 1-5");
    expect(d2.ok).toBe(true);
    if (d2.ok) expect(d2.summary).toContain("Senin");

    const runs = getNextCronRuns("0 2 * * *", 3, new Date("2026-01-01T00:00:00Z"));
    expect(runs.ok).toBe(true);
    if (runs.ok) expect(runs.runs.length).toBe(3);

    expect(describeCronId("* *").ok).toBe(false);
  });

  it("decodes JWT, validates .env, and formats SQL", () => {
    const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ sub: "u1", exp: 2000000000 })).toString("base64url");
    const decoded = decodeJwt(`${header}.${payload}.sig`, 1700000000);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.payload.sub).toBe("u1");
      expect(decoded.data.expired).toBe(false);
    }

    const envRes = validateEnvText("FOO=bar\nFOO=baz\nEMPTY=\nKEY=your-secret");
    expect(envRes.duplicates).toEqual(["FOO"]);
    expect(envRes.warnings.length).toBeGreaterThanOrEqual(3);

    const formatted = formatSqlBasic("select id from users where id = 1 limit 5");
    expect(formatted).toContain("\nFROM");
    expect(formatted).toContain("\nWHERE");
  });

  it("calculates deterministic project cost estimates and normalizes ID phone numbers", () => {
    const base = calculateProjectEstimate({
      projectTypeId: "web_app",
      moduleIds: [],
      timelineId: "flexible",
    });
    const urgentWithModules = calculateProjectEstimate({
      projectTypeId: "web_app",
      moduleIds: ["auth", "payment"],
      timelineId: "today_tomorrow",
    });
    expect(urgentWithModules.recommendedBudgetIdr).toBeGreaterThan(base.recommendedBudgetIdr);
    expect(urgentWithModules.timeline.priority).toBe("critical");

    expect(normalizeIndonesianPhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizeIndonesianPhone("+62 813 9988 7766")).toBe("6281399887766");
    expect(normalizeIndonesianPhone("123")).toBeNull();
  });

  it("builds an AI Project Brief blueprint and prefilled /order/new URL", () => {
    const bp = buildProjectBlueprint("SaaS booking klinik dengan pembayaran QRIS dan WhatsApp reminder");
    expect(bp.category).toBe("new_project");
    expect(bp.modules.some((m) => m.id === "payment")).toBe(true);
    expect(bp.modules.some((m) => m.id === "realtime")).toBe(true);
    expect(bp.catalogTools.length).toBeGreaterThan(0);
    expect(bp.orderHref.startsWith("/order/new?")).toBe(true);
    expect(bp.orderHref).toContain("budget=");
    expect(bp.orderHref).toContain("projectName=");
  });

  it("audits package.json for deprecated/overlapping deps and parses GitHub URLs", () => {
    expect(parseGithubRepoUrl("https://github.com/vercel/next.js")).toEqual({
      owner: "vercel",
      repo: "next.js",
    });
    expect(parseGithubRepoUrl("https://evil.example.com/vercel/next.js")).toBeNull();

    const audit = auditPackageJson(
      JSON.stringify({
        name: "demo-legacy",
        version: "1.0.0",
        dependencies: {
          moment: "^2.29.4",
          dayjs: "^1.11.10",
          request: "^2.88.0",
        },
        devDependencies: {
          tslint: "^6.1.3",
        },
      }),
      {
        fullName: "org/demo-legacy",
        stars: 12,
        defaultBranch: "main",
        files: ["package.json", "README.md"],
      },
    );

    expect(audit.ok).toBe(true);
    if (audit.ok) {
      expect(audit.report.score).toBeLessThan(70);
      expect(audit.report.findings.some((f) => f.category === "deprecated")).toBe(true);
      expect(audit.report.findings.some((f) => f.category === "duplicate")).toBe(true);
      expect(audit.report.repoMeta?.hasCiWorkflow).toBe(false);
    }
  });

  it("provides verified non-empty code snippets & AI rules", () => {
    expect(CODE_SNIPPETS.length).toBeGreaterThanOrEqual(7);
    for (const s of CODE_SNIPPETS) {
      expect(s.code.trim().length).toBeGreaterThan(50);
      expect(s.filename.length).toBeGreaterThan(2);
    }
  });
});
