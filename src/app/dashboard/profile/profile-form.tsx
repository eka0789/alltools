"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Loader2, Save } from "lucide-react";
import { PREFERRED_CONTACT_OPTIONS } from "@/lib/project-orders/constants";

interface ProfileFormProps {
  email: string;
  initialProfile: {
    fullName: string;
    whatsapp: string;
    companyName: string;
    preferredContact: string;
    username: string;
    headline: string;
    bio: string;
    githubUrl: string;
    websiteUrl: string;
    publicProfileEnabled: boolean;
    featuredStackSlugsText: string;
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
  const [username, setUsername] = useState(initialProfile.username);
  const [headline, setHeadline] = useState(initialProfile.headline);
  const [bio, setBio] = useState(initialProfile.bio);
  const [githubUrl, setGithubUrl] = useState(initialProfile.githubUrl);
  const [websiteUrl, setWebsiteUrl] = useState(initialProfile.websiteUrl);
  const [publicProfileEnabled, setPublicProfileEnabled] = useState(
    initialProfile.publicProfileEnabled,
  );
  const [featuredStackSlugsText, setFeaturedStackSlugsText] = useState(
    initialProfile.featuredStackSlugsText,
  );
  const [inAppEnabled, setInAppEnabled] = useState(initialPrefs.inAppEnabled);
  const [emailEnabled, setEmailEnabled] = useState(initialPrefs.emailEnabled);
  const [whatsappEnabled, setWhatsappEnabled] = useState(initialPrefs.whatsappEnabled);
  const [webPushEnabled, setWebPushEnabled] = useState(initialPrefs.webPushEnabled);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function toggleWebPush(checked: boolean) {
    setWebPushEnabled(checked);
    if (!checked || typeof window === "undefined") return;
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission().catch(() => undefined);
    }
    try {
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const infoRes = await fetch("/api/notifications/push-subscribe");
        const info = (await infoRes.json().catch(() => ({}))) as { vapidPublicKey?: string | null };
        if (info.vapidPublicKey && reg.pushManager) {
          const sub = await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: info.vapidPublicKey,
          });
          const json = sub.toJSON();
          if (json.endpoint && json.keys?.p256dh && json.keys?.auth) {
            await fetch("/api/notifications/push-subscribe", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ endpoint: json.endpoint, keys: json.keys }),
            });
          }
        }
      }
    } catch {
      // fallback to in-app notification API when VAPID is not set
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const featuredStackSlugs = featuredStackSlugsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const res = await fetch("/api/dashboard/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          whatsapp,
          companyName,
          preferredContact,
          username,
          headline,
          bio,
          githubUrl,
          websiteUrl,
          publicProfileEnabled,
          featuredStackSlugs,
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold">Profil Publik Developer (/u/username)</h2>
            <p className="text-xs text-muted-foreground">
              Tampilkan tech stack andalan Anda dan dapatkan badge SVG untuk README GitHub.
            </p>
          </div>
          {publicProfileEnabled && username.trim() && (
            <Link
              href={`/u/${username.trim().toLowerCase()}`}
              className="btn-secondary !py-1 text-xs"
            >
              Lihat Profil
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>

        <label className="flex items-center gap-2 text-xs font-medium">
          <input
            type="checkbox"
            checked={publicProfileEnabled}
            onChange={(e) => setPublicProfileEnabled(e.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Aktifkan halaman profil publik
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-medium">Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ekadev"
              className="input mt-1 font-mono text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-medium">Headline / Role</label>
            <input
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Fullstack Next.js & TypeScript Engineer"
              className="input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-medium">URL GitHub</label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/username"
              className="input mt-1 text-xs"
            />
          </div>
          <div>
            <label className="text-xs font-medium">URL Website / Portofolio</label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://website.com"
              className="input mt-1 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium">Bio Singkat</label>
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Ceritakan fokus engineering & pengalaman Anda..."
              className="input mt-1 w-full text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="text-xs font-medium">
              Slug Tools Stack Andalan (pisahkan dengan koma)
            </label>
            <input
              type="text"
              value={featuredStackSlugsText}
              onChange={(e) => setFeaturedStackSlugsText(e.target.value)}
              placeholder="drizzle-orm, vitest, hono, docker, sentry"
              className="input mt-1 font-mono text-xs"
            />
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
              onChange={(e) => void toggleWebPush(e.target.checked)}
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
