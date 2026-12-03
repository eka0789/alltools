import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getAffiliateStats,
  getOrCreateAffiliate,
  updateAffiliatePayout,
} from "@/lib/affiliates";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  const stats = await getAffiliateStats(user.id);
  return Response.json({ ok: true, ...stats });
}

export async function POST() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  const affiliate = await getOrCreateAffiliate(user.id);
  return Response.json({ ok: true, affiliate });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  let body: { payoutInfo?: string } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }
  const affiliate = await updateAffiliatePayout(user.id, String(body.payoutInfo ?? ""));
  return Response.json({ ok: true, affiliate });
}
