import type { SeedTool } from "./types";

export interface ToolMetaPatch {
  langs?: string[];
  fw?: string[];
  alt?: string[];
}

/**
 * Curated metadata enrichment merged into `ALL_SEED_TOOLS` at load time.
 * Keeps language, framework, and alternative graphs rich across major tools
 * without duplicating blocks across individual category seed files.
 * Validated by `scripts/validate-data.ts` so every key and `alt` slug must exist.
 */
export const TOOL_META_OVERRIDES: Record<string, ToolMetaPatch> = {
  // Frontend & UI
  htmx: { langs: ["html", "javascript"], fw: ["htmx"], alt: ["alpine-js", "react"] },
  "alpine-js": { langs: ["javascript", "html"], fw: ["alpine.js"], alt: ["htmx", "vue"] },
  "tailwind-css": { langs: ["css"], fw: ["tailwind"], alt: ["bootstrap"] },
  bootstrap: { langs: ["css", "javascript"], fw: ["bootstrap"], alt: ["tailwind-css"] },
  "material-ui": { langs: ["typescript", "javascript"], fw: ["react"], alt: ["shadcn-ui", "radix-ui"] },
  "shadcn-ui": { langs: ["typescript"], fw: ["react", "tailwind", "next.js"], alt: ["material-ui", "radix-ui"] },
  "radix-ui": { langs: ["typescript"], fw: ["react"], alt: ["shadcn-ui", "headless-ui"] },
  tanstack: { langs: ["typescript", "javascript"], fw: ["react", "vue", "solid"] },
  redux: { langs: ["typescript", "javascript"], fw: ["react"], alt: ["zustand", "jotai"] },
  zustand: { langs: ["typescript", "javascript"], fw: ["react"], alt: ["redux", "jotai"] },
  jotai: { langs: ["typescript", "javascript"], fw: ["react"], alt: ["zustand", "redux"] },
  "react-hook-form": { langs: ["typescript", "javascript"], fw: ["react"] },
  "framer-motion": { langs: ["typescript", "javascript"], fw: ["react"], alt: ["gsap"] },
  gsap: { langs: ["javascript", "typescript"], alt: ["framer-motion"] },
  vite: { langs: ["javascript", "typescript"], fw: ["vite", "react", "vue", "svelte"], alt: ["webpack"] },
  webpack: { langs: ["javascript", "typescript"], alt: ["vite", "rspack", "esbuild"] },
  eslint: { langs: ["javascript", "typescript"], alt: ["biome"] },
  prettier: { langs: ["javascript", "typescript", "css"], alt: ["biome"] },
  storybook: { langs: ["typescript", "javascript"], fw: ["react", "vue", "angular", "svelte"] },
  "headless-ui": { langs: ["typescript", "javascript"], fw: ["react", "vue", "tailwind"], alt: ["radix-ui"] },
  daisyui: { langs: ["css"], fw: ["tailwind"] },

  // Backend, APIs & Protocols
  express: { langs: ["javascript", "typescript"], fw: ["express", "node.js"], alt: ["fastify", "hono", "nestjs"] },
  hono: { langs: ["typescript", "javascript"], fw: ["hono"], alt: ["fastify", "express"] },
  graphql: { langs: ["typescript", "javascript", "go", "python"], alt: ["trpc", "grpc"] },
  grpc: { langs: ["go", "typescript", "python", "java", "rust"], alt: ["trpc", "graphql"] },
  "apollo-graphql": { langs: ["typescript", "javascript"], fw: ["react", "node.js"] },
  hasura: { langs: ["sql", "typescript"], alt: ["supabase", "appwrite"] },
  postman: { langs: ["javascript"], alt: ["insomnia", "bruno", "hoppscotch", "apidog"] },
  insomnia: { langs: ["javascript"], alt: ["postman", "bruno", "hoppscotch"] },
  hoppscotch: { langs: ["typescript"], alt: ["postman", "bruno", "insomnia"] },
  bruno: { langs: ["javascript"], alt: ["postman", "insomnia", "hoppscotch"] },
  swagger: { langs: ["yaml", "json"], alt: ["stoplight", "scalar"] },
  httpie: { langs: ["python"], alt: ["curl"] },
  auth0: { langs: ["typescript", "javascript"], fw: ["next.js", "react", "node.js"], alt: ["clerk", "auth-js", "keycloak"] },
  clerk: { langs: ["typescript", "javascript"], fw: ["next.js", "react"], alt: ["auth0", "better-auth", "auth-js"] },
  "auth-js": { langs: ["typescript", "javascript"], fw: ["next.js"], alt: ["better-auth", "clerk"] },
  "better-auth": { langs: ["typescript"], fw: ["next.js", "astro", "svelte"], alt: ["auth-js", "clerk", "logto"] },
  keycloak: { langs: ["java"], alt: ["auth0", "logto"] },

  // Databases & Data
  sqlite: { langs: ["sql", "c"], alt: ["duckdb", "turso", "postgresql"] },
  elasticsearch: { langs: ["json", "java"], alt: ["opensearch", "meilisearch", "typesense"] },
  opensearch: { langs: ["json", "java"], alt: ["elasticsearch", "meilisearch", "typesense"] },
  meilisearch: { langs: ["rust", "json"], alt: ["typesense", "elasticsearch"] },
  typesense: { langs: ["c++", "json"], alt: ["meilisearch", "elasticsearch"] },
  clickhouse: { langs: ["sql", "c++"], alt: ["duckdb"] },
  duckdb: { langs: ["sql", "python", "c++"], alt: ["clickhouse", "sqlite"] },
  cockroachdb: { langs: ["sql", "go"], alt: ["postgresql"] },
  supabase: { langs: ["sql", "typescript", "javascript"], fw: ["next.js", "react", "flutter"], alt: ["firebase", "appwrite", "pocketbase"] },
  firebase: { langs: ["javascript", "typescript", "dart", "swift", "kotlin"], fw: ["flutter", "react-native", "next.js"], alt: ["supabase", "appwrite"] },
  neon: { langs: ["sql", "typescript"], fw: ["next.js", "drizzle", "prisma"], alt: ["supabase", "turso"] },
  planetscale: { langs: ["sql"], alt: ["neon", "supabase"] },
  turso: { langs: ["sql", "typescript", "rust"], fw: ["next.js", "drizzle"], alt: ["neon", "sqlite"] },
  convex: { langs: ["typescript"], fw: ["react", "next.js"], alt: ["supabase", "firebase"] },
  pocketbase: { langs: ["go", "sql", "javascript"], alt: ["supabase", "appwrite"] },
  qdrant: { langs: ["rust", "python", "typescript"], alt: ["chroma", "pgvector"] },
  chroma: { langs: ["python", "typescript"], alt: ["qdrant", "pgvector"] },
  pgvector: { langs: ["sql", "python", "typescript"], alt: ["qdrant", "chroma"] },
  quicktype: { langs: ["typescript", "go", "java", "kotlin", "swift"], alt: ["transform"] },
  transform: { langs: ["typescript", "json"], fw: ["zod"], alt: ["quicktype"] },
  alembic: { langs: ["python", "sql"], fw: ["sqlalchemy"], alt: ["flyway", "liquibase"] },

  // DevOps, Cloud & Monitoring
  docker: { langs: ["yaml", "bash"], alt: ["podman"] },
  podman: { langs: ["yaml", "bash"], alt: ["docker"] },
  kubernetes: { langs: ["yaml", "go"], fw: ["kubernetes"] },
  helm: { langs: ["yaml", "go"], fw: ["kubernetes"] },
  terraform: { langs: ["hcl", "go"], alt: ["opentofu", "pulumi"] },
  opentofu: { langs: ["hcl", "go"], alt: ["terraform", "pulumi"] },
  pulumi: { langs: ["typescript", "python", "go", "c#"], alt: ["terraform", "opentofu"] },
  ansible: { langs: ["yaml", "python"] },
  vercel: { langs: ["typescript", "javascript"], fw: ["next.js", "astro", "svelte", "nuxt"], alt: ["netlify", "cloudflare"] },
  netlify: { langs: ["typescript", "javascript"], fw: ["astro", "next.js", "nuxt"], alt: ["vercel", "cloudflare"] },
  cloudflare: { langs: ["typescript", "javascript", "rust"], fw: ["hono", "next.js"], alt: ["vercel", "netlify"] },
  railway: { fw: ["next.js", "node.js", "fastapi", "laravel"], alt: ["render", "fly-io"] },
  render: { fw: ["next.js", "node.js", "django", "rails"], alt: ["railway", "fly-io"] },
  "fly-io": { fw: ["next.js", "phoenix", "go"], alt: ["railway", "render"] },
  sentry: { langs: ["typescript", "javascript", "python", "go", "rust"], fw: ["next.js", "react", "fastapi", "laravel"], alt: ["rollbar", "bugsnag"] },
  grafana: { langs: ["yaml", "sql"], alt: ["signoz", "datadog"] },
  prometheus: { langs: ["go", "yaml"] },
  signoz: { langs: ["go", "typescript"], alt: ["datadog", "grafana"] },
  plausible: { langs: ["elixir", "javascript"], alt: ["umami"] },
  umami: { langs: ["typescript", "javascript"], fw: ["next.js"], alt: ["plausible"] },

  // Testing & Mobile
  cypress: { langs: ["javascript", "typescript"], alt: ["playwright", "selenium"] },
  puppeteer: { langs: ["javascript", "typescript"], alt: ["playwright"] },
  jest: { langs: ["javascript", "typescript"], fw: ["react", "node.js"], alt: ["vitest", "mocha"] },
  vitest: { langs: ["typescript", "javascript"], fw: ["vite", "react", "vue", "svelte"], alt: ["jest"] },
  "testing-library": { langs: ["typescript", "javascript"], fw: ["react", "vue", "svelte"] },
  k6: { langs: ["javascript", "go"], alt: ["jmeter", "artillery", "locust"] },
  locust: { langs: ["python"], alt: ["k6", "artillery"] },
  msw: { langs: ["typescript", "javascript"], fw: ["react", "next.js", "vitest"] },
  expo: { langs: ["typescript", "javascript"], fw: ["react-native", "react"], alt: ["flutter"] },
  appwrite: { langs: ["typescript", "dart", "swift", "kotlin"], fw: ["flutter", "next.js"], alt: ["supabase", "firebase"] },

  // Runtimes, Editors, Git & Security
  "vs-code": { langs: ["typescript", "python", "go", "rust", "php"], alt: ["zed", "neovim"] },
  zed: { langs: ["rust", "typescript", "python"], alt: ["vs-code", "neovim"] },
  neovim: { langs: ["lua", "typescript", "rust", "go"], alt: ["vs-code", "vim", "zed"] },
  bun: { langs: ["javascript", "typescript"], alt: ["deno", "node-js"] },
  deno: { langs: ["typescript", "javascript", "rust"], alt: ["bun", "node-js"] },
  "node-js": { langs: ["javascript", "typescript"], alt: ["bun", "deno"] },
  pnpm: { langs: ["javascript", "typescript"], alt: ["npm", "yarn", "bun"] },
  npm: { langs: ["javascript", "typescript"], alt: ["pnpm", "yarn"] },
  github: { alt: ["gitlab", "bitbucket", "gitea"] },
  gitlab: { alt: ["github", "gitea", "forgejo"] },
  gitleaks: { langs: ["go"], alt: ["trufflehog", "gitguardian"] },
  trufflehog: { langs: ["go"], alt: ["gitleaks", "gitguardian"] },
  trivy: { langs: ["go"], alt: ["snyk"] },
  snyk: { langs: ["typescript", "python", "java", "go"], alt: ["trivy", "socket"] },
  "owasp-zap": { langs: ["java"] },
};

export function mergeToolMetaOverrides(tools: SeedTool[], slugOf: (t: SeedTool) => string): SeedTool[] {
  return tools.map((t) => {
    const slug = slugOf(t);
    const patch = TOOL_META_OVERRIDES[slug];
    if (!patch) return t;
    const mergeUnique = (a?: string[], b?: string[]) =>
      Array.from(new Set([...(a ?? []), ...(b ?? [])])).filter((v) => v !== slug);
    const langs = mergeUnique(t.langs, patch.langs);
    const fw = mergeUnique(t.fw, patch.fw);
    const alt = mergeUnique(t.alt, patch.alt);
    return {
      ...t,
      ...(langs.length > 0 ? { langs } : {}),
      ...(fw.length > 0 ? { fw } : {}),
      ...(alt.length > 0 ? { alt } : {}),
    };
  });
}
