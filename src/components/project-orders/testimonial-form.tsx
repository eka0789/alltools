"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Star } from "lucide-react";
import type { ProjectTestimonial } from "@/db/schema";

interface TestimonialFormProps {
  orderId: string;
  defaultAuthorName: string;
  defaultCompanyName: string;
  existing: ProjectTestimonial | null;
}

export function TestimonialForm({
  orderId,
  defaultAuthorName,
  defaultCompanyName,
  existing,
}: TestimonialFormProps) {
  const router = useRouter();
  const [rating, setRating] = useState(5);
  const [quote, setQuote] = useState("");
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [authorRole, setAuthorRole] = useState("");
  const [companyName, setCompanyName] = useState(defaultCompanyName);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (existing) {
    return (
      <section className="card space-y-2 p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            Testimoni Anda Terkirim
          </h2>
          <span className="text-xs text-muted-foreground">
            {existing.approved ? "Ditampilkan di Portofolio" : "Menunggu moderasi admin"}
          </span>
        </div>
        <div className="flex items-center gap-1 text-amber-400">
          {Array.from({ length: existing.rating }).map((_, idx) => (
            <Star key={idx} className="h-3.5 w-3.5 fill-current" />
          ))}
        </div>
        <p className="text-sm italic text-foreground">&ldquo;{existing.quote}&rdquo;</p>
      </section>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/project-orders/${encodeURIComponent(orderId)}/testimonial`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating, quote, authorName, authorRole, companyName }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim testimoni.");
        return;
      }
      router.refresh();
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card-glow space-y-4 p-5 sm:p-6">
      <div>
        <h2 className="text-base font-semibold">Proyek Selesai! Bagikan Pengalaman Anda</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Rating dan ulasan Anda membantu developer &amp; bisnis lain mengenal kualitas pengerjaan
          AktifKoding.
        </p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 text-xs">
        <div>
          <span className="font-medium">Rating</span>
          <div className="mt-1.5 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                aria-label={`Beri ${n} bintang`}
                className="p-1"
              >
                <Star
                  className={`h-5 w-5 ${
                    n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="Nama Anda"
            className="input text-xs"
          />
          <input
            type="text"
            value={authorRole}
            onChange={(e) => setAuthorRole(e.target.value)}
            placeholder="Jabatan (mis. CTO / Founder)"
            className="input text-xs"
          />
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Perusahaan (opsional)"
            className="input text-xs"
          />
        </div>

        <textarea
          rows={3}
          required
          minLength={10}
          value={quote}
          onChange={(e) => setQuote(e.target.value)}
          placeholder="Ceritakan hasil pengerjaan, kecepatan komunikasi, dan dampaknya untuk bisnis Anda..."
          className="input w-full text-xs"
        />

        {error && <p className="text-rose-400">{error}</p>}

        <button type="submit" disabled={submitting} className="btn-primary text-xs">
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Kirim Testimoni
        </button>
      </form>
    </section>
  );
}
