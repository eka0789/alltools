import { NextRequest, NextResponse } from "next/server";
import { auditPackageJson, parseGithubRepoUrl } from "@/lib/generators/repo-audit";
import { getCatalog } from "@/lib/data";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!(await rateLimitPersistent(`repo-audit:${clientIp(req)}`, 15, 60_000)).ok) {
    return NextResponse.json({ error: "Terlalu banyak permintaan. Coba sebentar lagi." }, { status: 429 });
  }

  let repoUrl = "";
  try {
    const body = (await req.json()) as { repoUrl?: unknown };
    if (typeof body?.repoUrl === "string") repoUrl = body.repoUrl.trim();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = parseGithubRepoUrl(repoUrl);
  if (!parsed) {
    return NextResponse.json(
      { error: "Masukkan URL repository GitHub publik yang valid (https://github.com/owner/repo)." },
      { status: 400 },
    );
  }

  const headers: Record<string, string> = {
    "User-Agent": "AktifKoding-RepoAudit",
    Accept: "application/vnd.github+json",
  };
  if (process.env.GITHUB_TOKEN?.trim()) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN.trim()}`;
  }

  try {
    const repoRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
      { headers, signal: AbortSignal.timeout(10_000) },
    );
    if (!repoRes.ok) {
      return NextResponse.json(
        { error: "Repository GitHub tidak ditemukan atau bersifat privat." },
        { status: 404 },
      );
    }
    const repoMeta = (await repoRes.json()) as {
      full_name: string;
      stargazers_count: number;
      default_branch: string;
    };
    const branch = repoMeta.default_branch || "main";

    const [pkgRes, treeRes] = await Promise.all([
      fetch(
        `https://raw.githubusercontent.com/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/${encodeURIComponent(branch)}/package.json`,
        { headers: { "User-Agent": "AktifKoding-RepoAudit" }, signal: AbortSignal.timeout(10_000) },
      ),
      fetch(
        `https://api.github.com/repos/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
        { headers, signal: AbortSignal.timeout(10_000) },
      ),
    ]);

    if (!pkgRes.ok) {
      return NextResponse.json(
        { error: "File package.json tidak ditemukan di root repository ini." },
        { status: 404 },
      );
    }

    const pkgText = await pkgRes.text();
    let files: string[] = [];
    if (treeRes.ok) {
      const treeData = (await treeRes.json()) as { tree?: { path?: string }[] };
      files = (treeData.tree ?? [])
        .map((n) => n.path ?? "")
        .filter(Boolean)
        .slice(0, 500);
    }

    const audited = auditPackageJson(pkgText, {
      fullName: repoMeta.full_name,
      stars: repoMeta.stargazers_count ?? 0,
      defaultBranch: branch,
      files,
    });

    if (!audited.ok) {
      return NextResponse.json({ error: audited.error }, { status: 400 });
    }

    const catalog = getCatalog();
    const recommendedTools = audited.report.recommendedToolSlugs
      .map((s) => catalog.bySlug.get(s))
      .filter((t): t is NonNullable<typeof t> => Boolean(t))
      .map((t) => ({
        slug: t.slug,
        name: t.name,
        description: t.description,
        categoryName: t.categoryName,
        url: t.url,
      }));

    return NextResponse.json({
      ok: true,
      report: audited.report,
      recommendedTools,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghubungi GitHub API. Coba lagi atau tempel package.json langsung." },
      { status: 502 },
    );
  }
}
