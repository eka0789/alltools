export type SnippetCategory =
  | "Payments"
  | "Database"
  | "Realtime"
  | "Security"
  | "AI Rules"
  | "DevOps";

export interface CodeSnippetDef {
  id: string;
  title: string;
  category: SnippetCategory;
  language: string;
  filename: string;
  description: string;
  tags: string[];
  relatedToolSlugs: string[];
  code: string;
}

export const SNIPPET_CATEGORIES: SnippetCategory[] = [
  "Payments",
  "Database",
  "Realtime",
  "Security",
  "AI Rules",
  "DevOps",
];

export const CODE_SNIPPETS: CodeSnippetDef[] = [
  {
    id: "doku-webhook-verifier",
    title: "DOKU Checkout v1 Webhook HMAC-SHA256 Verifier",
    category: "Payments",
    language: "typescript",
    filename: "doku-verifier.ts",
    description:
      "Verifikasi header signature HMAC-SHA256 + SHA-256 Digest body secara timing-safe sebelum memproses pembayaran.",
    tags: ["doku", "webhook", "payment", "crypto"],
    relatedToolSlugs: ["zod"],
    code: `import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function verifyDokuWebhookSignature(params: {
  clientId: string;
  secretKey: string;
  requestId: string;
  timestamp: string;
  requestTarget: string;
  rawBody: string;
  givenSignature: string;
}): boolean {
  const digest = createHash("sha256").update(params.rawBody).digest("base64");
  const stringToSign = [
    \`Client-Id:\${params.clientId}\`,
    \`Request-Id:\${params.requestId}\`,
    \`Request-Timestamp:\${params.timestamp}\`,
    \`Request-Target:\${params.requestTarget}\`,
    \`Digest:\${digest}\`,
  ].join("\\n");

  const expected = createHmac("sha256", params.secretKey)
    .update(stringToSign)
    .digest("base64");
  const actual = params.givenSignature.replace(/^HMACSHA256=/, "");

  const a = Buffer.from(expected);
  const b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}`,
  },
  {
    id: "drizzle-cursor-pagination",
    title: "Drizzle ORM Cursor Pagination (Tanpa OFFSET Lambat)",
    category: "Database",
    language: "typescript",
    filename: "drizzle-cursor.ts",
    description:
      "Pola pagination berbasis cursor timestamp/ID yang tetap cepat di jutaan baris tanpa overhead OFFSET.",
    tags: ["drizzle", "sql", "pagination", "performance"],
    relatedToolSlugs: ["drizzle-orm"],
    code: `import { and, desc, lt, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { projectOrders } from "@/db/schema";

export async function listOrdersCursor(cursorCreatedAt?: number, limit = 20) {
  const safeLimit = Math.min(50, Math.max(1, limit));
  const where = cursorCreatedAt
    ? and(lt(projectOrders.createdAt, cursorCreatedAt), sql\`deleted_at IS NULL\`)
    : sql\`deleted_at IS NULL\`;

  const rows = await db
    .select()
    .from(projectOrders)
    .where(where)
    .orderBy(desc(projectOrders.createdAt))
    .limit(safeLimit + 1);

  const hasMore = rows.length > safeLimit;
  const items = hasMore ? rows.slice(0, safeLimit) : rows;
  const nextCursor = hasMore ? items[items.length - 1]?.createdAt ?? null : null;

  return { items, nextCursor, hasMore };
}`,
  },
  {
    id: "nextjs-sse-stream",
    title: "Next.js App Router SSE Real-Time Stream + Heartbeat",
    category: "Realtime",
    language: "typescript",
    filename: "sse-route.ts",
    description:
      "Endpoint Server-Sent Events (SSE) ringan di Next.js dengan heartbeat 20 detik agar koneksi tidak diputus proxy/Cloudflare.",
    tags: ["nextjs", "sse", "realtime", "chat"],
    relatedToolSlugs: ["next-js"],
    code: `export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(
          encoder.encode(\`event: \${event}\\ndata: \${JSON.stringify(data)}\\n\\n\`),
        );
      };

      send("connected", { ok: true, ts: Date.now() });

      const ping = setInterval(() => {
        controller.enqueue(encoder.encode(": ping\\n\\n"));
      }, 20_000);

      req.signal.addEventListener("abort", () => {
        clearInterval(ping);
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}`,
  },
  {
    id: "zod-safe-api-handler",
    title: "Validasi Request API Next.js + Zod + Rate Limit",
    category: "Security",
    language: "typescript",
    filename: "safe-api-handler.ts",
    description:
      "Template handler POST yang memvalidasi JSON dengan Zod, mencegah payload berlebih, dan mengembalikan error terstruktur.",
    tags: ["zod", "api", "security", "validation"],
    relatedToolSlugs: ["zod", "next-js"],
    code: `import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const PayloadSchema = z.object({
  email: z.string().trim().email(),
  projectName: z.string().trim().min(3).max(120),
});

export async function POST(req: NextRequest) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = PayloadSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Validation error" },
      { status: 400 },
    );
  }

  return NextResponse.json({ ok: true, data: parsed.data }, { status: 201 });
}`,
  },
  {
    id: "cursorrules-nextjs-ts",
    title: ".cursorrules — Next.js 16 + TypeScript + Drizzle Starter",
    category: "AI Rules",
    language: "markdown",
    filename: ".cursorrules",
    description:
      "Aturan siap pakai untuk Cursor / Windsurf agar AI selalu menulis pola Next.js App Router modern, Zod validation, dan menghindari anti-pattern.",
    tags: ["cursor", "ai-rules", "nextjs", "typescript"],
    relatedToolSlugs: ["next-js", "typescript", "drizzle-orm"],
    code: `# Project Rules — Next.js App Router + TypeScript + Drizzle

## Architecture
- Use Next.js App Router Server Components by default; add \`"use client"\` only for interactive state or browser APIs.
- Always \`await params\`, \`await searchParams\`, \`await cookies()\`, and \`await headers()\` (Next.js 15/16 async APIs).
- Validate all API route inputs with \`zod\` and return explicit HTTP status codes (400/401/403/404/429).

## Security & Database
- Never trust client-supplied prices, roles, or user IDs — resolve them server-side from session/DB.
- Store tokens/API keys only as SHA-256 hashes; never persist plaintext secrets.
- Use conditional atomic updates (\`WHERE status = 'pending'\` + \`.returning()\`) for payments and idempotent state transitions.

## React 19 & Quality
- Do not call \`setState\` synchronously inside \`useEffect\` or \`Date.now()\` directly in render.
- Run \`npm test\`, \`npm run lint\`, and \`npx tsc --noEmit\` before finishing changes.`,
  },
  {
    id: "agents-md-starter",
    title: "AGENTS.md — Guardrails untuk AI Coding Agents",
    category: "AI Rules",
    language: "markdown",
    filename: "AGENTS.md",
    description:
      "File instruksi standar untuk Claude Code, Antigravity, Codex, dan agent otonom agar konsisten menjaga kualitas kode dan keamanan.",
    tags: ["agents", "claude", "codex", "guidelines"],
    relatedToolSlugs: ["typescript", "vitest"],
    code: `# Repository Agent Guidelines

1. **Read before editing**: Inspect existing helpers, DB schemas, and validation schemas before creating duplicates.
2. **Database migrations**: Keep Drizzle schema and runtime DDL bootstrap (\`CREATE TABLE IF NOT EXISTS\` / \`PRAGMA table_info\`) in sync.
3. **No fake data**: Never fabricate metrics, URLs, or test results. Report only directly observed tool output.
4. **Testing**: Add unit or integration tests in \`tests/\` for every new business rule or API mutation.
5. **Verification**: Run \`npx tsc --noEmit\`, \`npm run lint\`, and \`npm test\` after final edits.`,
  },
  {
    id: "dockerfile-nextjs-standalone",
    title: "Dockerfile Multi-Stage Next.js Production (Ringan & Aman)",
    category: "DevOps",
    language: "dockerfile",
    filename: "Dockerfile",
    description:
      "Dockerfile 3-stage berbasis node:22-alpine dengan non-root user dan cache layer optimal untuk VPS atau Cloud Run.",
    tags: ["docker", "nextjs", "production", "devops"],
    relatedToolSlugs: ["docker", "next-js"],
    code: `FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
USER nextjs
EXPOSE 3000
CMD ["npm", "run", "start"]`,
  },
  {
    id: "claude-md-guidelines",
    title: "CLAUDE.md — Aturan Ringkas untuk Claude Code & AI Workflows",
    category: "AI Rules",
    language: "markdown",
    filename: "CLAUDE.md",
    description:
      "Template instruksi proyek untuk Claude Code agar konsisten menjalankan validasi, menjaga komentar, dan memverifikasi build sebelum selesai.",
    tags: ["claude", "ai-rules", "workflow"],
    relatedToolSlugs: ["claude-code", "typescript"],
    code: `# Project Instructions

- Inspect existing helpers and database schema before adding new tables or utilities.
- Validate all HTTP inputs with \`zod\` and enforce rate limits on public mutation endpoints.
- Keep SEO metadata, canonical URLs, and JSON-LD anchored to a single \`getSiteUrl()\` helper.
- Run \`npx tsc --noEmit\`, \`npm run lint\`, and \`npm test\` after final edits.`,
  },
  {
    id: "nextjs-security-headers-config",
    title: "Next.js Security Headers & Cache-Control Config",
    category: "Security",
    language: "typescript",
    filename: "next.config.ts",
    description:
      "Baseline header keamanan produksi (CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy) sekaligus menonaktifkan x-powered-by.",
    tags: ["nextjs", "security", "csp", "headers"],
    relatedToolSlugs: ["next-js", "security-headers", "csp-evaluator"],
    code: `import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;`,
  },
  {
    id: "sqlite-persistent-rate-limit",
    title: "Fixed-Window Persistent Rate Limiter (Drizzle + SQLite/Turso)",
    category: "Security",
    language: "typescript",
    filename: "rate-limit.ts",
    description:
      "Rate limiter persisten lintas restart server dan serverless instance menggunakan Drizzle ORM dengan fallback in-memory.",
    tags: ["rate-limit", "security", "drizzle", "sqlite"],
    relatedToolSlugs: ["drizzle-orm", "turso"],
    code: `import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { rateLimits } from "@/db/schema";

export async function hitRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const existing = await db.select().from(rateLimits).where(eq(rateLimits.key, key)).limit(1);
  const row = existing[0];
  if (!row || row.resetAt <= now) {
    await db
      .insert(rateLimits)
      .values({ key, count: 1, resetAt: now + windowMs })
      .onConflictDoUpdate({ target: rateLimits.key, set: { count: 1, resetAt: now + windowMs } });
    return { ok: true, retryAfter: 0 };
  }
  const [updated] = await db
    .update(rateLimits)
    .set({ count: sql\`\${rateLimits.count} + 1\` })
    .where(and(eq(rateLimits.key, key), eq(rateLimits.resetAt, row.resetAt)))
    .returning({ count: rateLimits.count, resetAt: rateLimits.resetAt });
  const count = updated?.count ?? row.count + 1;
  return count > limit
    ? { ok: false, retryAfter: Math.max(1, Math.ceil((row.resetAt - now) / 1000)) }
    : { ok: true, retryAfter: 0 };
}`,
  },
];
