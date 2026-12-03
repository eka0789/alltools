import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { JsonToSchemaClient } from "./client";

export const metadata: Metadata = {
  title: "JSON to TypeScript, Zod & Drizzle Generator",
  description:
    "Konversi payload JSON menjadi interface TypeScript, schema validasi Zod, atau definisi tabel Drizzle ORM secara instan di browser.",
  alternates: { canonical: "/generators/json-to-schema" },
};

export default function JsonToSchemaPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link
        href="/generators"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Semua Generator
      </Link>
      <header className="mt-3 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">
          JSON → TypeScript / Zod / Drizzle
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tempel payload JSON API Anda dan langsung dapatkan tipe TypeScript, validasi Zod lengkap
          (email, UUID, URL, ISO date), atau tabel Drizzle ORM. 100% lokal di browser.
        </p>
      </header>
      <div className="mt-6">
        <JsonToSchemaClient />
      </div>
    </div>
  );
}
