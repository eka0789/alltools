import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Layers, Star } from "lucide-react";
import { getPublicDeveloperProfile } from "@/lib/developer-profile";
import { ToolLogo } from "@/components/tool-logo";
import { CopyButton } from "@/components/copy-button";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const profile = await getPublicDeveloperProfile(username);
  if (!profile) return { title: "Developer not found" };
  return {
    title: `${profile.fullName} (@${profile.username}) — Tech Stack`,
    description: profile.headline,
    alternates: { canonical: `/u/${profile.username}` },
  };
}

export default async function PublicDeveloperPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const profile = await getPublicDeveloperProfile(username);
  if (!profile) notFound();

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://aktifkoding.biz.id";
  const badgeMarkdown = `[![AktifKoding Stack](${baseUrl}/api/badge/${profile.username})](${baseUrl}/u/${profile.username})`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <section className="card-glow p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs text-accent">@{profile.username}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              {profile.fullName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{profile.headline}</p>
            {profile.companyName && (
              <p className="mt-1 text-xs text-muted-foreground">{profile.companyName}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {profile.githubUrl && (
              <a
                href={profile.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary !py-1.5"
              >
                GitHub
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
            {profile.websiteUrl && (
              <a
                href={profile.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary !py-1.5"
              >
                Website
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
        {profile.bio && (
          <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
            {profile.bio}
          </p>
        )}
      </section>

      <section className="mt-8">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Layers className="h-4 w-4 text-accent" />
          Tech Stack Andalan ({profile.stackTools.length})
        </h2>
        {profile.stackTools.length === 0 ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Developer ini belum menambahkan tools ke stack publiknya.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {profile.stackTools.map((tool) => (
              <Link
                key={tool.slug}
                href={`/tools/${tool.slug}`}
                className="card flex items-center gap-3 p-4 transition-colors hover:border-accent/40"
              >
                <ToolLogo url={tool.url} name={tool.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{tool.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{tool.categoryName}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {profile.recentReviews.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Ulasan Tools Terbaru</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {profile.recentReviews.map((r) => (
              <Link
                key={r.toolSlug}
                href={`/tools/${r.toolSlug}`}
                className="card block p-4 text-xs transition-colors hover:border-accent/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">{r.toolName}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-400">
                    <Star className="h-3 w-3 fill-current" />
                    {r.rating}/5
                  </span>
                </div>
                <p className="mt-2 line-clamp-3 text-muted-foreground">{r.comment}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="card mt-8 space-y-2 p-5 text-xs">
        <p className="font-semibold">Badge GitHub README</p>
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 font-mono">
          <span className="truncate">{badgeMarkdown}</span>
          <CopyButton text={badgeMarkdown} label="markdown" />
        </div>
      </section>
    </div>
  );
}
