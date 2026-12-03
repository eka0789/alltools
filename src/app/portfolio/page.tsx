import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FolderKanban, Quote, Sparkles, Star } from "lucide-react";
import { CASE_STUDIES } from "@/data/portfolio";
import { listApprovedTestimonials } from "@/lib/testimonials";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Portofolio & Testimoni Klien",
  description:
    "Studi kasus nyata proyek web, SaaS, optimasi database, dan integrasi AI yang dibangun bersama tim AktifKoding.",
  alternates: { canonical: "/portfolio" },
};

export default async function PortfolioPage() {
  const testimonials = await listApprovedTestimonials(12);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <header className="max-w-2xl">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          Studi Kasus &amp; Social Proof
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Portofolio &amp; Hasil Nyata Klien
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Contoh implementasi arsitektur, perbaikan performa, dan fitur produksi yang kami kerjakan
          bersama tim bisnis maupun developer.
        </p>
      </header>

      <section className="mt-10 grid gap-6 lg:grid-cols-3">
        {CASE_STUDIES.map((cs) => (
          <article key={cs.slug} className="card flex flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-medium text-accent">
                  {cs.categoryLabel}
                </span>
                <span className="font-mono text-muted-foreground">{cs.duration}</span>
              </div>
              <h2 className="mt-3 text-lg font-bold tracking-tight">{cs.title}</h2>
              <p className="mt-1 text-xs text-muted-foreground">{cs.clientIndustry}</p>
              <p className="mt-3 text-xs leading-relaxed text-foreground">{cs.summary}</p>

              <div className="mt-4 space-y-2 border-t border-border pt-3 text-xs">
                <p>
                  <strong className="text-foreground">Tantangan:</strong>{" "}
                  <span className="text-muted-foreground">{cs.challenge}</span>
                </p>
                <p>
                  <strong className="text-foreground">Solusi:</strong>{" "}
                  <span className="text-muted-foreground">{cs.solution}</span>
                </p>
              </div>

              <ul className="mt-4 space-y-1.5 text-xs">
                {cs.results.map((r) => (
                  <li key={r} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-border pt-4">
              {cs.stack.map((tech) => (
                <span key={tech} className="tag-badge">
                  {tech}
                </span>
              ))}
            </div>
          </article>
        ))}
      </section>

      <section className="mt-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold tracking-tight">Testimoni Klien Terverifikasi</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Dikirim langsung oleh klien setelah proyek berstatus Completed.
            </p>
          </div>
          <Link href="/order" className="btn-secondary text-xs">
            <FolderKanban className="h-3.5 w-3.5" />
            Hitung Estimasi Proyek
          </Link>
        </div>

        {testimonials.length === 0 ? (
          <div className="card mt-5 p-6 text-xs text-muted-foreground">
            Belum ada testimoni publik yang ditampilkan. Klien yang menyelesaikan order di
            dashboard dapat mengirim ulasan langsung dari halaman detail proyeknya.
          </div>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.id} className="card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: t.rating }).map((_, idx) => (
                        <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                      ))}
                    </div>
                    <Quote className="h-4 w-4 text-muted-foreground/50" />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-foreground">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-4 border-t border-border pt-3 text-xs">
                  <p className="font-semibold text-foreground">{t.authorName}</p>
                  <p className="text-muted-foreground">
                    {[t.authorRole, t.companyName].filter(Boolean).join(" · ") || t.projectTitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card-glow mt-14 flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8">
        <div className="max-w-xl">
          <h2 className="text-xl font-bold tracking-tight">Siap Memulai Proyek Anda?</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Gunakan kalkulator estimasi atau langsung isi wizard pengajuan proyek — mulai
            Rp50.000 dengan live chat developer.
          </p>
        </div>
        <Link href="/order" className="btn-primary glow-accent text-xs">
          Ajukan Proyek Sekarang
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
