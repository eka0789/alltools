import { NextRequest, NextResponse } from "next/server";
import { getCatalog, getToolBySlug } from "@/lib/data";
import { searchTools } from "@/lib/search";
import { GLOSSARY } from "@/data/glossary";
import { CODE_SNIPPETS } from "@/data/snippets";
import { matchStack, STACKS } from "@/lib/stacks";
import { generateBoilerplate, slugifyProjectName } from "@/lib/generators/boilerplate";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Minimal stateless MCP (Model Context Protocol) server over Streamable
// HTTP. Lets Claude Desktop, Cursor, Cline and other MCP clients query the
// AktifKoding catalog and glossary directly from the IDE. JSON-RPC 2.0 wire
// format, plain-JSON responses (the spec allows completing a request with
// application/json when no streaming is needed).

const PROTOCOL_VERSION = "2025-06-18";
const SERVER_INFO = {
  name: "aktifkoding",
  title: "AktifKoding — Developer Tools Pro",
  version: "1.1.0",
};

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

function rpcResult(id: unknown, result: unknown): NextResponse {
  return NextResponse.json(
    { jsonrpc: "2.0", id, result },
    { headers: CORS_HEADERS },
  );
}

function rpcError(id: unknown, code: number, message: string): NextResponse {
  return NextResponse.json(
    { jsonrpc: "2.0", id, error: { code, message } },
    { status: 200, headers: CORS_HEADERS },
  );
}

const TOOL_DEFS = [
  {
    name: "search_tools",
    description:
      "Search the AktifKoding catalog of 800+ curated developer tools. Supports fuzzy matching, synonyms and task-based queries like 'test rest api' or 'convert json to typescript'.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query (tool name, task, or keyword)" },
        category: { type: "string", description: "Optional category slug filter (e.g. 'database', 'frontend')" },
        task: { type: "string", description: "Optional developer task slug filter (e.g. 'api-testing', 'auth', 'ai-agent', 'ci-cd')" },
        pricing: { type: "string", enum: ["free", "freemium", "paid"], description: "Optional pricing filter" },
        limit: { type: "number", description: "Max results, 1-25 (default 8)" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_tool",
    description:
      "Get full details for one tool by slug: description, pricing, pros/cons, install command, GitHub stats, alternatives.",
    inputSchema: {
      type: "object",
      properties: { slug: { type: "string", description: "Tool slug, e.g. 'next-js'" } },
      required: ["slug"],
    },
  },
  {
    name: "compare_tools",
    description:
      "Compare 2 to 4 developer tools side by side (pricing, open source, GitHub stars, pros/cons, install commands).",
    inputSchema: {
      type: "object",
      properties: {
        slugs: {
          type: "array",
          items: { type: "string" },
          minItems: 2,
          maxItems: 4,
          description: "Array of 2-4 tool slugs, e.g. ['drizzle-orm', 'prisma']",
        },
      },
      required: ["slugs"],
    },
  },
  {
    name: "list_categories",
    description: "List all catalog categories with tool counts.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "lookup_term",
    description:
      "Look up a developer term in the AktifKoding glossary (e.g. 'ORM', 'ACID', 'SSR') and get a plain-English definition.",
    inputSchema: {
      type: "object",
      properties: { term: { type: "string", description: "Term to define, e.g. 'ORM'" } },
      required: ["term"],
    },
  },
  {
    name: "get_snippet",
    description:
      "Search verified production code snippets and IDE AI rules (.cursorrules, AGENTS.md, DOKU webhook, Drizzle pagination, SSE) from AktifKoding.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Keyword or category, e.g. 'doku', 'cursorrules', 'drizzle'" },
      },
      required: ["query"],
    },
  },
  {
    name: "recommend_stack",
    description:
      "Get a curated developer toolbox grouped by workflow stage for a preset stack (e.g. 'nextjs', 'laravel', 'flutter', 'go', 'python', 'devops').",
    inputSchema: {
      type: "object",
      properties: {
        stack: { type: "string", description: "Stack slug, e.g. 'nextjs', 'laravel', 'python', 'devops'" },
      },
      required: ["stack"],
    },
  },
  {
    name: "generate_boilerplate",
    description:
      "Generate a clean starter project file tree and key config files for Next.js, Vite, Express, Hono, or FastAPI.",
    inputSchema: {
      type: "object",
      properties: {
        projectName: { type: "string", description: "Project name (default: my-app)" },
        stack: { type: "string", enum: ["next", "vite", "express", "hono", "fastapi"] },
        database: { type: "string", enum: ["none", "postgres", "sqlite", "mysql"] },
        auth: { type: "string", enum: ["none", "session", "jwt"] },
      },
      required: ["stack"],
    },
  },
];

function textContent(text: string) {
  return { content: [{ type: "text", text }], isError: false as const };
}

function callTool(name: string, args: Record<string, unknown>) {
  const catalog = getCatalog();

  if (name === "search_tools") {
    const query = String(args.query ?? "").trim();
    if (!query) return textContent("Error: query is required.");
    const limit = Math.min(25, Math.max(1, Number(args.limit) || 8));
    const category = typeof args.category === "string" ? args.category.toLowerCase() : undefined;
    const task = typeof args.task === "string" ? args.task.toLowerCase() : undefined;
    const pricing = typeof args.pricing === "string" ? args.pricing.toLowerCase() : undefined;
    const result = searchTools({
      q: query.slice(0, 200),
      filters: { category, task, pricing },
      page: 1,
      perPage: limit,
      facets: false,
    });
    if (result.items.length === 0) return textContent(`No tools found for "${query}".`);
    const lines = result.items.map(
      (t, i) =>
        `${i + 1}. **${t.name}** (${t.pricing}${t.openSource ? ", open source" : ""}) — ${t.description}\n   URL: ${t.url} · Details: /tools/${t.slug} · Category: ${t.categoryName}${t.installCommand ? `\n   Install: ${t.installCommand}` : ""}`,
    );
    return textContent(
      `Found ${result.total} tool(s) for "${query}" — showing ${result.items.length}:\n\n${lines.join("\n\n")}`,
    );
  }

  if (name === "get_tool") {
    const slug = String(args.slug ?? "").slice(0, 120);
    const t = getToolBySlug(slug);
    if (!t || t.status === "deprecated") return textContent(`Tool "${slug}" not found.`);
    const parts = [
      `# ${t.name}`,
      `${t.description}`,
      `- URL: ${t.url}`,
      `- Category: ${t.categoryName}${t.subcategoryName ? ` / ${t.subcategoryName}` : ""}`,
      `- Pricing: ${t.pricing}${t.openSource ? " · Open source" : ""}${t.selfHosted ? " · Self-hostable" : ""}`,
      t.installCommand ? `- Install: ${t.installCommand}` : "",
      t.documentationUrl ? `- Docs: ${t.documentationUrl}` : "",
      t.githubStars !== null ? `- GitHub stars: ${t.githubStars}` : "",
      `- Link verified: ${t.verified ? formatDateSafe(t.lastVerifiedAt) : "pending"}`,
      t.pros.length ? `\nStrengths:\n${t.pros.map((p) => `+ ${p}`).join("\n")}` : "",
      t.cons.length ? `\nTrade-offs:\n${t.cons.map((c) => `- ${c}`).join("\n")}` : "",
      t.alternatives.length ? `\nAlternatives: ${t.alternatives.join(", ")}` : "",
      t.tasks.length ? `\nTasks: ${t.tasks.join(", ")}` : "",
      t.useCases.length ? `\nUseful for: ${t.useCases.join("; ")}` : "",
      t.realUseCases.length
        ? `\nReal-world use cases:\n${t.realUseCases
            .map((u) => `- **${u.title}** (${u.role}): ${u.outcome} [Source: ${u.sourceUrl}]`)
            .join("\n")}`
        : "",
    ].filter(Boolean);
    return textContent(parts.join("\n"));
  }

  if (name === "compare_tools") {
    const slugs = Array.isArray(args.slugs)
      ? args.slugs.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
      : [];
    if (slugs.length < 2) return textContent("Error: provide at least 2 tool slugs to compare.");
    const found = slugs
      .map((s) => getToolBySlug(s))
      .filter((t): t is NonNullable<typeof t> => !!t && t.status !== "deprecated");
    if (found.length < 2) {
      return textContent(`Found fewer than 2 valid tools for slugs: ${slugs.join(", ")}`);
    }
    const blocks = found.map((t) =>
      [
        `## ${t.name} (${t.slug})`,
        `- Category: ${t.categoryName} | Pricing: ${t.pricing} | Open Source: ${t.openSource ? "Yes" : "No"} | Self-hostable: ${t.selfHosted ? "Yes" : "No"}`,
        t.githubStars !== null ? `- GitHub stars: ${t.githubStars.toLocaleString()}` : "",
        t.installCommand ? `- Install: \`${t.installCommand}\`` : "",
        t.pros.length ? `- Strengths: ${t.pros.join("; ")}` : "",
        t.cons.length ? `- Trade-offs: ${t.cons.join("; ")}` : "",
        t.realUseCases.length
          ? `- Real-world use case: ${t.realUseCases[0].title} (${t.realUseCases[0].role}) — ${t.realUseCases[0].outcome}`
          : "",
        `- URL: ${t.url}`,
      ]
        .filter(Boolean)
        .join("\n"),
    );
    return textContent(`# Side-by-side Comparison\n\n${blocks.join("\n\n")}`);
  }

  if (name === "list_categories") {
    const lines = catalog.categories
      .filter((c) => c.toolCount > 0)
      .map((c) => `- ${c.name} (${c.slug}): ${c.toolCount} tools`);
    return textContent(`AktifKoding catalog — ${catalog.total} tools in ${catalog.categories.length} categories:\n\n${lines.join("\n")}`);
  }

  if (name === "lookup_term") {
    const raw = String(args.term ?? "").trim().toLowerCase();
    const term =
      GLOSSARY.find((g) => g.slug === raw.replace(/\s+/g, "-")) ??
      GLOSSARY.find((g) => g.term.toLowerCase() === raw);
    if (!term) return textContent(`No glossary entry for "${args.term}".`);
    const parts = [
      `**${term.term}** — ${term.short}`,
      "",
      term.definition,
      term.example ? `\nExample: ${term.example}` : "",
      term.relatedTools?.length ? `\nRelated tools: ${term.relatedTools.join(", ")}` : "",
      term.relatedTerms?.length ? `\nRelated terms: ${term.relatedTerms.join(", ")}` : "",
    ].filter(Boolean);
    return textContent(parts.join("\n"));
  }

  if (name === "get_snippet") {
    const q = String(args.query ?? "").trim().toLowerCase();
    if (!q) return textContent("Error: query is required.");
    const matches = CODE_SNIPPETS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.filename.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q)),
    ).slice(0, 3);
    if (matches.length === 0) {
      return textContent(
        `No snippets matched "${args.query}". Available categories: Payments, Database, Realtime, Security, AI Rules, DevOps.`,
      );
    }
    const formatted = matches
      .map(
        (s) =>
          `## ${s.title} (\`${s.filename}\`)\n${s.description}\n\n\`\`\`${s.language}\n${s.code}\n\`\`\``,
      )
      .join("\n\n");
    return textContent(formatted);
  }

  if (name === "recommend_stack") {
    const slug = String(args.stack ?? "").trim().toLowerCase();
    const preset = STACKS.find((s) => s.slug === slug);
    if (!preset) {
      const available = STACKS.map((s) => s.slug).join(", ");
      return textContent(`Unknown stack "${slug}". Available stacks: ${available}`);
    }
    const pool = catalog.tools
      .filter((t) => t.status !== "deprecated")
      .map((t) => ({
        slug: t.slug,
        name: t.name,
        description: t.description,
        categorySlug: t.categorySlug,
        tags: t.tags,
        languages: t.languages,
        frameworks: t.frameworks,
        featured: t.featured,
      }));
    const sections = matchStack(preset.tokens, pool, 6);
    const body = sections
      .map(
        (sec) =>
          `### ${sec.label}\n${sec.tools.map((t) => `- **${t.name}** (/tools/${t.slug}): ${t.description}`).join("\n")}`,
      )
      .join("\n\n");
    return textContent(`# ${preset.name} Stack Toolbox\n${preset.description}\n\n${body}`);
  }

  if (name === "generate_boilerplate") {
    const stackRaw = String(args.stack ?? "next");
    const stack = (["next", "vite", "express", "hono", "fastapi"].includes(stackRaw)
      ? stackRaw
      : "next") as "next" | "vite" | "express" | "hono" | "fastapi";
    const dbRaw = String(args.database ?? "postgres");
    const database = (["none", "postgres", "sqlite", "mysql"].includes(dbRaw)
      ? dbRaw
      : "postgres") as "none" | "postgres" | "sqlite" | "mysql";
    const authRaw = String(args.auth ?? "session");
    const auth = (["none", "session", "jwt"].includes(authRaw) ? authRaw : "session") as
      | "none"
      | "session"
      | "jwt";
    const projectName = slugifyProjectName(String(args.projectName ?? "my-app"));
    const files = generateBoilerplate({
      projectName,
      stack,
      database,
      auth,
      docker: true,
      tests: true,
    });
    const fileList = Object.keys(files).sort();
    const pkgKey = files["package.json"] ? "package.json" : files["pyproject.toml"] ? "pyproject.toml" : fileList[0];
    return textContent(
      `Generated **${projectName}** (${stack} + ${database} + ${auth}) — ${fileList.length} files:\n${fileList.map((f) => `- ${f}`).join("\n")}\n\n### ${pkgKey}\n\`\`\`\n${files[pkgKey]}\n\`\`\`\n\nDownload full ZIP at /generators/boilerplate.`,
    );
  }

  return textContent(`Unknown tool: ${name}`);
}

function formatDateSafe(ms: number | null): string {
  return ms ? new Date(ms).toISOString().slice(0, 10) : "unknown";
}

export async function POST(req: NextRequest) {
  const limiter = await rateLimitPersistent(`mcp:${clientIp(req)}`, 120, 60_000);
  if (!limiter.ok) {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32000, message: "rate limited" } },
      { status: 429, headers: { ...CORS_HEADERS, "Retry-After": String(limiter.retryAfter) } },
    );
  }

  let body: {
    jsonrpc?: string;
    id?: unknown;
    method?: string;
    params?: { protocolVersion?: string; _meta?: unknown; name?: string; arguments?: Record<string, unknown> };
  };
  try {
    const parsed: unknown = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return rpcError(null, -32600, "Invalid Request");
    }
    body = parsed as typeof body;
  } catch {
    return rpcError(null, -32700, "Parse error");
  }

  const { id = null, method } = body;

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: body.params?.protocolVersion ?? PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER_INFO,
      });
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, { tools: TOOL_DEFS });
    case "tools/call": {
      const name = String(body.params?.name ?? "");
      try {
        return rpcResult(id, callTool(name, body.params?.arguments ?? {}));
      } catch (err) {
        return rpcResult(
          id,
          { content: [{ type: "text", text: `Error: ${err instanceof Error ? err.message : "internal"}` }], isError: true },
        );
      }
    }
    default:
      if (typeof method === "string" && method.startsWith("notifications/")) {
        return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
      }
      return rpcError(id, -32601, `Method not found: ${String(method)}`);
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      error: "method not allowed",
      hint: "POST JSON-RPC 2.0 messages here. See https://modelcontextprotocol.io for the client protocol.",
    },
    { status: 405, headers: CORS_HEADERS },
  );
}
