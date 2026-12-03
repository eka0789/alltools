import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Coins, Share2, Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Program Affiliate & Referral AktifKoding",
  description:
    "Dapatkan komisi 20% untuk setiap teman atau tim yang membeli Pro Lifetime, Paket Tim, atau Template Premium AktifKoding melalui link referral Anda.",
  alternates: { canonical: "/affiliates" },
};

export default function AffiliatesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          Komisi 20% Per Transaksi Lunas
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Program Affiliate AktifKoding
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Rekomendasikan AktifKoding Pro, Paket Tim, dan Template Proyek kepada komunitas developer
          Anda dan dapatkan komisi 20% otomatis untuk setiap pembelian valid.
        </p>
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <Share2 className="h-5 w-5 text-accent" />
          <h2 className="mt-3 text-sm font-semibold">1. Ambil Link Unik</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Login ke halaman Akun Anda dan salin link referral <code>?ref=KODE</code> secara instan.
          </p>
        </div>
        <div className="card p-5">
          <CheckCircle2 className="h-5 w-5 text-accent" />
          <h2 className="mt-3 text-sm font-semibold">2. Atribusi Cookie 30 Hari</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Pengunjung yang mendaftar &amp; membeli dalam 30 hari otomatis terhubung ke akun Anda.
          </p>
        </div>
        <div className="card p-5">
          <Coins className="h-5 w-5 text-accent" />
          <h2 className="mt-3 text-sm font-semibold">3. Terima Komisi 20%</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Pantau jumlah klik, konversi, dan pencairan dana langsung dari dashboard Akun Saya.
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/account" className="btn-primary text-xs">
          Buka Dashboard Affiliate di Akun Saya
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link href="/pricing" className="btn-secondary text-xs">
          Lihat Produk yang Dipromosikan
        </Link>
      </div>
    </div>
  );
}
