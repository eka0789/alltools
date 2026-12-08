import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { WebhookHmacClient } from "./client";
import { GeneratorNextStep } from "@/components/generator-next-step";

export const metadata: Metadata = {
  title: "Webhook HMAC-SHA256 Signature Debugger",
  description:
    "Uji dan verifikasi signature HMAC-SHA256 untuk webhook DOKU Checkout v1, GitHub, dan REST webhook 100% di browser menggunakan Web Crypto API.",
  alternates: { canonical: "/generators/webhook-hmac" },
};

export default function WebhookHmacPage() {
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
          Webhook HMAC-SHA256 Signature Debugger
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Hitung SHA-256 Digest, String-to-Sign DOKU Checkout v1, dan signature HMAC-SHA256 secara
          lokal di browser tanpa pernah mengirim secret key Anda ke server.
        </p>
      </header>
      <div className="mt-6">
        <WebhookHmacClient />
      </div>
      <GeneratorNextStep />
    </div>
  );
}
