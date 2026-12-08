import { validateEnvText } from "./quick-utils";

export interface EnvSecurityAlert {
  line: number;
  key: string;
  severity: "critical" | "warning";
  message: string;
}

export interface AnalyzedEnv {
  entries: { key: string; value: string; line: number; exposedClient: boolean; kind: "url" | "number" | "boolean" | "enum" | "secret" | "string" }[];
  warnings: string[];
  duplicates: string[];
  securityAlerts: EnvSecurityAlert[];
  envExample: string;
  zodSchema: string;
  score: number;
}

const PUBLIC_PREFIXES = ["NEXT_PUBLIC_", "VITE_", "EXPO_PUBLIC_", "PUBLIC_"];
const SECRET_KEYWORDS = /(SECRET|PRIVATE|PASSWORD|PASSWD|TOKEN|API_KEY|AUTH_KEY|SIGNING|CREDENTIAL|DATABASE_URL|DSN|WEBHOOK_SECRET)/i;

function inferKind(
  key: string,
  value: string,
): "url" | "number" | "boolean" | "enum" | "secret" | "string" {
  if (key === "NODE_ENV") return "enum";
  if (/(_URL|_URI|_ENDPOINT|_ORIGIN)$/i.test(key) || /^https?:\/\//i.test(value)) return "url";
  if (/^(PORT|.*_PORT|.*_TIMEOUT|.*_TTL|.*_LIMIT|.*_DAYS)$/i.test(key) && /^\d+$/.test(value)) {
    return "number";
  }
  if (/^(true|false)$/i.test(value)) return "boolean";
  if (SECRET_KEYWORDS.test(key)) return "secret";
  return "string";
}

function exampleHint(key: string, kind: AnalyzedEnv["entries"][number]["kind"]): string {
  switch (kind) {
    case "enum":
      return "development";
    case "url":
      return `https://example.com`;
    case "number":
      return key === "PORT" ? "3000" : "60";
    case "boolean":
      return "false";
    case "secret":
      return `replace_with_${key.toLowerCase()}`;
    default:
      return "";
  }
}

/**
 * Analyzes `.env` content locally in the browser: validates syntax & duplicates
 * via `validateEnvText`, checks for public-prefix secret leaks, builds a safe
 * `.env.example`, and generates a strongly-typed Zod validation schema (`src/env.ts`).
 */
export function analyzeEnvFile(raw: string): AnalyzedEnv {
  const base = validateEnvText(raw);
  const securityAlerts: EnvSecurityAlert[] = [];

  const entries = base.entries.map((entry) => {
    const exposedClient = PUBLIC_PREFIXES.some((p) => entry.key.startsWith(p));
    const kind = inferKind(entry.key, entry.value);

    if (exposedClient && SECRET_KEYWORDS.test(entry.key)) {
      securityAlerts.push({
        line: entry.line,
        key: entry.key,
        severity: "critical",
        message: `"${entry.key}" memakai prefix publik sehingga nilainya ikut ter-bundle ke JavaScript client! Hapus prefix publik atau pindahkan ke server-only.`,
      });
    } else if (!entry.value.startsWith("replace_") && /live_[a-z0-9]{12,}|sk_live_|ghp_[a-zA-Z0-9]{20,}/i.test(entry.value)) {
      securityAlerts.push({
        line: entry.line,
        key: entry.key,
        severity: "warning",
        message: `"${entry.key}" terlihat berisi credential live/production. Jangan pernah commit file .env ini ke Git.`,
      });
    }

    return { ...entry, exposedClient, kind };
  });

  // Preserve comments and blank spacing while redacting all values for .env.example
  const entryByLine = new Map(entries.map((e) => [e.line, e]));
  const envExample = raw
    .split(/\r?\n/)
    .map((line, idx) => {
      const entry = entryByLine.get(idx + 1);
      if (!entry) return line;
      return `${entry.key}="${exampleHint(entry.key, entry.kind)}"`;
    })
    .join("\n")
    .trim();

  const schemaLines = entries.map((e) => {
    let validator = "z.string().min(1)";
    if (e.kind === "enum") {
      validator = 'z.enum(["development", "test", "production"]).default("development")';
    } else if (e.kind === "url") {
      validator = "z.string().url()";
    } else if (e.kind === "number") {
      validator = "z.coerce.number().int().positive()";
    } else if (e.kind === "boolean") {
      validator = 'z.enum(["true", "false"]).transform((v) => v === "true")';
    } else if (e.kind === "secret") {
      validator = "z.string().min(16)";
    }
    if (!e.value) {
      validator = "z.string().optional()";
    }
    return `  ${e.key}: ${validator},`;
  });

  const zodSchema = [
    'import { z } from "zod";',
    "",
    "const envSchema = z.object({",
    ...schemaLines,
    "});",
    "",
    "export const env = envSchema.parse(process.env);",
    "export type Env = z.infer<typeof envSchema>;",
  ].join("\n");

  const penalty =
    securityAlerts.filter((a) => a.severity === "critical").length * 25 +
    securityAlerts.filter((a) => a.severity === "warning").length * 10 +
    base.warnings.length * 6;
  const score = entries.length === 0 ? 100 : Math.max(10, 100 - penalty);

  return {
    entries,
    warnings: base.warnings,
    duplicates: base.duplicates,
    securityAlerts,
    envExample,
    zodSchema,
    score,
  };
}
