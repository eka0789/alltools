import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { EnvValidatorClient } from "./client";
import { GeneratorNextStep } from "@/components/generator-next-step";

export const metadata: Metadata = {
  title: ".env Validator, Leak Detector & Zod Schema Generator",
  description:
    "Audit file .env secara lokal di browser: deteksi secret ber-prefix NEXT_PUBLIC_/VITE_, buat .env.example aman, dan generate schema validasi Zod TypeScript.",
  alternates: { canonical: "/generators/env-validator" },
};

export default function EnvValidatorPage() {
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
          .env Validator &amp; Zod Schema Generator
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Periksa kebocoran rahasia ke bundle client (<code>NEXT_PUBLIC_*</code> /{" "}
          <code>VITE_*</code>), hasilkan <code>.env.example</code> tanpa nilai sensitif, dan ekspor{" "}
          <code>src/env.ts</code> berbasis Zod — semua berjalan lokal tanpa mengirim file Anda ke
          server.
        </p>
      </header>
      <div className="mt-6">
        <EnvValidatorClient />
      </div>
      <GeneratorNextStep />
    </div>
  );
}
