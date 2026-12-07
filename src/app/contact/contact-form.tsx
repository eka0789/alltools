"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send, TriangleAlert } from "lucide-react";
import { SITE_CONTACT } from "@/lib/site";

type Topic = "general" | "project" | "billing" | "bug" | "partnership";

const TOPICS: { value: Topic; label: string }[] = [
  { value: "general", label: "Pertanyaan Umum / Feedback" },
  { value: "project", label: "Konsultasi & Order Proyek Kustom" },
  { value: "billing", label: "Pembayaran, Invoice & Pro Access" },
  { value: "bug", label: "Laporan Bug / Koreksi Data Tool" },
  { value: "partnership", label: "Sponsorship & Kerja Sama" },
];

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<Topic>("general");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [serverMsg, setServerMsg] = useState("");

  function validateClient(): boolean {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = "Nama minimal 2 karakter.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Masukkan alamat email yang valid.";
    }
    if (message.trim().length < 10) {
      next.message = "Mohon tuliskan pesan minimal 10 karakter.";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setServerMsg("");
    if (!validateClient()) return;

    setStatus("submitting");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
          website,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string[]>;
      };

      if (!res.ok || !data.ok) {
        if (data.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [k, v] of Object.entries(data.fieldErrors)) {
            if (v?.[0]) mapped[k] = v[0];
          }
          setErrors(mapped);
        }
        setStatus("error");
        setServerMsg(
          data.error ?? `Gagal mengirim pesan. Silakan email ke ${SITE_CONTACT.email}.`,
        );
        return;
      }

      setStatus("success");
      setName("");
      setEmail("");
      setTopic("general");
      setMessage("");
      setErrors({});
    } catch {
      setStatus("error");
      setServerMsg(`Terjadi gangguan jaringan. Anda bisa email langsung ke ${SITE_CONTACT.email}.`);
    }
  }

  if (status === "success") {
    return (
      <div
        role="status"
        className="card border-success/40 bg-success/5 p-6 text-sm"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
          <div>
            <h3 className="font-semibold text-foreground">Pesan Anda telah diterima</h3>
            <p className="mt-1 leading-relaxed text-muted-foreground">
              Terima kasih telah menghubungi AktifKoding. Kami akan merespons melalui email yang
              Anda cantumkan secepatnya pada jam kerja.
            </p>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="btn-secondary mt-4 text-xs"
            >
              Kirim pesan lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card space-y-4 p-6">
      {/* Honeypot anti-spam */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-medium">
            Nama Lengkap <span className="text-warning">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            placeholder="Nama Anda"
            className="input mt-1.5"
          />
          {errors.name && (
            <p id="contact-name-error" className="mt-1 text-xs text-warning">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="contact-email" className="block text-sm font-medium">
            Email <span className="text-warning">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            placeholder="you@example.com"
            className="input mt-1.5"
          />
          {errors.email && (
            <p id="contact-email-error" className="mt-1 text-xs text-warning">
              {errors.email}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="contact-topic" className="block text-sm font-medium">
          Topik
        </label>
        <select
          id="contact-topic"
          name="topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value as Topic)}
          className="input mt-1.5"
        >
          {TOPICS.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium">
          Pesan <span className="text-warning">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          required
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? "contact-message-error" : undefined}
          placeholder="Ceritakan pertanyaan, kendala invoice, masukan direktori, atau kebutuhan proyek Anda..."
          className="input mt-1.5 min-h-[120px] resize-y"
        />
        {errors.message && (
          <p id="contact-message-error" className="mt-1 text-xs text-warning">
            {errors.message}
          </p>
        )}
      </div>

      {status === "error" && serverMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning"
        >
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverMsg}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p className="text-xs text-muted-foreground">
          Dilindungi rate limit &amp; anti-spam. Data hanya dipakai untuk menindaklanjuti pesan Anda.
        </p>
        <button
          type="submit"
          disabled={status === "submitting"}
          className="btn-primary disabled:opacity-60"
        >
          {status === "submitting" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Mengirim…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Kirim Pesan
            </>
          )}
        </button>
      </div>
    </form>
  );
}
