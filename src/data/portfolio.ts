export interface CaseStudy {
  slug: string;
  title: string;
  clientIndustry: string;
  categoryLabel: string;
  duration: string;
  summary: string;
  challenge: string;
  solution: string;
  results: string[];
  stack: string[];
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: "saas-billing-doku-nextjs",
    title: "Platform SaaS Multi-Tenant & Otomasi Pembayaran DOKU",
    clientIndustry: "Fintech & B2B SaaS",
    categoryLabel: "Proyek Baru",
    duration: "14 Hari Kerja",
    summary:
      "Membangun platform SaaS manajemen langganan dengan multi-role workspace, checkout QRIS/VA DOKU otomatis, dan invoice PDF real-time.",
    challenge:
      "Klien memproses pembayaran secara manual via transfer bank dan WhatsApp sehingga aktivasi akun memakan waktu hingga 12 jam.",
    solution:
      "Implementasi arsitektur Next.js App Router + Drizzle ORM dengan webhook idempoten DOKU Checkout v1 dan portal dashboard klien.",
    results: [
      "Aktivasi akun otomatis < 3 detik setelah bayar QRIS/VA",
      "Konversi checkout naik 38% di bulan pertama",
      "Zero double-entitlement berkat atomic DB guard",
    ],
    stack: ["Next.js", "TypeScript", "Drizzle ORM", "DOKU API", "Tailwind CSS"],
  },
  {
    slug: "fix-performance-pos-erp",
    title: "Optimasi Query & Perbaikan Bottleneck Production ERP Retail",
    clientIndustry: "Retail Multi-Cabang",
    categoryLabel: "Fix / Perbaikan Proyek",
    duration: "4 Hari Kerja",
    summary:
      "Menurunkan latensi halaman laporan stok dari 11 detik menjadi 180 ms dan membereskan race condition pada transaksi kasir.",
    challenge:
      "Database mengalami lock saat jam sibuk dan beberapa endpoint laporan timeout di atas 10 detik.",
    solution:
      "Audit query N+1, penambahan composite index, transaksi atomik untuk pengurangan stok, serta caching agregat harian.",
    results: [
      "Waktu muat laporan turun 98% (11s → 180ms)",
      "0 selisih stok akibat transaksi paralel",
      "Beban CPU server turun 65%",
    ],
    stack: ["Node.js", "PostgreSQL", "Prisma", "Redis", "Docker"],
  },
  {
    slug: "ai-customer-triage-dashboard",
    title: "Integrasi AI Document Triage & Live Support Dashboard",
    clientIndustry: "Logistik & Operasional",
    categoryLabel: "Penambahan Fitur",
    duration: "10 Hari Kerja",
    summary:
      "Menambahkan pipeline ekstraksi dokumen invoice otomatis dan ruang chat real-time SSE untuk tim operasional dan vendor.",
    challenge:
      "Tim CS harus menyalin data ratusan PDF surat jalan secara manual ke sistem internal setiap hari.",
    solution:
      "Pembangunan parser terstruktur berbasis LLM dengan validasi skema Zod dan notifikasi real-time ke dashboard operasional.",
    results: [
      "Hemat 22 jam kerja admin per minggu",
      "Akurasi ekstraksi field penting 97,4%",
      "Respon vendor di bawah 5 menit via live chat",
    ],
    stack: ["Next.js", "OpenAI API", "Server-Sent Events", "Zod", "SQLite/Turso"],
  },
];
