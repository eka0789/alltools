import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  FolderKanban,
  MessageSquare,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { SERVICE_CATEGORIES } from "@/lib/project-orders/constants";
import { ServiceCategoryIcon } from "@/components/project-orders/status-badge";
import { CostEstimator } from "@/components/project-orders/cost-estimator";
import { listApprovedTestimonials } from "@/lib/testimonials";
import { Star } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbSchema } from "@/lib/seo";
import { absoluteUrl, getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order Layanan Pengembangan & Perbaikan Proyek",
  description:
    "Ajukan pembuatan aplikasi baru, perbaikan bug, penambahan fitur, atau konsultasi teknis bersama tim AktifKoding dengan budget fleksibel mulai Rp50.000.",
  alternates: { canonical: "/order" },
  openGraph: {
    title: "Order Layanan Pengembangan & Perbaikan Proyek — AktifKoding",
    description:
      "Ajukan pembuatan aplikasi baru, perbaikan bug, penambahan fitur, atau konsultasi teknis bersama tim AktifKoding.",
    url: "/order",
    type: "website",
  },
};

export default async function OrderHubPage() {
  const testimonials = await listApprovedTestimonials(3);
  const siteUrl = getSiteUrl();
  const serviceLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "AktifKoding Custom Software Development & Bug Fix Service",
    serviceType: "Software Development, Bug Fixing, Feature Implementation, Technical Consulting",
    description:
      "Custom web & mobile application development, bug fixing, database optimization, and technical consulting with transparent milestone quotes and live developer chat.",
    url: absoluteUrl("/order"),
    provider: {
      "@type": "Organization",
      name: "AktifKoding",
      url: `${siteUrl}/`,
    },
    areaServed: "ID",
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: "50000",
      description: "Flexible project budget starting from Rp50.000",
      url: absoluteUrl("/order/new"),
    },
  };
  const breadcrumbLd = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Order Proyek", path: "/order" },
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <JsonLd data={serviceLd} />
      <JsonLd data={breadcrumbLd} />
      {/* Hero */}
      <section className="card-glow relative overflow-hidden p-7 sm:p-10">
        <div className="hero-grid absolute inset-0 opacity-60" aria-hidden />
        <div className="relative max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            AktifKoding Project Order & Collaboration
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
            Bangun Aplikasi, Perbaiki Bug, atau Konsultasi Teknis —{" "}
            <span className="text-accent">Semua dalam Satu Alur</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Jelaskan kebutuhan proyek Anda, tentukan sendiri nominal budget (mulai dari{" "}
            <strong className="text-foreground">Rp50.000</strong> atau fleksibel), unggah dokumen
            referensi secara privat, dan berkolaborasi langsung lewat live chat bersama developer
            AktifKoding.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/order/new" className="btn-primary glow-accent !px-5 !py-2.5">
              Ajukan Proyek Sekarang
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/dashboard" className="btn-secondary !px-5 !py-2.5">
              <FolderKanban className="h-4 w-4" />
              Dashboard Proyek Saya
            </Link>
            <Link href="/portfolio" className="btn-secondary !px-5 !py-2.5">
              Portofolio &amp; Studi Kasus
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive Cost Estimator */}
      <CostEstimator />

      {/* 5 Service Categories */}
      <section className="mt-10">
        <div className="mb-5">
          <h2 className="text-xl font-bold tracking-tight">Pilih Layanan yang Anda Butuhkan</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Klik salah satu kategori untuk langsung masuk ke formulir wizard dengan kategori
            terpilih.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICE_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/order/new?category=${cat.id}`}
              className="card group flex flex-col justify-between p-5 transition-all hover:border-accent/60 hover:bg-card-hover"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-accent-soft/50 text-accent transition-transform group-hover:scale-105">
                    <ServiceCategoryIcon category={cat.id} className="h-5 w-5" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">{cat.label}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {cat.description}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {cat.subcategories.slice(0, 4).map((sub) => (
                    <span key={sub} className="tag-badge">
                      {sub}
                    </span>
                  ))}
                </div>
              </div>
              <p className="mt-4 border-t border-border pt-3 text-xs font-medium text-accent">
                Ajukan {cat.shortLabel} →
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-12 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <CheckCircle2 className="h-5 w-5 text-accent" />
          <h3 className="mt-3 text-sm font-semibold">1. Wizard 5 Langkah Terstruktur</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Form adaptif dengan autosave, budget bebas (default Rp50.000), pilihan deadline, dan
            upload file referensi privat.
          </p>
        </div>
        <div className="card p-5">
          <MessageSquare className="h-5 w-5 text-accent" />
          <h3 className="mt-3 text-sm font-semibold">2. Live Chat & Penawaran Transparan</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Setiap order otomatis memiliki ruang diskusi real-time tersendiri beserta penawaran
            biaya & timeline resmi.
          </p>
        </div>
        <div className="card p-5">
          <ShieldCheck className="h-5 w-5 text-accent" />
          <h3 className="mt-3 text-sm font-semibold">3. Tracking Status & Keamanan Data</h3>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Pantau setiap perubahan status, histori aktivitas, dan unduh file melalui signed URL
            yang aman dan privat.
          </p>
        </div>
      </section>

      {/* Approved Client Testimonials */}
      {testimonials.length > 0 && (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight">Kata Klien AktifKoding</h2>
            <Link href="/portfolio" className="text-xs text-accent hover:underline">
              Lihat Portofolio &amp; Studi Kasus →
            </Link>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {testimonials.map((t) => (
              <div key={t.id} className="card flex flex-col justify-between p-5 text-xs">
                <div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-foreground">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-3 border-t border-border pt-2.5">
                  <p className="font-semibold text-foreground">{t.authorName}</p>
                  <p className="text-muted-foreground">
                    {[t.authorRole, t.companyName].filter(Boolean).join(" · ") || t.projectTitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
