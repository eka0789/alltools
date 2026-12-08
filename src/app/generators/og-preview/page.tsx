import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { OgPreviewClient } from "./client";
import { GeneratorNextStep } from "@/components/generator-next-step";

export const metadata: Metadata = {
  title: "OpenGraph & SEO Meta Tag Generator",
  description:
    "Uji panjang title, meta description, canonical URL, dan hasilkan kode HTML meta tag atau Next.js Metadata API secara instan.",
  alternates: { canonical: "/generators/og-preview" },
};

export default function OgPreviewPage() {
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
          OpenGraph &amp; SEO Meta Tag Previewer
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Simulasikan tampilan judul dan deskripsi halaman di hasil pencarian, lalu salin snippet
          Next.js Metadata atau HTML siap pakai.
        </p>
      </header>
      <div className="mt-6">
        <OgPreviewClient />
      </div>
      <GeneratorNextStep />
    </div>
  );
}
