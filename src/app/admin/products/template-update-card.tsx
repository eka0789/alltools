"use client";

import { useState } from "react";
import { BellRing, CheckCircle2, Loader2 } from "lucide-react";

export function TemplateUpdateCard({
  templates,
}: {
  templates: { slug: string; name: string; version: string }[];
}) {
  const [slug, setSlug] = useState(templates[0]?.slug ?? "");
  const [version, setVersion] = useState(templates[0]?.version ?? "1.1.0");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function sendUpdate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/templates/notify-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, version, notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ ok: false, text: data.error || "Gagal mengirim notifikasi update." });
        return;
      }
      setStatus({
        ok: true,
        text: `Notifikasi v${data.version} dikirim ke ${data.notifiedUsers} pembeli (${data.emailed} email).`,
      });
      setNotes("");
    } catch {
      setStatus({ ok: false, text: "Koneksi gagal." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card mt-9 space-y-3 p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <BellRing className="h-4 w-4 text-accent" />
        Kirim Notifikasi Update Template ke Pembeli
      </h2>
      <p className="text-xs text-muted-foreground">
        Kirim pemberitahuan in-app dan email ke seluruh pembeli template terkait &amp; pemilik Pro
        Lifetime saat ada rilis versi terbaru.
      </p>
      <form onSubmit={(e) => void sendUpdate(e)} className="grid gap-3 sm:grid-cols-3">
        <select
          value={slug}
          onChange={(e) => {
            const next = e.target.value;
            setSlug(next);
            const found = templates.find((t) => t.slug === next);
            if (found) setVersion(found.version);
          }}
          className="input text-xs sm:col-span-2"
        >
          {templates.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name} (v{t.version})
            </option>
          ))}
        </select>
        <input
          type="text"
          required
          value={version}
          onChange={(e) => setVersion(e.target.value)}
          placeholder="Versi, mis. 1.5.0"
          className="input text-xs"
        />
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Ringkasan perubahan (opsional)..."
          className="input text-xs sm:col-span-3"
        />
        <div className="flex items-center gap-3 sm:col-span-3">
          <button type="submit" disabled={busy || !slug} className="btn-primary text-xs">
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Kirim Update ke Pembeli
          </button>
          {status && (
            <span
              className={`inline-flex items-center gap-1 text-xs ${
                status.ok ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {status.ok && <CheckCircle2 className="h-3.5 w-3.5" />}
              {status.text}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
