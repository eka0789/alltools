import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Code2, Layers, Users } from "lucide-react";
import { listPublicDeveloperProfiles } from "@/lib/developer-profile";
import { JsonLd } from "@/components/json-ld";
import { buildBreadcrumbSchema } from "@/lib/seo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Developer Stack Showcase",
  description:
    "Jelajahi stack tools pilihan komunitas developer AktifKoding, lengkap dengan profil publik dan badge GitHub README.",
  alternates: { canonical: "/showcase" },
};

export default async function ShowcasePage() {
  const profiles = await listPublicDeveloperProfiles(24);
  const breadcrumbLd = buildBreadcrumbSchema([
    { name: "Home", path: "/" },
    { name: "Stacks", path: "/stacks" },
    { name: "Showcase", path: "/showcase" },
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd data={breadcrumbLd} />

      <nav className="mb-6 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href="/stacks" className="hover:text-foreground">Stacks</Link>
        <span className="mx-1.5">/</span>
        <span className="text-foreground">Showcase</span>
      </nav>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <Users className="h-3.5 w-3.5 text-accent" />
            Community Tech Stacks
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-tight">Developer Stack Showcase</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Lihat kombinasi tools andalan developer di ekosistem AktifKoding. Setiap profil publik
            otomatis mendapatkan URL <code>/u/username</code> dan badge SVG untuk GitHub README.
          </p>
        </div>

        <Link href="/dashboard/profile" className="btn-primary text-xs">
          Buat Profil Stack Saya
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </header>

      {profiles.length === 0 ? (
        <div className="card mt-8 p-8 text-center">
          <Code2 className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <p className="mt-3 text-sm font-semibold">Belum ada profil publik yang aktif</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Aktifkan profil publik dan pilih stack favorit Anda di halaman Dashboard Profile untuk
            tampil di showcase dan mendapatkan badge GitHub README.
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link href="/dashboard/profile" className="btn-primary text-xs">
              Atur Profil Publik
            </Link>
            <Link href="/stacks" className="btn-secondary text-xs">
              Jelajahi Stack Explorer
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {profiles.map((p) => (
            <Link
              key={p.username}
              href={`/u/${p.username}`}
              className="card group flex flex-col justify-between p-5 transition-colors hover:border-accent/50"
            >
              <div>
                <p className="font-mono text-xs text-accent">@{p.username}</p>
                <h2 className="mt-1 text-base font-semibold group-hover:text-accent">
                  {p.fullName}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.headline}</p>
                {p.companyName && (
                  <p className="mt-1 text-[11px] text-muted-foreground/80">{p.companyName}</p>
                )}
              </div>
              {p.toolNames.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border pt-3">
                  {p.toolNames.map((name) => (
                    <span key={name} className="tag-badge">
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}

      <section className="card mt-10 flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-3">
          <Layers className="h-5 w-5 text-accent" />
          <div>
            <p className="text-sm font-semibold">Ingin merakit toolbox berdasarkan teknologi?</p>
            <p className="text-xs text-muted-foreground">
              Gunakan Stack Explorer untuk memilih kombinasi frontend, backend, database, dan DevOps.
            </p>
          </div>
        </div>
        <Link href="/stacks" className="btn-secondary text-xs">
          Buka Stack Explorer
        </Link>
      </section>
    </div>
  );
}
