import type { Metadata } from "next";
import { Code2 } from "lucide-react";
import { CODE_SNIPPETS } from "@/data/snippets";
import { SnippetsClient } from "./client";

export const metadata: Metadata = {
  title: "Code Snippets & AI Coding Rules (.cursorrules / AGENTS.md)",
  description:
    "Kumpulan code snippet terverifikasi untuk Next.js, Drizzle ORM, DOKU Webhook, SSE real-time, Docker, serta template .cursorrules dan AGENTS.md siap salin.",
  alternates: { canonical: "/snippets" },
};

export default function SnippetsPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          <Code2 className="h-3.5 w-3.5" />
          Verified Snippets &amp; AI Rules
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Library Code Snippets &amp; AI Rules
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Pola kode siap produksi (DOKU webhook, Drizzle pagination, SSE real-time, Dockerfile)
          serta aturan <code>.cursorrules</code> &amp; <code>AGENTS.md</code> yang tinggal salin atau
          unduh ke proyek Anda.
        </p>
      </header>

      <div className="mt-8">
        <SnippetsClient snippets={CODE_SNIPPETS} />
      </div>
    </div>
  );
}
