import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONTACT } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Kebijakan Privasi AktifKoding: bagaimana data akun, formulir kontak, generator browser-only, AI Code Review, dan pembayaran DOKU ditangani.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav className="mb-6 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span className="mx-1.5">/</span>
        <span className="text-foreground">Privacy Policy</span>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-xs text-muted-foreground">
        Terakhir diperbarui: 7 Desember 2026
      </p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>
          AktifKoding menghargai privasi Anda. Dokumen ini menjelaskan secara transparan data apa
          yang kami proses saat Anda menggunakan direktori tools, generator, AI Code Review,
          formulir kontak, maupun layanan order proyek di AktifKoding.
        </p>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">1. Fitur Tanpa Akun &amp; Penyimpanan Lokal</h2>
          <p>
            Menjelajahi direktori tools, perbandingan, dan seluruh utilitas generator di{" "}
            <Link href="/generators" className="text-accent hover:underline">
              /generators
            </Link>{" "}
            (Boilerplate, API Docs, Deployment Config, JSON to Schema, ERD, Regex, Cron, JWT/.env)
            berjalan secara lokal di browser Anda. Daftar favorit dan perbandingan disimpan di{" "}
            <code>localStorage</code> browser Anda sampai Anda memilih untuk melakukan sinkronisasi
            akun.
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">2. Akun, Autentikasi &amp; API Key</h2>
          <p>
            Jika Anda masuk menggunakan magic-link email atau GitHub OAuth, kami menyimpan alamat
            email Anda, sesi login ter-hash (HttpOnly cookie), daftar tools tersimpan yang
            disinkronkan, serta informasi profil pengembang yang Anda isi secara sukarela.
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">3. AI Code Review &amp; DevDict AI</h2>
          <p>
            Cuplikan kode yang Anda kirimkan ke AI Code Review diproses untuk menghasilkan temuan
            keamanan dan kualitas kode. Pengguna API Key Pro dapat menyimpan ringkasan riwayat
            review di akun mereka; pengguna anonim hanya dibatasi kuota harian berbasis cookie.
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">4. Formulir Kontak, Order Proyek &amp; Pembayaran</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Pesan yang dikirim lewat{" "}
              <Link href="/contact" className="text-accent hover:underline">/contact</Link>{" "}
              hanya digunakan untuk menindaklanjuti pertanyaan atau dukungan Anda.
            </li>
            <li>
              Data order proyek dan lampiran referensi di{" "}
              <Link href="/order" className="text-accent hover:underline">/order</Link>{" "}
              bersifat privat dan hanya dapat diakses oleh pemilik order dan tim admin yang
              berwenang.
            </li>
            <li>
              Pembayaran diproses melalui gerbang pembayaran DOKU. AktifKoding tidak menyimpan
              nomor kartu kredit atau kredensial perbankan Anda.
            </li>
          </ul>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">5. Pencatatan Pencarian &amp; Analitik</h2>
          <p>
            Untuk meningkatkan kualitas katalog, pencarian di halaman <code>/search</code> mencatat
            kata kunci yang dicari beserta jumlah hasilnya secara anonim tanpa menyimpan alamat IP
            atau identitas pengguna.
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">6. Hak Penghapusan Data &amp; Kontak</h2>
          <p>
            Anda dapat meminta ekspor atau penghapusan data akun Anda kapan saja dengan menghubungi{" "}
            <a href={`mailto:${SITE_CONTACT.email}`} className="text-accent hover:underline">
              {SITE_CONTACT.email}
            </a>{" "}
            atau melalui{" "}
            <Link href="/contact" className="text-accent hover:underline">
              halaman Kontak
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
