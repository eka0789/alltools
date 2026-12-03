"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { formatIdr } from "@/lib/products";
import type { SponsorPlan } from "@/lib/sponsors";

const PLANS: { id: SponsorPlan; label: string; price: number }[] = [
  { id: "verified", label: "Verified Listing (sekali bayar)", price: 99_000 },
  { id: "featured", label: "Featured Placement (/bulan)", price: 299_000 },
  { id: "category", label: "Category Sponsorship (/bulan)", price: 1_490_000 },
];

export function SponsorApplyClient({
  initialPlan,
  initialSlug,
}: {
  initialPlan: SponsorPlan;
  initialSlug: string;
}) {
  const [plan, setPlan] = useState<SponsorPlan>(initialPlan);
  const [toolSlug, setToolSlug] = useState(initialSlug);
  const [sponsorName, setSponsorName] = useState("");
  const [sponsorEmail, setSponsorEmail] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/sponsors/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan,
          toolSlug,
          sponsorName,
          sponsorEmail,
          categorySlug,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim pengajuan sponsor.");
        return;
      }
      setDone(true);
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card space-y-3 p-6 text-sm">
        <p className="flex items-center gap-2 font-semibold text-emerald-400">
          <CheckCircle2 className="h-5 w-5" />
          Pengajuan Sponsor Diterima!
        </p>
        <p className="text-xs text-muted-foreground">
          Tim kami akan meninjau slot untuk tool <code>{toolSlug}</code> dan menghubungi Anda melalui{" "}
          <strong>{sponsorEmail}</strong>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="card space-y-4 p-6 text-xs">
      <div>
        <label className="font-medium">Paket Sponsor</label>
        <select
          value={plan}
          onChange={(e) => setPlan(e.target.value as SponsorPlan)}
          className="input mt-1 text-xs"
        >
          {PLANS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label} — {formatIdr(p.price)}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="font-medium">Slug Tool di Katalog</label>
          <input
            type="text"
            required
            value={toolSlug}
            onChange={(e) => setToolSlug(e.target.value)}
            placeholder="mis. drizzle-orm"
            className="input mt-1 font-mono text-xs"
          />
        </div>
        <div>
          <label className="font-medium">Kategori Target (opsional)</label>
          <input
            type="text"
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            placeholder="mis. databases"
            className="input mt-1 font-mono text-xs"
          />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="font-medium">Nama Perusahaan / Vendor</label>
          <input
            type="text"
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="PT / Studio / Nama Brand"
            className="input mt-1 text-xs"
          />
        </div>
        <div>
          <label className="font-medium">Email Bisnis</label>
          <input
            type="email"
            required
            value={sponsorEmail}
            onChange={(e) => setSponsorEmail(e.target.value)}
            placeholder="team@brand.com"
            className="input mt-1 text-xs"
          />
        </div>
      </div>
      <div>
        <label className="font-medium">Catatan Tambahan (opsional)</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Tanggal mulai yang diinginkan atau detail materi promo..."
          className="input mt-1 w-full text-xs"
        />
      </div>
      {error && <p className="text-rose-400">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary text-xs">
        {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        Kirim Pengajuan Sponsor
      </button>
    </form>
  );
}
