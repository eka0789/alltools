import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CurlConverterClient } from "./client";
import { GeneratorNextStep } from "@/components/generator-next-step";

export const metadata: Metadata = {
  title: "cURL to Fetch, Axios & HTTPie Converter",
  description:
    "Konversi perintah cURL menjadi kode JavaScript/TypeScript fetch(), Axios, atau HTTPie secara instan di browser tanpa mengirim token ke server.",
  alternates: { canonical: "/generators/curl-converter" },
};

export default function CurlConverterPage() {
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
          cURL → Fetch / Axios / HTTPie
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tempel perintah cURL lengkap dengan header Authorization atau payload JSON. Konversi
          berjalan 100% lokal di browser Anda.
        </p>
      </header>
      <div className="mt-6">
        <CurlConverterClient />
      </div>
      <GeneratorNextStep />
    </div>
  );
}
