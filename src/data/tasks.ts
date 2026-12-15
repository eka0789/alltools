// Controlled taxonomy of developer tasks / real-world use cases (P2).
// Used for:
//   - `?task=<slug>` filter & facet in /tools, /search, /api/v1/tools, and MCP
//   - Programmatic SEO pages `/best/<category>/<task>`
//   - Mapping existing 1,100+ free-text `useCases` phrases + tags into
//     discoverable, filterable task buckets.

export interface TaskDefinition {
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
  /** Keywords/regexes matched against normalized (useCases + tags + description + subcategory + category). */
  patterns: RegExp[];
  /** Category slugs that strongly imply this task when combined with matching signals. */
  tags?: string[];
  categories?: string[];
}

export const TASKS: TaskDefinition[] = [
  {
    slug: "api-testing",
    label: "API Testing & Debugging",
    shortLabel: "API Testing",
    description: "Send HTTP/GraphQL/gRPC requests, inspect responses, mock endpoints, and automate API tests.",
    tags: ["api", "rest", "graphql", "http", "openapi", "swagger", "grpc", "mocking", "fake-api", "webhook"],
    categories: ["api"],
    patterns: [
      /\b(api|rest|graphql|grpc|webhook|endpoint)\b.*\b(test|debug|client|inspect|mock|doc|spec)\b/i,
      /\b(http|rest|graphql|api)\s+(client|testing|debugger|mocking|inspector)\b/i,
      /\bopenapi|swagger|postman|insomnia|bruno|curl\b/i,
    ],
  },
  {
    slug: "auth",
    label: "Authentication & Authorization",
    shortLabel: "Auth & SSO",
    description: "Add login, OAuth/OIDC, RBAC, passkeys, JWT handling, and session management.",
    tags: ["auth", "authentication", "oauth", "jwt", "sso", "rbac", "identity", "passkeys", "login"],
    patterns: [
      /\b(auth|authentication|authorization|oauth|oidc|sso|saml|jwt|passkey|rbac|session)\b/i,
      /\b(user\s+management|identity\s+provider|magic\s+link)\b/i,
    ],
  },
  {
    slug: "ai-agent",
    label: "AI Agents & LLM Workflows",
    shortLabel: "AI Agents",
    description: "Build autonomous coding agents, RAG pipelines, LLM orchestration, and prompt evaluations.",
    tags: ["ai-coding", "agent", "llm", "rag", "embeddings", "vector", "ai-workflow", "langchain", "mcp"],
    categories: ["ai"],
    patterns: [
      /\b(ai\s+agent|coding\s+agent|agentic|rag|retrieval|prompt|llm\s+workflow|vector\s+database|embeddings|mcp)\b/i,
      /\b(orchestrat|evaluat|observability).*\b(llm|ai|agent)\b/i,
    ],
  },
  {
    slug: "local-ai",
    label: "Local AI & Model Inference",
    shortLabel: "Local AI",
    description: "Run open-weight LLMs, image models, and speech models privately on your own hardware.",
    tags: ["local", "inference", "ollama", "gguf", "self-hosted-ai", "whisper", "stable-diffusion"],
    patterns: [
      /\b(local\s+llm|run\s+models?\s+locally|offline\s+ai|model\s+inference|llama\.cpp|gguf|ollama|vllm)\b/i,
    ],
  },
  {
    slug: "admin-dashboard",
    label: "Admin Dashboards & Internal Tools",
    shortLabel: "Admin Dashboards",
    description: "Build back-office panels, CRUD tables, analytics dashboards, and internal ops apps fast.",
    tags: ["admin", "dashboard", "internal-tools", "crud", "cms", "backoffice", "low-code", "charts"],
    patterns: [
      /\b(admin\s+panel|admin\s+dashboard|internal\s+tool|back-?office|crud\s+app|headless\s+cms|data\s+table)\b/i,
    ],
  },
  {
    slug: "landing-page",
    label: "Landing Pages & Marketing Sites",
    shortLabel: "Landing Pages",
    description: "Ship fast, SEO-friendly marketing sites, portfolios, and static content websites.",
    tags: ["ssg", "static", "seo", "landing-page", "blog", "jamstack", "astro", "cms", "marketing"],
    patterns: [
      /\b(landing\s+page|marketing\s+site|static\s+site|blog|portfolio|content-?driven|seo|ssg)\b/i,
    ],
  },
  {
    slug: "docs-site",
    label: "Documentation Sites & Wikis",
    shortLabel: "Docs Sites",
    description: "Publish searchable developer documentation, API references, and team knowledge bases.",
    tags: ["docs", "documentation", "wiki", "markdown", "knowledge-base", "cheatsheet", "reference"],
    categories: ["docs"],
    patterns: [
      /\b(documentation\s+site|api\s+docs|developer\s+docs|knowledge\s+base|wiki|cheatsheet|quick\s+reference)\b/i,
    ],
  },
  {
    slug: "database-gui",
    label: "Database GUI & Administration",
    shortLabel: "Database GUI",
    description: "Browse tables, run SQL queries, inspect indexes, and manage Postgres, MySQL, SQLite, or Redis.",
    tags: ["gui", "database-client", "sql-client", "postgres", "mysql", "sqlite", "redis", "mongodb"],
    patterns: [
      /\b(database\s+(gui|client|manager|browser|admin)|sql\s+(client|gui|editor|browser)|redis\s+gui)\b/i,
      /\b(browse|inspect|query|manage)\b.*\b(postgres|mysql|sqlite|database|redis|mongo)\b/i,
    ],
  },
  {
    slug: "orm-migrations",
    label: "ORM & Schema Migrations",
    shortLabel: "ORM & Migrations",
    description: "Model relational schemas, generate type-safe queries, and run repeatable database migrations.",
    tags: ["orm", "migrations", "query-builder", "schema", "prisma", "drizzle", "sqlalchemy"],
    patterns: [
      /\b(orm|query\s+builder|schema\s+migration|database\s+migration|type-?safe\s+sql)\b/i,
    ],
  },
  {
    slug: "realtime",
    label: "Realtime, Queues & Messaging",
    shortLabel: "Realtime & Queues",
    description: "Power live updates, WebSockets, pub/sub channels, background jobs, and event queues.",
    tags: ["realtime", "websocket", "websockets", "pubsub", "queue", "queues", "messaging", "kafka", "sse", "background-jobs"],
    patterns: [
      /\b(real-?time|websocket|pub\/?sub|message\s+queue|job\s+queue|background\s+job|event\s+stream|collaborat)/i,
    ],
  },
  {
    slug: "ci-cd",
    label: "CI/CD & Build Automation",
    shortLabel: "CI/CD",
    description: "Automate builds, tests, releases, monorepo caching, and deployment pipelines.",
    tags: ["ci-cd", "ci", "cd", "automation", "pipeline", "monorepo", "build", "workflow", "github-actions"],
    patterns: [
      /\b(ci\/?cd|continuous\s+integration|continuous\s+deployment|build\s+pipeline|release\s+automation|monorepo|task\s+runner)\b/i,
    ],
  },
  {
    slug: "containers",
    label: "Containers & Orchestration",
    shortLabel: "Containers",
    description: "Package apps in Docker/OCI containers, run local dev environments, and orchestrate clusters.",
    tags: ["docker", "containers", "kubernetes", "k8s", "helm", "podman", "iac", "terraform"],
    patterns: [
      /\b(docker|container|kubernetes|k8s|helm|podman|compose|infrastructure\s+as\s+code|terraform)\b/i,
    ],
  },
  {
    slug: "hosting-deploy",
    label: "Hosting & Cloud Deployment",
    shortLabel: "Hosting & Deploy",
    description: "Deploy web apps, APIs, databases, and self-hosted stacks to the cloud or VPS.",
    tags: ["hosting", "deploy", "paas", "serverless", "edge", "cloud", "vps", "self-hosted"],
    categories: ["cloud"],
    patterns: [
      /\b(deploy|hosting|paas|serverless|edge\s+functions?|self-?host|vps|cloud\s+platform)\b/i,
    ],
  },
  {
    slug: "observability",
    label: "Observability, Logs & Error Tracking",
    shortLabel: "Observability",
    description: "Track production errors, monitor uptime, collect metrics/traces, and analyze web analytics.",
    tags: ["monitoring", "observability", "logging", "errors", "metrics", "tracing", "uptime", "analytics", "apm"],
    categories: ["monitoring"],
    patterns: [
      /\b(error\s+track|observability|uptime|log\s+manag|metrics|tracing|apm|alerting|web\s+analytics|crash\s+report)\b/i,
    ],
  },
  {
    slug: "etl-pipeline",
    label: "Data & ETL Pipelines",
    shortLabel: "Data & ETL",
    description: "Ingest, transform, schedule, and analyze structured datasets and analytics pipelines.",
    tags: ["etl", "data-pipeline", "analytics", "dataframe", "dbt", "airflow", "warehouse", "bi", "parquet"],
    patterns: [
      /\b(etl|data\s+pipeline|data\s+warehouse|dataframe|data\s+engineering|workflow\s+orchestration|batch\s+processing|analytics\s+engine)\b/i,
    ],
  },
  {
    slug: "scraping",
    label: "Web Scraping & Crawling",
    shortLabel: "Web Scraping",
    description: "Extract structured data from web pages, run headless browsers, and crawl sites for AI/ETL.",
    tags: ["scraping", "crawler", "crawling", "headless", "browser-automation", "extraction"],
    patterns: [
      /\b(web\s+scrap|crawl|headless\s+browser|html\s+extract|browser\s+automation|scrape)\b/i,
    ],
  },
  {
    slug: "e2e-testing",
    label: "Unit, Integration & E2E Testing",
    shortLabel: "App Testing",
    description: "Write fast unit tests, browser end-to-end tests, visual regression checks, and load tests.",
    tags: ["testing", "e2e", "unit-testing", "load-testing", "benchmark", "qa", "playwright", "vitest", "cypress"],
    categories: ["testing"],
    patterns: [
      /\b(unit\s+test|e2e|end-to-end|integration\s+test|load\s+test|visual\s+regression|test\s+runner|browser\s+testing)\b/i,
    ],
  },
  {
    slug: "code-quality",
    label: "Linting, Formatting & Static Analysis",
    shortLabel: "Code Quality",
    description: "Enforce code style, catch bugs statically, type-check, and speed up editor/CI checks.",
    tags: ["linter", "formatter", "linting", "static-analysis", "typecheck", "code-quality", "prettier", "eslint"],
    patterns: [
      /\b(lint|format(ter|ting)?|static\s+analysis|code\s+style|type-?check|code\s+quality|dead\s+code)\b/i,
    ],
  },
  {
    slug: "security-audit",
    label: "Security, Secrets & Vulnerability Scanning",
    shortLabel: "Security Audit",
    description: "Scan dependencies/containers for CVEs, detect leaked secrets, manage vaults, and audit TLS/headers.",
    tags: ["security", "scanning", "audit", "secrets", "vulnerability", "ssl", "tls", "encryption", "passwords"],
    categories: ["security"],
    patterns: [
      /\b(vulnerab|cve|secret\s+scan|security\s+audit|penetration|ssl|tls|encrypt|password|vault|sast|dast)\b/i,
    ],
  },
  {
    slug: "mobile-app",
    label: "Mobile App Development",
    shortLabel: "Mobile Apps",
    description: "Build, test, and ship cross-platform or native iOS and Android applications.",
    tags: ["mobile", "ios", "android", "react-native", "flutter", "expo", "swift", "kotlin"],
    patterns: [
      /\b(mobile\s+app|ios\s+and\s+android|react\s+native|flutter|cross-?platform\s+mobile|android|ios)\b/i,
    ],
  },
  {
    slug: "desktop-app",
    label: "Desktop App Development",
    shortLabel: "Desktop Apps",
    description: "Build native or web-powered cross-platform desktop applications for macOS, Windows, and Linux.",
    tags: ["desktop", "electron", "tauri", "native-app", "gui-framework"],
    patterns: [
      /\b(desktop\s+app|electron|tauri|cross-?platform\s+desktop|native\s+desktop)\b/i,
    ],
  },
  {
    slug: "design-prototyping",
    label: "UI Design, CSS & Prototyping",
    shortLabel: "UI & CSS",
    description: "Design interfaces, build component libraries, pick accessible color palettes, and craft CSS layouts.",
    tags: ["ui", "design", "components", "css", "tailwind", "palette", "icons", "fonts", "a11y", "accessibility", "animation"],
    categories: ["css", "color", "design"],
    patterns: [
      /\b(ui\s+component|design\s+system|prototyp|color\s+palette|css\s+(grid|flexbox|layout|gradient)|icon\s+pack|accessibility|wcag)\b/i,
    ],
  },
  {
    slug: "diagramming",
    label: "Diagrams & Whiteboarding",
    shortLabel: "Diagrams",
    description: "Draw architecture diagrams, ERDs, flowcharts, and collaborative technical whiteboards.",
    tags: ["diagram", "diagrams", "whiteboard", "erd", "flowchart", "mermaid", "architecture"],
    patterns: [
      /\b(diagram|whiteboard|flowchart|erd|entity\s+relationship|sequence\s+diagram|architecture\s+sketch)\b/i,
    ],
  },
  {
    slug: "media-optimization",
    label: "Image, Video & PDF Processing",
    shortLabel: "Media & PDF",
    description: "Compress images/SVGs, capture screenshots, convert media formats, and merge/generate PDFs.",
    tags: ["image", "compression", "optimizer", "svg", "screenshot", "pdf", "video", "audio", "markdown"],
    categories: ["media", "documents"],
    patterns: [
      /\b(compress\s+image|optimize\s+(image|svg|png|webp)|screenshot|pdf\s+(merge|split|generat|convert)|video\s+encod)\b/i,
    ],
  },
  {
    slug: "data-conversion",
    label: "JSON, SQL & Data Conversion",
    shortLabel: "Data & Formats",
    description: "Format, diff, validate, encode/decode, and convert JSON, YAML, CSV, Regex, and SQL.",
    tags: ["json", "yaml", "xml", "csv", "regex", "diff", "converter", "encoder", "decoder", "sql", "validator"],
    categories: ["data-formats", "encoding", "sql"],
    patterns: [
      /\b(json\s+(format|validat|convert|viewer|diff)|yaml|regex|base64|encode|decode|sql\s+format|data\s+format)\b/i,
    ],
  },
  {
    slug: "terminal-productivity",
    label: "Terminal & Developer Productivity",
    shortLabel: "Productivity",
    description: "Speed up daily dev workflows with launchers, shells, multiplexers, git clients, and CLI utilities.",
    tags: ["cli", "terminal", "shell", "productivity", "launcher", "git", "editor", "ide", "notes", "shortcuts"],
    categories: ["productivity", "cli", "git"],
    patterns: [
      /\b(terminal|shell|command-?line|app\s+launch|git\s+(client|workflow)|keyboard-?first|dotfile|multiplexer|package\s+manager|version\s+manager)\b/i,
    ],
  },
];

export const TASK_BY_SLUG = new Map<string, TaskDefinition>(TASKS.map((t) => [t.slug, t]));

export interface TaskDerivableTool {
  categorySlug: string;
  subcategorySlug?: string | null;
  description: string;
  tags: string[];
  useCases: string[];
  tasks?: string[];
  realUseCases?: { title: string; problem: string; workflow: string; outcome: string }[];
}

/**
 * Deterministically maps a tool's explicit tasks, tags, useCases, description,
 * and category into 1–4 canonical task slugs from `TASKS`.
 */
export function deriveTasksForTool(tool: TaskDerivableTool): string[] {
  const result = new Set<string>();
  for (const explicit of tool.tasks ?? []) {
    if (TASK_BY_SLUG.has(explicit)) result.add(explicit);
  }

  const tagSet = new Set(tool.tags.map((t) => t.toLowerCase().trim()));
  const textParts = [
    tool.description,
    ...tool.useCases,
    ...(tool.realUseCases ?? []).map((u) => `${u.title} ${u.problem} ${u.workflow}`),
    tool.subcategorySlug ?? "",
  ];
  const blob = textParts.join(" ");

  const scored: { slug: string; score: number }[] = [];
  for (const def of TASKS) {
    if (result.has(def.slug)) continue;
    let score = 0;
    if (def.tags) {
      for (const tg of def.tags) {
        if (tagSet.has(tg)) score += 3;
      }
    }
    for (const re of def.patterns) {
      if (re.test(blob)) score += 4;
    }
    if (def.categories?.includes(tool.categorySlug)) {
      // Category alone is a mild signal so tools in that category still get mapped
      // even if their short description uses different wording.
      score += 2;
    }
    if (score >= 3) {
      scored.push({ slug: def.slug, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  for (const s of scored) {
    if (result.size >= 4) break;
    result.add(s.slug);
  }

  // Fallback: if nothing hit >= 3, accept category match (score >= 2)
  if (result.size === 0) {
    for (const def of TASKS) {
      if (def.categories?.includes(tool.categorySlug)) {
        result.add(def.slug);
        break;
      }
    }
  }

  return [...result];
}
