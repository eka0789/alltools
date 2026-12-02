"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { PREFERRED_CONTACT_OPTIONS } from "@/lib/project-orders/constants";

interface ProfileFormProps {
  email: string;
  initialProfile: {
    fullName: string;
    whatsapp: string;
    companyName: string;
    preferredContact: string;
  };
  initialPrefs: {
    inAppEnabled: boolean;
    emailEnabled: boolean;
    whatsappEnabled: boolean;
    webPushEnabled: boolean;
  };
}

export function ProfileForm({
  email,
  initialProfile,
  initialPrefs,
}: ProfileFormProps) {
  const [fullName, setFullName] = useState(initialProfile.fullName);
  const [whatsapp, setWhatsapp] = useState(initialProfile.whatsapp);
  const [companyName, setCompanyName] = useState(initialProfile.companyName);
  const [preferredContact, setPreferredContact] = useState(
    initialProfile.preferredContact === "whatsapp" ||
      initialProfile.preferredContact === "email"
      ? initialProfile.preferredContact
      : "chat",
  );
  const [inAppEnabled, setInAppEnabled] = useState(initialPrefs.inAppEnabled);
  const [emailEnabled, setEmailEnabled] = useState(initialPrefs.emailEnabled);
  const [whatsappEnabled, setWhatsappEnabled] = useState(initialPrefs.whatsappEnabled);
  const [webPushEnabled, setWebPushEnabled] = useState(initialPrefs.webPushEnabled);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/dashboard/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          whatsapp,
          companyName,
          preferredContact,
          inAppEnabled,
          emailEnabled,
          whatsappEnabled,
          webPushEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan profil.");
      setMessage({ ok: true, text: "Profil dan preferensi notifikasi berhasil disimpan." });
    } catch (err) {
      setMessage({
        ok: false,
        text: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <div className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-base font-semibold">Informasi Kontak Klien</h2>
        <p className="text-xs text-muted-foreground">
          Data ini akan otomatis terisi setiap kali Anda mengajukan order proyek baru.
        </p>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium">Email Akun</label>
            <input type="email" value={email} disabled className="input mt-1 text-xs opacity-70" />
          </div>
          <div>
            <label htmlFor="fullName" className="text-xs font-medium">
              Nama Lengkap
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama lengkap Anda"
              className="input mt-1 text-xs"
            />
          </div>
          <div>
            <label htmlFor="whatsapp" className="text-xs font-medium">
              Nomor WhatsApp
            </label>
            <input
              id="whatsapp"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="0812xxxxxxxx"
              className="input mt-1 text-xs"
            />
          </div>
          <div>
            <label htmlFor="companyName" className="text-xs font-medium">
              Nama Perusahaan (Opsional)
            </label>
            <input
              id="companyName"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              placeholder="PT / CV / Startup"
              className="input mt-1 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="preferredContact" className="text-xs font-medium">
              Komunikasi Utama yang Diinginkan
            </label>
            <select
              id="preferredContact"
              value={preferredContact}
              onChange={(e) => setPreferredContact(e.target.value as "chat" | "whatsapp" | "email")}
              className="input mt-1 text-xs"
            >
              {PREFERRED_CONTACT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="card space-y-4 p-5 sm:p-6">
        <h2 className="text-base font-semibold">Preferensi Channel Notifikasi</h2>
        <div className="space-y-3 text-xs">
          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={inAppEnabled}
              onChange={(e) => setInAppEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
            />
            <span>
              <strong className="block text-foreground">Notifikasi In-App (Real-Time)</strong>
              <span className="text-muted-foreground">
                Menampilkan badge lonceng dan pembaruan status langsung di dashboard.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
            />
            <span>
              <strong className="block text-foreground">Notifikasi Email</strong>
              <span className="text-muted-foreground">
                Kirim salinan email saat order dibuat, status berubah, atau penawaran dikirim.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={whatsappEnabled}
              onChange={(e) => setWhatsappEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
            />
            <span>
              <strong className="block text-foreground">Notifikasi WhatsApp (Opsional)</strong>
              <span className="text-muted-foreground">
                Izinkan tim menghubungi melalui WhatsApp untuk pembaruan mendesak.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-2.5">
            <input
              type="checkbox"
              checked={webPushEnabled}
              onChange={(e) => setWebPushEnabled(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
            />
            <span>
              <strong className="block text-foreground">Web Push (Opsional)</strong>
              <span className="text-muted-foreground">
                Preferensi pemberitahuan browser jika perangkat mendukung.
              </span>
            </span>
          </label>
        </div>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            message.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          {message.ok && <CheckCircle2 className="h-4 w-4" />}
          {message.text}
        </div>
      )}

      <button type="submit" disabled={saving} className="btn-primary glow-accent text-xs">
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Simpan Profil & Preferensi
      </button>
    </form>
  );
}
