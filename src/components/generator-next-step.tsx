import Link from "next/link";
import { ArrowRight, FolderKanban, Layers, Sparkles } from "lucide-react";
import { MonetagSupportLink } from "@/components/monetag-support-link";

export function GeneratorNextStep() {
  return (
    <section className="mt-10 rounded-xl border border-border bg-muted/30 p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            Next Step on AktifKoding
          </p>
          <h2 className="mt-1 text-base font-semibold tracking-tight">
            Butuh starter template siap produksi, AI Code Review, atau bantuan tim?
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Percepat setup proyek Anda dengan template full-stack, cek keamanan kode sebelum
            deploy, atau ajukan proyek kustom mulai Rp50.000.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/templates" className="btn-secondary text-xs">
            <Layers className="h-3.5 w-3.5" />
            Project Templates
          </Link>
          <Link href="/ai-review" className="btn-secondary text-xs">
            <Sparkles className="h-3.5 w-3.5" />
            AI Code Review
          </Link>
          <Link href="/order" className="btn-primary text-xs">
            <FolderKanban className="h-3.5 w-3.5" />
            Order Proyek
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <MonetagSupportLink slot="generator" />
        </div>
      </div>
    </section>
  );
}
