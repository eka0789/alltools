import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { DB_ACTIVE } from "@/db/client";
import { isAdmin } from "@/lib/admin";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import {
  isLikelyBot,
  normalizeTrackedPath,
  recordSiteVisit,
} from "@/lib/site-analytics";

const VISITOR_COOKIE = "ak_vid";
const VALID_VID_RE = /^[a-zA-Z0-9_-]{8,128}$/;

function pickValidVisitorId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return VALID_VID_RE.test(trimmed) ? trimmed : null;
}

export async function POST(req: NextRequest) {
  if (!DB_ACTIVE) {
    return NextResponse.json({ ok: true, skipped: "no-db" });
  }

  const rl = rateLimit(`track-visit:${clientIp(req)}`, 120, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  if (isLikelyBot(req.headers.get("user-agent"))) {
    return NextResponse.json({ ok: true, skipped: "bot" });
  }

  if (await isAdmin()) {
    return NextResponse.json({ ok: true, skipped: "admin" });
  }

  let body: unknown = null;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const record =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const path = normalizeTrackedPath(record.path);
  if (!path) {
    return NextResponse.json({ ok: true, skipped: "ignored-path" });
  }

  const cookieVid = pickValidVisitorId(req.cookies.get(VISITOR_COOKIE)?.value);
  const bodyVid = pickValidVisitorId(record.visitorId);
  const visitorId = cookieVid ?? bodyVid ?? randomUUID();

  const saved = await recordSiteVisit({ path, visitorId });

  const res = NextResponse.json({
    ok: Boolean(saved),
  });

  if (!cookieVid) {
    res.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      secure: process.env.NODE_ENV === "production",
    });
  }

  return res;
}
