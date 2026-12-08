import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DevtoolsClient } from "./client";
import { GeneratorNextStep } from "@/components/generator-next-step";

export const metadata: Metadata = {
  title: "JWT Decoder, .env Validator, SQL Formatter & Quick Utils",
  description:
    "Kumpulan utilitas harian developer 100% client-side: dekode JWT tanpa kirim ke server, validasi file .env, format SQL, Base64, dan generator UUID.",
  alternates: { canonical: "/generators/devtools" },
};

export default function DevtoolsUtilsPage() {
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
        <h1 className="text-3xl font-bold tracking-tight">Quick DevTools Suite</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Utilitas harian yang aman dijalankan 100% di browser: tidak ada token JWT atau isi{" "}
          <code>.env</code> yang pernah dikirim ke server.
        </p>
      </header>
      <div className="mt-6">
        <DevtoolsClient />
      </div>
      <GeneratorNextStep />
    </div>
  );
}
