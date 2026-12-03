import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock } from "lucide-react";
import { GUIDES } from "@/data/guides";

export const metadata: Metadata = {
  title: "Guides & Artikel Teknis Developer",
  description:
    "Panduan praktis arsitektur web, integrasi pembayaran DOKU, ORM TypeScript, SSE real-time, dan checklist production dari tim AktifKoding.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <BookOpen className="h-3.5 w-3.5 text-accent" />
          Engineering Guides
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Panduan &amp; Artikel Teknis
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Catatan teknis dan pola arsitektur nyata yang langsung terhubung ke tools dan starter
          template di katalog AktifKoding.
        </p>
      </header>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {GUIDES.map((g) => (
          <Link
            key={g.slug}
            href={`/guides/${g.slug}`}
            className="card group flex flex-col justify-between p-6 transition-colors hover:border-accent/50"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium text-accent">
                  {g.category}
                </span>
                <span className="inline-flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  {g.readingMinutes} mnt baca
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold tracking-tight group-hover:text-accent">
                {g.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{g.summary}</p>
            </div>
            <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-accent">
              Baca panduan
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
