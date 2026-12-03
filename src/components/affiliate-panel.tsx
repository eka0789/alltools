"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Loader2, Save, Share2 } from "lucide-react";
import { formatIdr } from "@/lib/products";

interface AffiliateResponse {
  affiliate: {
    code: string;
    commissionRatePct: number;
    payoutInfo: string;
    totalClicks: number;
  };
  conversions: {
    id: number;
    orderInvoiceNo: string;
    orderAmountIdr: number;
    commissionIdr: number;
    status: string;
    createdAt: number;
  }[];
  totalEarnedIdr: number;
  pendingPayoutIdr: number;
}

export function AffiliatePanel() {
  const [data, setData] = useState<AffiliateResponse | null>(null);
  const [payoutInfo, setPayoutInfo] = useState("");
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);

  useEffect(() => {
    fetch("/api/affiliates/me", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((res: AffiliateResponse | null) => {
        if (!res) return;
        setData(res);
        setPayoutInfo(res.affiliate.payoutInfo ?? "");
      })
      .catch(() => undefined);
  }, []);

  if (!data) {
    return (
      <section className="card mt-6 p-6 text-xs text-muted-foreground">
        Memuat program afiliasi Anda...
      </section>
    );
  }

  const refUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/pricing?ref=${data.affiliate.code}`
      : `https://aktifkoding.biz.id/pricing?ref=${data.affiliate.code}`;

  async function copyLink() {
    await navigator.clipboard.writeText(refUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function savePayout(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(false);
    try {
      const res = await fetch("/api/affiliates/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payoutInfo }),
      });
      if (res.ok) setSavedMsg(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card mt-6 space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Share2 className="h-4 w-4 text-accent" />
            Program Affiliate &amp; Referral ({data.affiliate.commissionRatePct}% Komisi)
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Bagikan link Anda untuk mendapat komisi {data.affiliate.commissionRatePct}% setiap
            pembelian Pro Lifetime, Paket Tim, atau Template.
          </p>
        </div>
        <span className="rounded-full bg-accent-soft px-3 py-1 font-mono text-xs font-semibold text-accent">
          Kode: {data.affiliate.code}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs">
        <code className="min-w-0 flex-1 truncate font-mono">{refUrl}</code>
        <button type="button" onClick={() => void copyLink()} className="btn-secondary !px-2.5 !py-1 text-xs">
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Disalin!" : "Salin Link"}
        </button>
      </div>

      <div className="grid gap-3 text-xs sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-background/60 p-3">
          <p className="text-muted-foreground">Total Klik</p>
          <p className="mt-1 font-mono text-lg font-bold">{data.affiliate.totalClicks}</p>
        </div>
        <div className="rounded-lg border border-border bg-background/60 p-3">
          <p className="text-muted-foreground">Total Komisi</p>
          <p className="mt-1 font-mono text-lg font-bold text-emerald-400">
            {formatIdr(data.totalEarnedIdr)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-background/60 p-3">
          <p className="text-muted-foreground">Menunggu Pencairan</p>
          <p className="mt-1 font-mono text-lg font-bold text-amber-400">
            {formatIdr(data.pendingPayoutIdr)}
          </p>
        </div>
      </div>

      <form onSubmit={(e) => void savePayout(e)} className="flex flex-wrap items-center gap-2 text-xs">
        <input
          type="text"
          value={payoutInfo}
          onChange={(e) => setPayoutInfo(e.target.value)}
          placeholder="Rekening / e-Wallet pencairan (mis. BCA 123456 a.n. Nama / GoPay)"
          className="input min-w-[240px] flex-1 text-xs"
        />
        <button type="submit" disabled={saving} className="btn-secondary !py-1.5 text-xs">
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Simpan Rekening
        </button>
        {savedMsg && <span className="text-emerald-400">Tersimpan</span>}
      </form>

      {data.conversions.length > 0 && (
        <ul className="divide-y divide-border border-t border-border pt-2 text-xs">
          {data.conversions.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2">
              <div>
                <code className="font-mono">{c.orderInvoiceNo}</code>
                <span className="ml-2 text-muted-foreground">
                  ({new Date(c.createdAt).toLocaleDateString("id-ID")})
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold text-emerald-400">
                  +{formatIdr(c.commissionIdr)}
                </span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">{c.status}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
