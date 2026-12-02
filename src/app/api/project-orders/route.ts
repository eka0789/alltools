import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import {
  createMagicToken,
  ensureAuthSchema,
  getSessionUser,
  normalizeEmail,
} from "@/lib/auth";
import {
  actionButton,
  emailConfigured,
  emailShell,
  escapeHtml,
  sendEmail,
  siteUrl,
} from "@/lib/email";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";
import { createProjectOrder, listClientOrders } from "@/lib/project-orders/service";
import { createProjectOrderSchema } from "@/lib/project-orders/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }
  const sp = req.nextUrl.searchParams;
  const status = sp.get("status") ?? "all";
  const q = sp.get("q") ?? "";
  const page = Number(sp.get("page") ?? "1") || 1;
  const pageSize = Number(sp.get("pageSize") ?? "12") || 12;

  const result = await listClientOrders(user.id, { status, q, page, pageSize });
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  const rl = await rateLimitPersistent(`project-order:${ip}`, 8, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: `Terlalu banyak pengajuan dari IP ini. Coba lagi dalam ${rl.retryAfter} detik.` },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Format payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = createProjectOrderSchema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      {
        error: first?.message || "Data pengajuan proyek belum lengkap atau tidak valid.",
        issues: parsed.error.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 },
    );
  }

  const data = parsed.data;
  if (data.website && data.website.trim().length > 0) {
    // Honeypot triggered — silently reject spam
    return NextResponse.json({ error: "Permintaan ditolak." }, { status: 400 });
  }

  const sessionUser = await getSessionUser();

  if (sessionUser) {
    const created = await createProjectOrder(data, {
      userId: sessionUser.id,
      email: sessionUser.email,
    });
    return NextResponse.json(
      {
        ok: true,
        id: created.id,
        orderNumber: created.orderNumber,
        authenticated: true,
      },
      { status: 201 },
    );
  }

  // Guest checkout: bind order to normalized email account and send magic-link
  // verification without issuing an unauthenticated session cookie (prevents
  // account takeover via email enumeration).
  const normalized = normalizeEmail(data.contactEmail);
  if (!normalized) {
    return NextResponse.json({ error: "Alamat email tidak valid." }, { status: 400 });
  }

  await ensureAuthSchema();
  const now = Date.now();
  await db.insert(users).values({ email: normalized, createdAt: now }).onConflictDoNothing();
  const userRows = await db.select().from(users).where(eq(users.email, normalized)).limit(1);
  const guestUser = userRows[0];
  if (!guestUser) {
    return NextResponse.json({ error: "Gagal menyiapkan akun klien." }, { status: 500 });
  }

  const created = await createProjectOrder(data, {
    userId: guestUser.id,
    email: guestUser.email,
  });

  const nextPath = `/dashboard/orders/${created.id}?created=1`;
  const token = await createMagicToken(guestUser.email);
  const verifyUrl = `${siteUrl()}/api/auth/verify?token=${encodeURIComponent(token)}&next=${encodeURIComponent(nextPath)}`;

  let emailSent = false;
  if (emailConfigured()) {
    const res = await sendEmail({
      to: guestUser.email,
      subject: `Verifikasi Akses Order ${created.orderNumber} — AktifKoding`,
      html: emailShell(
        `Order ${escapeHtml(created.orderNumber)} Berhasil Dibuat`,
        `<p>Halo <strong>${escapeHtml(data.contactName)}</strong>, pengajuan proyek <strong>${escapeHtml(data.projectName)}</strong> telah kami terima.</p>
         <p>Klik tombol di bawah untuk memverifikasi email Anda dan membuka dashboard proyek serta live chat dengan tim developer:</p>
         <p style="margin:20px 0;">${actionButton(verifyUrl, "Buka Dashboard Proyek")}</p>`,
      ),
    });
    emailSent = res.ok;
  }

  return NextResponse.json(
    {
      ok: true,
      id: created.id,
      orderNumber: created.orderNumber,
      authenticated: false,
      email: guestUser.email,
      emailSent,
      devVerifyUrl: process.env.NODE_ENV !== "production" ? verifyUrl : undefined,
    },
    { status: 201 },
  );
}
