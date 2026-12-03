import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CronClient } from "./client";

export const metadata: Metadata = {
  title: "Cron Expression Builder & Next Run Preview",
  description:
    "Susun dan validasi ekspresi Cron (5 field) lengkap dengan penjelasan bahasa Indonesia serta simulasi jadwal eksekusi berikutnya.",
  alternates: { canonical: "/generators/cron" },
};

export default function CronPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link
        href="/generators"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Semua Generator
      </Link>
      <header className="mt-3 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">Cron Expression Builder</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Buat jadwal cron untuk Vercel Cron, GitHub Actions, atau Linux crontab dengan arti yang
          jelas dan simulasi 6 jadwal eksekusi terdekat.
        </p>
      </header>
      <div className="mt-6">
        <CronClient />
      </div>
    </div>
  );
}
