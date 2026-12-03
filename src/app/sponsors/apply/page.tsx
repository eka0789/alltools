import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { SponsorApplyClient } from "./client";

export const metadata: Metadata = {
  title: "Ajukan Sponsored Listing — AktifKoding",
  description:
    "Tampilkan tool developer Anda dengan badge Verified Sponsor dan placement khusus di direktori AktifKoding.",
  alternates: { canonical: "/sponsors/apply" },
};

export default async function SponsorApplyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const planRaw = typeof sp.plan === "string" ? sp.plan : "featured";
  const initialPlan =
    planRaw === "verified" || planRaw === "category" ? planRaw : "featured";
  const initialSlug = typeof sp.tool === "string" ? sp.tool : "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Link
        href="/pricing"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Pricing &amp; Sponsors
      </Link>
      <header className="mt-4">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          Vendor Sponsorship
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">Ajukan Sponsored Listing</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Isi detail tool Anda di bawah ini. Tim AktifKoding akan meninjau dan mengirimkan link
          pembayaran DOKU setelah slot terkonfirmasi.
        </p>
      </header>
      <div className="mt-6">
        <SponsorApplyClient initialPlan={initialPlan} initialSlug={initialSlug} />
      </div>
    </div>
  );
}
