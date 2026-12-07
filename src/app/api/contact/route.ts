import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbClient, DB_ACTIVE } from "@/db/client";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";
import { notifyAdmin } from "@/lib/notifications";
import { emailConfigured, escapeHtml, sendEmail } from "@/lib/email";
import { SITE_CONTACT } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ContactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .email("Format email tidak valid.")
    .max(160, "Email terlalu panjang."),
  topic: z.enum(["general", "project", "billing", "bug", "partnership"]),
  message: z
    .string()
    .trim()
    .min(10, "Pesan minimal 10 karakter agar kami dapat membantu dengan tepat.")
    .max(3000, "Pesan maksimal 3000 karakter."),
  website: z.string().optional(), // honeypot
});

let contactTableEnsured = false;
async function ensureContactTable(): Promise<void> {
  if (contactTableEnsured || !DB_ACTIVE) return;
  await dbClient.execute(`
    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      topic TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at INTEGER NOT NULL
    )
  `);
  contactTableEnsured = true;
}

const TOPIC_LABELS: Record<z.infer<typeof ContactSchema>["topic"], string> = {
  general: "Pertanyaan Umum",
  project: "Konsultasi / Order Proyek",
  billing: "Pembayaran & Invoice",
  bug: "Laporan Bug / Koreksi Katalog",
  partnership: "Sponsor & Kerja Sama",
};

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const limiter = await rateLimitPersistent(`contact:${ip}`, 5, 60 * 60_000);
  if (!limiter.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: "Terlalu banyak permintaan kontak. Silakan coba lagi beberapa saat lagi.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limiter.retryAfter),
          "Cache-Control": "no-store",
        },
      },
    );
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Format payload tidak valid." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = ContactSchema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      {
        ok: false,
        error: firstIssue?.message ?? "Periksa kembali isian formulir Anda.",
        fieldErrors: parsed.error.flatten().fieldErrors,
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  // Honeypot trap: silently succeed so bots don't retry.
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json(
      { ok: true },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { name, email, topic, message } = parsed.data;
  let stored = false;

  if (DB_ACTIVE) {
    try {
      await ensureContactTable();
      await dbClient.execute({
        sql: "INSERT INTO contact_messages (name, email, topic, message, created_at) VALUES (?, ?, ?, ?, ?)",
        args: [name, email, topic, message, Date.now()],
      });
      stored = true;
    } catch (err) {
      console.error("[contact] failed to persist contact message:", err);
    }
  }

  await notifyAdmin({
    type: "contact",
    severity: "info",
    title: `Pesan kontak (${TOPIC_LABELS[topic]}): ${name}`,
    body: `${email} — ${message.slice(0, 220)}`,
    link: "/admin/notifications",
  });

  let emailed = false;
  if (emailConfigured()) {
    const recipient = process.env.CONTACT_TO_EMAIL?.trim() || SITE_CONTACT.email;
    const res = await sendEmail({
      to: recipient,
      subject: `[AktifKoding Contact] ${TOPIC_LABELS[topic]} — ${name}`,
      html: `<p><strong>Dari:</strong> ${escapeHtml(name)} (${escapeHtml(email)})</p>
             <p><strong>Topik:</strong> ${escapeHtml(TOPIC_LABELS[topic])}</p>
             <p><strong>Pesan:</strong></p>
             <pre style="white-space:pre-wrap;font-family:inherit;background:#f4f4f5;padding:12px;border-radius:8px;">${escapeHtml(message)}</pre>`,
    });
    emailed = res.ok;
  }

  if (!stored && !emailed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Layanan penyimpanan pesan sedang tidak tersedia. Silakan hubungi langsung ke ${SITE_CONTACT.email}.`,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ok: true },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
