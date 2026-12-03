"use client";

import { useEffect, useState } from "react";
import { Check, Copy, KeyRound, Loader2, Plus, Trash2 } from "lucide-react";

interface ApiKeyView {
  id: string;
  name: string;
  keyPrefix: string;
  lastUsedAt: number | null;
  createdAt: number;
}

export function ApiKeysPanel() {
  const [keys, setKeys] = useState<ApiKeyView[]>([]);
  const [name, setName] = useState("");
  const [newRawKey, setNewRawKey] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/account/api-keys", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { keys?: ApiKeyView[] } | null) => {
        if (active && data?.keys) setKeys(data.keys);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/account/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() || "CLI Token" }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { rawKey: string; key: ApiKeyView };
      setNewRawKey(data.rawKey);
      setKeys((prev) => [data.key, ...prev]);
      setName("");
    } finally {
      setCreating(false);
    }
  }

  async function revoke(id: string) {
    await fetch(`/api/account/api-keys/${encodeURIComponent(id)}`, { method: "DELETE" });
    setKeys((prev) => prev.filter((k) => k.id !== id));
  }

  async function copyKey() {
    if (!newRawKey) return;
    await navigator.clipboard.writeText(newRawKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section className="card mt-6 space-y-4 p-6">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <KeyRound className="h-4 w-4 text-accent" />
          API Keys &amp; AktifKoding CLI
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Gunakan API key ini dengan CLI <code>npx aktifkoding review</code> atau Bearer header untuk
          menggunakan kuota akun Pro Anda dari terminal.
        </p>
      </div>

      <form onSubmit={(e) => void create(e)} className="flex flex-wrap gap-2 text-xs">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Label token (mis. Laptop Kerja / CI)"
          className="input min-w-[200px] flex-1 text-xs"
        />
        <button type="submit" disabled={creating} className="btn-primary !py-1.5 text-xs">
          {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Buat API Key
        </button>
      </form>

      {newRawKey && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs">
          <p className="font-semibold text-emerald-300">
            Salin API Key Anda sekarang — hanya ditampilkan sekali!
          </p>
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-background/80 px-3 py-2 font-mono">
            <span className="truncate">{newRawKey}</span>
            <button type="button" onClick={() => void copyKey()} className="text-accent hover:underline">
              {copied ? <Check className="inline h-3.5 w-3.5" /> : <Copy className="inline h-3.5 w-3.5" />}{" "}
              {copied ? "Disalin" : "Salin"}
            </button>
          </div>
        </div>
      )}

      {keys.length > 0 && (
        <ul className="divide-y divide-border text-xs">
          {keys.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-2 py-2.5">
              <div>
                <span className="font-medium">{k.name}</span>
                <span className="ml-2 font-mono text-muted-foreground">{k.keyPrefix}…</span>
                <p className="text-[11px] text-muted-foreground">
                  Dibuat {new Date(k.createdAt).toLocaleDateString("id-ID")}
                  {k.lastUsedAt
                    ? ` · Terakhir dipakai ${new Date(k.lastUsedAt).toLocaleDateString("id-ID")}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void revoke(k.id)}
                className="inline-flex items-center gap-1 text-rose-400 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Cabut
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
