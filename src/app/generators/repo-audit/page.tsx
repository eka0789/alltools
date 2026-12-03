import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCatalog } from "@/lib/data";
import { RepoAuditClient } from "./client";

export const metadata: Metadata = {
  title: "Audit package.json & Repo GitHub Publik",
  description:
    "Analisis dependensi package.json atau repository GitHub publik: deteksi paket usang, duplikat, kelengkapan CI/Docker, dan rekomendasi tools dari katalog AktifKoding.",
  alternates: { canonical: "/generators/repo-audit" },
};

export default function RepoAuditPage() {
  const catalog = getCatalog();
  const toolCatalogMap: Record<
    string,
    { slug: string; name: string; description: string; categoryName: string; url: string }
  > = {};
  for (const slug of [
    "typescript",
    "vitest",
    "eslint",
    "biome",
    "drizzle-orm",
    "docker",
    "github-actions",
    "playwright",
    "sentry",
    "zod",
    "next-js",
    "prisma",
    "hono",
  ]) {
    const t = catalog.bySlug.get(slug);
    if (t) {
      toolCatalogMap[slug] = {
        slug: t.slug,
        name: t.name,
        description: t.description,
        categoryName: t.categoryName,
        url: t.url,
      };
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link
        href="/generators"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Semua Generator
      </Link>
      <header className="mt-3 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">
          Audit <code>package.json</code> &amp; Repo GitHub
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tempel isi <code>package.json</code> Anda (100% lokal di browser) atau masukkan URL
          repository GitHub publik untuk mendeteksi library usang, dependensi ganda, dan
          kelengkapan CI/Docker.
        </p>
      </header>
      <div className="mt-6">
        <RepoAuditClient catalogTools={toolCatalogMap} />
      </div>
    </div>
  );
}
