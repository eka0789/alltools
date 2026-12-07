import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CalendarClock, FolderKanban, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { ContactForm } from "./contact-form";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbSchema } from "@/lib/seo";
import { SITE_CONTACT, absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact & Support",
  description:
    "Hubungi tim AktifKoding untuk dukungan Pro, pertanyaan invoice, saran direktori, kerja sama sponsor, atau konsultasi proyek software kustom.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact & Support — AktifKoding",
    description:
      "Hubungi tim AktifKoding melalui formulir kontak, email resmi, konsultasi 15 menit, atau Project Order Wizard.",
    url: "/contact",
    type: "website",
  },
};

export default function ContactPage() {
  const contactPageLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Contact AktifKoding",
    description:
      "Official contact and support channels for AktifKoding Developer Tools & AI Productivity Platform.",
    url: absoluteUrl("/contact"),
    mainEntity: {
      "@type": "Organization",
      name: "AktifKoding",
      email: SITE_CONTACT.email,
      url: absoluteUrl("/"),
    },
  };
  const breadcrumbLd = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Contact", path: "/contact" },
  ]);

  const waHref = SITE_CONTACT.whatsappNumber
    ? `https://wa.me/${SITE_CONTACT.whatsappNumber.replace(/[^\d]/g, "")}`
    : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <JsonLd data={contactPageLd} />
      <JsonLd data={breadcrumbLd} />

      <nav className="mb-6 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="inline-flex min-h-6 items-center hover:text-foreground">Home</Link>
        <span className="mx-1.5">/</span>
        <span className="text-foreground">Contact</span>
      </nav>

      <header className="max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">Contact &amp; Support</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Ada pertanyaan seputar direktori tools, akses AktifKoding Pro, invoice DOKU, atau ingin
          mendiskusikan proyek pengembangan aplikasi? Gunakan formulir atau jalur kontak resmi di
          bawah ini.
        </p>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          <ContactForm />
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-semibold">Jalur Kontak Langsung</h2>
            <div className="mt-3 space-y-3 text-sm">
              <a
                href={`mailto:${SITE_CONTACT.email}`}
                className="flex items-start gap-2.5 rounded-lg border border-border p-3 transition-colors hover:border-accent/50"
              >
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">Email Resmi</p>
                  <p className="truncate text-xs text-muted-foreground">{SITE_CONTACT.email}</p>
                </div>
              </a>

              <a
                href={SITE_CONTACT.scheduleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2.5 rounded-lg border border-border p-3 transition-colors hover:border-accent/50"
              >
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                <div>
                  <p className="text-xs font-semibold text-foreground">Jadwalkan Call 15 Menit</p>
                  <p className="text-xs text-muted-foreground">
                    Diskusi teknis &amp; cakupan proyek via Cal.com
                  </p>
                </div>
              </a>

              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2.5 rounded-lg border border-border p-3 transition-colors hover:border-accent/50"
                >
                  <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />
                  <div>
                    <p className="text-xs font-semibold text-foreground">WhatsApp Resmi</p>
                    <p className="text-xs text-muted-foreground">{SITE_CONTACT.whatsappNumber}</p>
                  </div>
                </a>
              )}
            </div>
          </div>

          <div className="card border-accent/30 bg-accent-soft/30 p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold">
              <FolderKanban className="h-4 w-4 text-accent" aria-hidden />
              Ingin Order Proyek Kustom?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Gunakan Project Order Wizard untuk estimasi biaya transparan mulai Rp50.000, unggah
              dokumen referensi, dan live chat dengan developer.
            </p>
            <Link href="/order" className="btn-primary mt-4 w-full text-xs">
              Buka Halaman Order
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="card p-5 text-xs text-muted-foreground">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden />
              Koreksi Data &amp; Submit Tool
            </p>
            <p className="mt-1.5 leading-relaxed">
              Ingin menambahkan developer tool baru atau melaporkan tautan rusak? Gunakan{" "}
              <Link href="/submit" className="text-accent hover:underline">
                halaman Submit Tool
              </Link>{" "}
              atau tombol <em>Report an issue</em> di setiap halaman detail tool.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
