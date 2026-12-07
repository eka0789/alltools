import type { Metadata } from "next";
import Link from "next/link";
import { SITE_CONTACT } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Syarat dan Ketentuan penggunaan direktori tools, template proyek, AI Code Review, API publik, dan layanan order proyek AktifKoding.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav className="mb-6 text-xs text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span className="mx-1.5">/</span>
        <span className="text-foreground">Terms of Service</span>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
      <p className="mt-2 text-xs text-muted-foreground">
        Terakhir diperbarui: 7 Desember 2026
      </p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>
          Dengan mengakses atau menggunakan AktifKoding, Anda menyetujui syarat dan ketentuan
          berikut ini.
        </p>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">1. Direktori Developer Tools</h2>
          <p>
            Seluruh tools pihak ketiga yang tercantum di direktori AktifKoding merupakan milik
            pembuat dan pemegang hak cipta masing-masing. Deskripsi, tag, harga, dan catatan
            kelebihan/kekurangan bersifat informatif dan dapat berubah sewaktu-waktu sesuai
            kebijakan vendor terkait.
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">2. Lisensi Template &amp; Akses Pro</h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Template gratis maupun premium (melalui pembelian satuan, Pro Lifetime, atau Paket
              Tim) dapat digunakan untuk proyek pribadi maupun proyek komersial klien tanpa batas.
            </li>
            <li>
              Anda dilarang mendistribusikan ulang, menjual kembali, atau mempublikasikan source
              code template premium sebagai paket template pesaing.
            </li>
            <li>
              Paket Tim (10 seat) berlaku untuk anggota dalam satu organisasi atau tim proyek.
            </li>
          </ul>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">3. Kebijakan Pengembalian Dana (Refund)</h2>
          <p>
            Pembelian produk digital (template atau Pro Lifetime) dilindungi garansi 7 hari apabila
            berkas tidak dapat diunduh atau mengalami kerusakan teknis yang tidak sesuai deskripsi.
            Ajukan permintaan dengan menyertakan nomor invoice melalui{" "}
            <Link href="/contact" className="text-accent hover:underline">
              halaman Kontak
            </Link>
            .
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">4. Layanan Order Proyek Kustom</h2>
          <p>
            Setiap order proyek di{" "}
            <Link href="/order" className="text-accent hover:underline">/order</Link>{" "}
            memiliki cakupan, milestone, estimasi waktu, dan penawaran biaya yang disepakati
            bersama sebelum pengerjaan dimulai.
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">5. Penggunaan Wajar (Fair Use) API &amp; AI Review</h2>
          <p>
            Public JSON API (<code>/api/v1/*</code>), MCP server (<code>/api/mcp</code>), dan AI
            Code Review dibatasi laju permintaannya untuk menjaga kestabilan layanan bagi seluruh
            pengguna. Penyalahgunaan atau upaya scraping agresif dapat dibatasi otomatis.
          </p>
        </section>

        <section className="card space-y-2 p-5">
          <h2 className="text-base font-semibold text-foreground">6. Kontak</h2>
          <p>
            Pertanyaan hukum atau ketentuan layanan dapat dikirimkan ke{" "}
            <a href={`mailto:${SITE_CONTACT.email}`} className="text-accent hover:underline">
              {SITE_CONTACT.email}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
