export type AuditSeverity = "critical" | "warning" | "info";

export interface RepoAuditFinding {
  severity: AuditSeverity;
  category: "deprecated" | "duplicate" | "hygiene" | "security";
  title: string;
  detail: string;
  suggestion: string;
  recommendedToolSlug?: string;
}

export interface RepoAuditReport {
  packageName: string;
  version: string;
  score: number;
  dependencyCount: number;
  devDependencyCount: number;
  detectedStack: string[];
  findings: RepoAuditFinding[];
  recommendedToolSlugs: string[];
  repoMeta?: {
    fullName: string;
    stars: number;
    defaultBranch: string;
    hasDockerfile: boolean;
    hasCiWorkflow: boolean;
    hasTsConfig: boolean;
    hasReadme: boolean;
    hasLockfile: boolean;
    hasEnvExample: boolean;
  };
}

const DEPRECATED_PACKAGES: Record<
  string,
  { replacement: string; reason: string; severity: AuditSeverity; slug?: string }
> = {
  moment: {
    replacement: "date-fns atau dayjs",
    reason: "Moment.js berstatus maintenance-mode dan berukuran bundle sangat besar.",
    severity: "warning",
  },
  request: {
    replacement: "fetch() bawaan Node 20+ atau ky/axios",
    reason: "Package `request` sudah deprecated sejak 2020.",
    severity: "critical",
  },
  "request-promise": {
    replacement: "fetch() bawaan Node 20+ atau undici",
    reason: "Turunan `request` yang sudah tidak dipelihara.",
    severity: "critical",
  },
  tslint: {
    replacement: "ESLint + typescript-eslint atau Biome",
    reason: "TSLint sudah dihentikan sejak 2019.",
    severity: "critical",
    slug: "eslint",
  },
  "node-sass": {
    replacement: "sass (Dart Sass) atau Tailwind CSS",
    reason: "`node-sass` deprecated dan sering gagal compile di Node versi baru.",
    severity: "warning",
  },
  "crypto-js": {
    replacement: "node:crypto atau Web Crypto API",
    reason: "Runtime Node & browser modern sudah menyediakan API kriptografi native tanpa dependensi.",
    severity: "info",
  },
  uuid: {
    replacement: "crypto.randomUUID()",
    reason: "Node 19+ dan seluruh browser modern mendukung `crypto.randomUUID()` secara native.",
    severity: "info",
  },
};

const OVERLAPPING_GROUPS: {
  label: string;
  packages: string[];
  suggestion: string;
  slug?: string;
}[] = [
  {
    label: "HTTP client ganda",
    packages: ["axios", "got", "ky", "node-fetch", "superagent"],
    suggestion: "Standarkan pada satu HTTP client (atau `fetch` native Node 20+) untuk mengecilkan bundle.",
  },
  {
    label: "Date library ganda",
    packages: ["moment", "dayjs", "date-fns", "luxon"],
    suggestion: "Pilih satu library tanggal agar tidak terjadi inkonsistensi format & bloat bundle.",
  },
  {
    label: "ORM / Query Builder ganda",
    packages: ["prisma", "@prisma/client", "drizzle-orm", "typeorm", "sequelize", "mongoose"],
    suggestion: "Konsolidasikan akses database ke satu ORM utama seperti Drizzle ORM atau Prisma.",
    slug: "drizzle-orm",
  },
  {
    label: "Test runner ganda",
    packages: ["jest", "vitest", "mocha", "ava"],
    suggestion: "Gunakan satu test runner utama (mis. Vitest) untuk mempercepat CI.",
    slug: "vitest",
  },
  {
    label: "Linter / Formatter ganda",
    packages: ["eslint", "@biomejs/biome", "jshint"],
    suggestion: "Pilih ESLint atau Biome secara konsisten agar konfigurasi tidak saling bertabrakan.",
    slug: "biome",
  },
];

export function parseGithubRepoUrl(
  rawUrl: string,
): { owner: string; repo: string } | null {
  let u: URL;
  try {
    u = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.hostname !== "github.com") return null;
  const parts = u.pathname.replace(/\.git$/i, "").split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const [owner, repo] = parts;
  if (!/^[a-zA-Z0-9._-]+$/.test(owner) || !/^[a-zA-Z0-9._-]+$/.test(repo)) {
    return null;
  }
  return { owner, repo };
}

export function auditPackageJson(
  rawJson: string,
  repoCheck?: {
    fullName: string;
    stars: number;
    defaultBranch: string;
    files: string[];
  },
): { ok: true; report: RepoAuditReport } | { ok: false; error: string } {
  let pkg: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "File package.json harus berupa JSON object." };
    }
    pkg = parsed as Record<string, unknown>;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `package.json tidak valid: ${err.message}` : "JSON invalid",
    };
  }

  const deps =
    pkg.dependencies && typeof pkg.dependencies === "object" && !Array.isArray(pkg.dependencies)
      ? (pkg.dependencies as Record<string, string>)
      : {};
  const devDeps =
    pkg.devDependencies &&
    typeof pkg.devDependencies === "object" &&
    !Array.isArray(pkg.devDependencies)
      ? (pkg.devDependencies as Record<string, string>)
      : {};

  const allDeps = new Map<string, string>([
    ...Object.entries(deps),
    ...Object.entries(devDeps),
  ]);

  const findings: RepoAuditFinding[] = [];
  const recSlugs = new Set<string>();
  const detectedStack: string[] = [];

  const stackChecks: [string, string, string?][] = [
    ["next", "Next.js", "next-js"],
    ["react", "React"],
    ["hono", "Hono", "hono"],
    ["express", "Express"],
    ["drizzle-orm", "Drizzle ORM", "drizzle-orm"],
    ["prisma", "Prisma", "prisma"],
    ["tailwindcss", "Tailwind CSS"],
    ["zod", "Zod", "zod"],
    ["typescript", "TypeScript", "typescript"],
    ["vitest", "Vitest", "vitest"],
    ["@sentry/nextjs", "Sentry", "sentry"],
  ];
  for (const [dep, label, slug] of stackChecks) {
    if (allDeps.has(dep)) {
      detectedStack.push(label);
      if (slug) recSlugs.add(slug);
    }
  }

  // 1. Deprecated packages
  for (const [name, meta] of Object.entries(DEPRECATED_PACKAGES)) {
    if (allDeps.has(name)) {
      findings.push({
        severity: meta.severity,
        category: "deprecated",
        title: `Dependensi usang: ${name} (${allDeps.get(name)})`,
        detail: meta.reason,
        suggestion: `Migrasi ke ${meta.replacement}.`,
        recommendedToolSlug: meta.slug,
      });
      if (meta.slug) recSlugs.add(meta.slug);
    }
  }

  // 2. Wildcard or git URL dependencies
  for (const [name, ver] of allDeps.entries()) {
    if (typeof ver === "string" && (ver.trim() === "*" || /^https?:\/\//i.test(ver.trim()))) {
      findings.push({
        severity: "critical",
        category: "security",
        title: `Versi dependensi tidak terkunci: ${name} ("${ver}")`,
        detail: "Rentang '*' atau URL eksternal berisiko breaking change atau supply-chain attack.",
        suggestion: "Gunakan versi semver spesifik + lockfile (package-lock.json / pnpm-lock.yaml).",
      });
    }
  }

  // 3. Overlapping / duplicate libraries (note: @prisma/client + prisma counts as 1)
  for (const group of OVERLAPPING_GROUPS) {
    const found = group.packages.filter((p) => {
      if (p === "@prisma/client" && allDeps.has("prisma")) return false;
      return allDeps.has(p);
    });
    if (found.length >= 2) {
      findings.push({
        severity: "warning",
        category: "duplicate",
        title: `${group.label}: ${found.join(" + ")}`,
        detail: `Terdeteksi ${found.length} library dengan fungsi serupa di proyek ini.`,
        suggestion: group.suggestion,
        recommendedToolSlug: group.slug,
      });
      if (group.slug) recSlugs.add(group.slug);
    }
  }

  // 4. Hygiene checks
  if (!allDeps.has("typescript")) {
    findings.push({
      severity: "info",
      category: "hygiene",
      title: "TypeScript belum terpasang",
      detail: "Type safety membantu mencegah bug runtime pada proyek yang terus berkembang.",
      suggestion: "Pertimbangkan migrasi bertahap ke TypeScript + Zod.",
      recommendedToolSlug: "typescript",
    });
    recSlugs.add("typescript");
  }

  const hasTests =
    allDeps.has("vitest") ||
    allDeps.has("jest") ||
    allDeps.has("@playwright/test") ||
    allDeps.has("mocha");
  if (!hasTests) {
    findings.push({
      severity: "warning",
      category: "hygiene",
      title: "Belum ada test framework terdeteksi",
      detail: "Tidak ditemukan Vitest, Jest, Playwright, maupun Mocha di dependencies.",
      suggestion: "Tambahkan Vitest untuk unit test cepat dan Playwright untuk E2E.",
      recommendedToolSlug: "vitest",
    });
    recSlugs.add("vitest");
    recSlugs.add("playwright");
  }

  const hasLinter = allDeps.has("eslint") || allDeps.has("@biomejs/biome");
  if (!hasLinter) {
    findings.push({
      severity: "info",
      category: "hygiene",
      title: "Belum ada linter (ESLint / Biome)",
      detail: "Linter menjaga konsistensi kode dan menangkap bug React/async lebih awal.",
      suggestion: "Pasang ESLint atau Biome di devDependencies + skrip CI.",
      recommendedToolSlug: "eslint",
    });
    recSlugs.add("eslint");
  }

  if (!pkg.engines) {
    findings.push({
      severity: "info",
      category: "hygiene",
      title: "Field `engines.node` belum didefinisikan",
      detail: "Tanpa batas versi Node, build CI/server bisa memakai versi berbeda dari lokal.",
      suggestion: 'Tambahkan `"engines": { "node": ">=20" }` di package.json.',
    });
  }

  const scripts =
    pkg.scripts && typeof pkg.scripts === "object" && !Array.isArray(pkg.scripts)
      ? (pkg.scripts as Record<string, string>)
      : {};
  const scriptKeys = Object.keys(scripts);
  const hasTypecheckScript =
    scriptKeys.some((k) => /typecheck|check-types|tsc/i.test(k)) ||
    Object.values(scripts).some((v) => typeof v === "string" && /\btsc\b/i.test(v));
  if (allDeps.has("typescript") && !hasTypecheckScript) {
    findings.push({
      severity: "info",
      category: "hygiene",
      title: "Belum ada script `typecheck` di package.json",
      detail: "TypeScript terpasang tetapi tidak ada skrip khusus seperti `\"typecheck\": \"tsc --noEmit\"`.",
      suggestion: 'Tambahkan `"typecheck": "tsc --noEmit"` agar CI bisa memverifikasi tipe sebelum deploy.',
      recommendedToolSlug: "typescript",
    });
  }

  let repoMeta: RepoAuditReport["repoMeta"] | undefined;
  if (repoCheck) {
    const lowerFiles = repoCheck.files.map((f) => f.toLowerCase());
    const hasDockerfile = lowerFiles.some((f) => f.includes("dockerfile"));
    const hasCiWorkflow = lowerFiles.some((f) => f.startsWith(".github/workflows"));
    const hasTsConfig = lowerFiles.includes("tsconfig.json");
    const hasReadme = lowerFiles.some((f) => f.startsWith("readme"));
    const hasLockfile = lowerFiles.some((f) =>
      ["package-lock.json", "pnpm-lock.yaml", "yarn.lock", "bun.lock", "bun.lockb"].includes(f),
    );
    const hasEnvExample = lowerFiles.some((f) =>
      f === ".env.example" || f === ".env.template" || f.endsWith("/.env.example"),
    );

    repoMeta = {
      fullName: repoCheck.fullName,
      stars: repoCheck.stars,
      defaultBranch: repoCheck.defaultBranch,
      hasDockerfile,
      hasCiWorkflow,
      hasTsConfig,
      hasReadme,
      hasLockfile,
      hasEnvExample,
    };

    if (!hasLockfile) {
      findings.push({
        severity: "warning",
        category: "security",
        title: "Lockfile tidak ditemukan di root repository",
        detail: "Tanpa package-lock.json / pnpm-lock.yaml, instalasi bisa menarik versi minor/patch yang berbeda.",
        suggestion: "Commit lockfile resmi ke Git dan gunakan `npm ci` / `pnpm install --frozen-lockfile` di CI.",
      });
    }
    if (!hasEnvExample) {
      findings.push({
        severity: "info",
        category: "hygiene",
        title: "Belum ada file .env.example",
        detail: "Developer baru atau CI kesulitan mengetahui environment variable apa saja yang wajib diisi.",
        suggestion: "Buat .env.example aman memakai .env Validator AktifKoding.",
      });
    }

    if (!hasCiWorkflow) {
      findings.push({
        severity: "warning",
        category: "hygiene",
        title: "Belum ada workflow GitHub Actions (.github/workflows)",
        detail: "Pengujian dan validasi build belum otomatis berjalan saat push/PR.",
        suggestion: "Tambahkan pipeline CI menggunakan GitHub Actions.",
        recommendedToolSlug: "github-actions",
      });
      recSlugs.add("github-actions");
    }
    if (!hasDockerfile) {
      findings.push({
        severity: "info",
        category: "hygiene",
        title: "Dockerfile belum tersedia di root repo",
        detail: "Containerisasi mempermudah deploy portabel ke VPS atau Cloud Run.",
        suggestion: "Gunakan Deployment Config Generator AktifKoding untuk membuat Dockerfile.",
        recommendedToolSlug: "docker",
      });
      recSlugs.add("docker");
    }
  }

  const penalty = findings.reduce(
    (acc, f) => acc + (f.severity === "critical" ? 18 : f.severity === "warning" ? 10 : 4),
    0,
  );
  const score = Math.max(15, 100 - penalty);

  return {
    ok: true,
    report: {
      packageName: typeof pkg.name === "string" ? pkg.name : "unnamed-project",
      version: typeof pkg.version === "string" ? pkg.version : "0.0.0",
      score,
      dependencyCount: Object.keys(deps).length,
      devDependencyCount: Object.keys(devDeps).length,
      detectedStack,
      findings,
      recommendedToolSlugs: Array.from(recSlugs).slice(0, 6),
      repoMeta,
    },
  };
}

export function formatAuditMarkdown(report: RepoAuditReport): string {
  const lines = [
    `# Repo Audit: ${report.packageName} (v${report.version})`,
    "",
    `- **Skor Kesehatan:** ${report.score}/100`,
    `- **Dependensi:** ${report.dependencyCount} prod, ${report.devDependencyCount} dev`,
    `- **Stack Terdeteksi:** ${report.detectedStack.join(", ") || "Umum / Custom"}`,
    "",
    `## Temuan (${report.findings.length})`,
    "",
  ];
  if (report.findings.length === 0) {
    lines.push("- Tidak ada isu dependensi atau kebersihan repository yang ditemukan.");
  } else {
    for (const f of report.findings) {
      lines.push(`- **[${f.severity.toUpperCase()}] ${f.title}** — ${f.detail} _Saran: ${f.suggestion}_`);
    }
  }
  lines.push("", "_Diaudit menggunakan AktifKoding Repo Audit (https://www.aktifkoding.biz.id/generators/repo-audit)_");
  return lines.join("\n");
}
