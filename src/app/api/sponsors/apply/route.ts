import { NextRequest } from "next/server";
import { createSponsorApplication, type SponsorPlan } from "@/lib/sponsors";
import { notifyAdmin } from "@/lib/notifications";
import { clientIp, rateLimitPersistent } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!(await rateLimitPersistent(`sponsor-apply:${clientIp(req)}`, 8, 60_000)).ok) {
    return Response.json({ error: "rate-limited" }, { status: 429 });
  }

  let body: {
    toolSlug?: string;
    sponsorName?: string;
    sponsorEmail?: string;
    plan?: string;
    categorySlug?: string;
    notes?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  const plan: SponsorPlan =
    body.plan === "verified" || body.plan === "category" ? body.plan : "featured";

  const res = await createSponsorApplication({
    toolSlug: String(body.toolSlug ?? ""),
    sponsorName: String(body.sponsorName ?? ""),
    sponsorEmail: String(body.sponsorEmail ?? ""),
    plan,
    categorySlug: body.categorySlug,
    notes: body.notes,
  });

  if (!res.ok) return Response.json({ error: res.error }, { status: 400 });

  await notifyAdmin({
    type: "sponsor_application",
    severity: "info",
    title: `Pengajuan Sponsor baru: ${res.listing.toolSlug}`,
    body: `${res.listing.sponsorName} (${res.listing.plan}) — ${res.listing.sponsorEmail}`,
    link: "/admin/growth",
  });

  return Response.json({ ok: true, listing: res.listing }, { status: 201 });
}
