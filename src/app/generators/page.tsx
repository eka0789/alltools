import type { Metadata } from "next";
import Link from "next/link";
import {
  Braces,
  Clock,
  Database,
  Eye,
  FileCode2,
  FileCog,
  FolderGit2,
  KeyRound,
  Regex,
  Rocket,
  ShieldCheck,
  Terminal,
  Wrench,
} from "lucide-react";
import { GeneratorNextStep } from "@/components/generator-next-step";

export const metadata: Metadata = {
  title: "Generators & Developer Micro-Tools",
  description:
    "Generator boilerplate proyek, pembuat dokumentasi API, konfigurasi deployment, JSON to Zod/TypeScript, visual ERD, regex tester, dan cron builder — gratis di browser.",
  alternates: { canonical: "/generators" },
};

const PROJECT_GENERATORS = [
  {
    href: "/generators/boilerplate",
    icon: Rocket,
    title: "Boilerplate Generator",
    desc: "Rakit proyek Next.js, Vite, Express, Hono, atau FastAPI dengan database, auth, Docker, dan tests — unduh sebagai ZIP siap jalan.",
  },
  {
    href: "/generators/api-docs",
    icon: FileCode2,
    title: "API Docs Builder",
    desc: "Ubah daftar endpoint menjadi dokumentasi Markdown dan spec OpenAPI 3.1 — lengkap dengan inference schema dari contoh JSON.",
  },
  {
    href: "/generators/deployment",
    icon: FileCog,
    title: "Deployment Config Generator",
    desc: "Dockerfile, docker-compose, GitHub Actions, dan reverse proxy (Nginx/Caddy) untuk target Vercel, VPS Docker, atau VPS PM2.",
  },
];

const MICRO_TOOLS = [
  {
    href: "/generators/json-to-schema",
    icon: Braces,
    title: "JSON → TS / Zod / Drizzle",
    desc: "Ubah payload JSON API menjadi interface TypeScript, schema Zod, atau definisi tabel Drizzle ORM secara instan.",
  },
  {
    href: "/generators/erd",
    icon: Database,
    title: "Visual ERD & Schema Builder",
    desc: "Susun tabel, kolom, dan foreign key lalu ekspor ke SQL PostgreSQL, SQLite, Drizzle ORM, atau Prisma.",
  },
  {
    href: "/generators/regex",
    icon: Regex,
    title: "Regex Tester & Explainer",
    desc: "Uji pola RegEx lengkap dengan capture group, preset validasi Indonesia, dan penjelasan token per bagian.",
  },
  {
    href: "/generators/cron",
    icon: Clock,
    title: "Cron Expression Builder",
    desc: "Validasi jadwal cron 5-field dengan penjelasan bahasa Indonesia dan preview 6 jadwal eksekusi berikutnya.",
  },
  {
    href: "/generators/devtools",
    icon: KeyRound,
    title: "Quick DevTools Suite",
    desc: "JWT Decoder aman tanpa kirim ke server, .env validator, SQL formatter, Base64/URL encoder, dan UUID v4.",
  },
  {
    href: "/generators/repo-audit",
    icon: FolderGit2,
    title: "Audit package.json & Repo",
    desc: "Deteksi library usang, dependensi ganda, serta kelengkapan CI/Docker beserta rekomendasi tools pengganti.",
  },
  {
    href: "/generators/curl-converter",
    icon: Terminal,
    title: "cURL → Fetch / Axios / HTTPie",
    desc: "Ubah perintah cURL dengan header dan body JSON menjadi snippet fetch(), Axios, atau HTTPie secara lokal.",
  },
  {
    href: "/generators/og-preview",
    icon: Eye,
    title: "OpenGraph & Meta Previewer",
    desc: "Uji panjang title, deskripsi SEO, canonical URL, dan hasilkan Next.js Metadata atau tag HTML meta.",
  },
  {
    href: "/generators/webhook-hmac",
    icon: ShieldCheck,
    title: "Webhook HMAC-SHA256 Debugger",
    desc: "Hitung dan verifikasi signature HMAC-SHA256 DOKU Checkout v1 & webhook REST 100% di browser.",
  },
  {
    href: "/generators/env-validator",
    icon: KeyRound,
    title: ".env Validator & Zod Schema",
    desc: "Deteksi kebocoran secret NEXT_PUBLIC_/VITE_, buat .env.example aman, dan ekspor validasi Zod TypeScript.",
  },
];

export default function GeneratorsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <header className="max-w-2xl">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
          <Wrench className="h-3 w-3 text-accent" />
          Gratis — jalan sepenuhnya di browser Anda
        </p>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Generator &amp; Micro-Tools</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Kode Anda tidak pernah dikirim ke server: seluruh konfigurasi, schema, dan utilitas
          dihasilkan lokal di browser, tinggal unduh atau salin.
        </p>
      </header>

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Generator Proyek &amp; Infrastruktur
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          {PROJECT_GENERATORS.map((t) => (
            <Link key={t.href} href={t.href} className="card flex flex-col p-6 transition-colors hover:border-accent/40">
              <t.icon className="h-6 w-6 text-accent" />
              <h3 className="mt-3 text-sm font-semibold">{t.title}</h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-muted-foreground">{t.desc}</p>
              <span className="mt-4 text-sm text-accent">Buka →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Utilitas Harian Developer (100% Client-Side)
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MICRO_TOOLS.map((t) => (
            <Link key={t.href} href={t.href} className="card flex flex-col p-6 transition-colors hover:border-accent/40">
              <t.icon className="h-6 w-6 text-accent" />
              <h3 className="mt-3 text-sm font-semibold">{t.title}</h3>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-muted-foreground">{t.desc}</p>
              <span className="mt-4 text-sm text-accent">Buka →</span>
            </Link>
          ))}
        </div>
      </section>
      <GeneratorNextStep />
    </div>
  );
}
