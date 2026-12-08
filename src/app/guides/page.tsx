import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { GUIDES } from "@/data/guides";
import { GuidesBrowser } from "./guides-browser";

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

      <GuidesBrowser guides={GUIDES} />
    </div>
  );
}
