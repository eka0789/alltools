import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RegexClient } from "./client";

export const metadata: Metadata = {
  title: "Regex Tester & Explainer Indonesia",
  description:
    "Uji pola Regular Expression (RegEx) secara real-time lengkap dengan capture group, preset validasi Indonesia, dan penjelasan token per bagian.",
  alternates: { canonical: "/generators/regex" },
};

export default function RegexPage() {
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
        <h1 className="text-3xl font-bold tracking-tight">Regex Tester &amp; Penjelasan</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Uji pola regex beserta flag (`g`, `i`, `m`), lihat hasil match + capture group, dan baca
          penjelasan arti setiap token dalam bahasa Indonesia.
        </p>
      </header>
      <div className="mt-6">
        <RegexClient />
      </div>
    </div>
  );
}
