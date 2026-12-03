export interface GuideSection {
  heading: string;
  paragraphs: string[];
  code?: { lang: string; snippet: string };
}

export interface TechnicalGuide {
  slug: string;
  title: string;
  category: "Architecture" | "Payments" | "DevOps" | "Engineering";
  readingMinutes: number;
  publishedAt: string;
  summary: string;
  relatedToolSlugs: string[];
  relatedTemplateSlugs: string[];
  sections: GuideSection[];
}

export const GUIDES: TechnicalGuide[] = [
  {
    slug: "integrasi-doku-checkout-nextjs",
    title: "Panduan Produksi Integrasi DOKU Checkout v1 di Next.js App Router",
    category: "Payments",
    readingMinutes: 6,
    publishedAt: "2026-11-12",
    summary:
      "Cara aman menghubungkan DOKU Checkout v1 dengan verifikasi HMAC-SHA256, fallback Orders Status API, dan guard idempotensi database.",
    relatedToolSlugs: ["zod", "drizzle-orm"],
    relatedTemplateSlugs: ["next-saas-starter"],
    sections: [
      {
        heading: "1. Verifikasi Signature Dua Lapis",
        paragraphs: [
          "Jangan pernah mempercayai webhook pembayaran hanya dari status JSON di body. Selalu verifikasi header HMAC-SHA256 dengan Client-Id, Request-Id, Request-Timestamp, dan Digest SHA-256 raw body.",
          "Jika suatu saat ada perbedaan format target URL di reverse proxy, sediakan fallback memanggil GET /orders/v1/status/{invoice} langsung ke API DOKU sebagai sumber kebenaran.",
        ],
        code: {
          lang: "ts",
          snippet: `const digest = createHash("sha256").update(rawBody).digest("base64");
const stringToSign = [
  \`Client-Id:\${clientId}\`,
  \`Request-Id:\${requestId}\`,
  \`Request-Timestamp:\${timestamp}\`,
  \`Request-Target:\${requestTarget}\`,
  \`Digest:\${digest}\`,
].join("\\n");`,
        },
      },
      {
        heading: "2. Idempotensi Atomik Saat Memberi Akses",
        paragraphs: [
          "Webhook DOKU maupun polling halaman checkout bisa berjalan bersamaan. Gunakan update kondisional `WHERE id = ? AND status = 'pending'` dengan `.returning()` agar entitlement hanya diberikan tepat satu kali.",
        ],
      },
    ],
  },
  {
    slug: "memilih-orm-typescript-drizzle-vs-prisma",
    title: "Memilih ORM TypeScript untuk SaaS 2026: Drizzle ORM vs Prisma",
    category: "Architecture",
    readingMinutes: 5,
    publishedAt: "2026-11-04",
    summary:
      "Perbandingan performa cold start, type safety, migrasi schema, dan kecocokan dengan SQLite/Turso serta PostgreSQL di proyek modern.",
    relatedToolSlugs: ["drizzle-orm", "prisma", "zod"],
    relatedTemplateSlugs: ["next-saas-starter", "express-clean-api"],
    sections: [
      {
        heading: "Kapan Memilih Drizzle ORM",
        paragraphs: [
          "Jika aplikasi Anda berjalan di edge runtime, serverless, atau memakai SQLite/Turso, Drizzle ORM unggul karena bundle sangat tipis dan tidak memerlukan binary query engine tambahan.",
          "Anda juga bisa menulis query SQL-like secara eksplisit sehingga mudah memprediksi query plan dan mencegah N+1.",
        ],
      },
      {
        heading: "Kapan Prisma Tetap Menarik",
        paragraphs: [
          "Untuk tim besar yang menyukai DSL schema deklaratif dan Prisma Studio sebagai GUI cepat bagi product engineer, Prisma tetap memberikan DX yang sangat nyaman.",
        ],
      },
    ],
  },
  {
    slug: "arsitektur-realtime-sse-tanpa-websocket",
    title: "Membangun Live Chat & Notifikasi Real-Time Menggunakan Server-Sent Events (SSE)",
    category: "Architecture",
    readingMinutes: 6,
    publishedAt: "2026-10-25",
    summary:
      "Mengapa SSE sering kali lebih sederhana, hemat biaya, dan lebih tahan firewall daripada WebSocket untuk fitur chat proyek dan notifikasi dashboard.",
    relatedToolSlugs: ["hono", "vitest"],
    relatedTemplateSlugs: ["next-saas-starter", "hono-edge-api"],
    sections: [
      {
        heading: "Kelebihan SSE di HTTP/2 & Cloudflare",
        paragraphs: [
          "Server-Sent Events berjalan di atas HTTP standar dengan auto-reconnect bawaan browser (`EventSource`), tanpa perlu mengelola server WebSocket terpisah.",
          "Untuk pesan keluar (kirim chat), client cukup memanggil endpoint `POST` biasa yang tervalidasi Zod dan menyimpan ke DB sebelum memancarkan event ke subscriber SSE.",
        ],
      },
    ],
  },
  {
    slug: "checklist-keamanan-performa-production",
    title: "Checklist Sebelum Deploy Aplikasi Web ke Production",
    category: "DevOps",
    readingMinutes: 5,
    publishedAt: "2026-10-18",
    summary:
      "Daftar pemeriksaan praktis mulai dari validasi env, rate limiting persisten, error monitoring Sentry, hingga otomatisasi CI/CD.",
    relatedToolSlugs: ["sentry", "docker", "github-actions", "vitest"],
    relatedTemplateSlugs: ["next-saas-starter", "express-clean-api"],
    sections: [
      {
        heading: "Keamanan & Observability",
        paragraphs: [
          "Pastikan setiap endpoint mutasi memiliki rate limiting, token/session disimpan sebagai hash SHA-256 di database, dan secret tidak pernah bocor ke bundle client (`NEXT_PUBLIC_`).",
          "Pasang error tracking seperti Sentry dan health-check endpoint `/api/health` untuk memantau ketersediaan database dan layanan eksternal.",
        ],
      },
    ],
  },
  {
    slug: "boilerplate-vs-template-vs-custom-dev",
    title: "Boilerplate, Template Siap Pakai, atau Custom Development: Mana yang Tepat?",
    category: "Engineering",
    readingMinutes: 4,
    publishedAt: "2026-10-10",
    summary:
      "Panduan strategis memilih pendekatan paling hemat waktu dan biaya sesuai fase produk Anda saat ini.",
    relatedToolSlugs: ["docker", "vitest", "drizzle-orm"],
    relatedTemplateSlugs: ["next-saas-starter", "next-admin-dashboard"],
    sections: [
      {
        heading: "Mulai Cepat vs Kebutuhan Spesifik",
        paragraphs: [
          "Gunakan Boilerplate Generator saat Anda ingin fondasi bersih tanpa fitur berlebih. Pilih Template Siap Pakai jika alur auth, billing, atau dashboard Anda sudah 80% cocok dengan template.",
          "Jika Anda membutuhkan integrasi sistem internal, perbaikan bottleneck production mendesak, atau arsitektur unik, layanan Order Proyek AktifKoding membantu eksekusi langsung bersama engineer.",
        ],
      },
    ],
  },
];

export function getGuideBySlug(slug: string): TechnicalGuide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
