import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ErdClient } from "./client";

export const metadata: Metadata = {
  title: "Visual ERD & Database Schema Generator",
  description:
    "Rancang tabel, kolom, dan relasi foreign key secara visual lalu ekspor ke SQL PostgreSQL, SQLite, Drizzle ORM, atau Prisma Schema.",
  alternates: { canonical: "/generators/erd" },
};

export default function ErdPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link
        href="/generators"
        className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Semua Generator
      </Link>
      <header className="mt-3 max-w-2xl">
        <h1 className="text-3xl font-bold tracking-tight">Visual ERD &amp; Schema Builder</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Susun tabel database dan relasi antar tabel secara interaktif, lalu ekspor langsung ke DDL
          PostgreSQL, SQLite, Drizzle ORM, atau Prisma.
        </p>
      </header>
      <div className="mt-6">
        <ErdClient />
      </div>
    </div>
  );
}
