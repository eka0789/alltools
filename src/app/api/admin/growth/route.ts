import { NextRequest } from "next/server";
import { getAdminIdentity, logAudit, roleCan } from "@/lib/admin";
import { listAffiliatesAdmin, markConversionPaid } from "@/lib/affiliates";
import { listSponsorsAdmin, updateSponsorStatus } from "@/lib/sponsors";
import { listAllTestimonialsAdmin, updateTestimonialModeration } from "@/lib/testimonials";

export const runtime = "nodejs";

export async function GET() {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "billing")) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const [testimonials, sponsors, aff] = await Promise.all([
    listAllTestimonialsAdmin(),
    listSponsorsAdmin(),
    listAffiliatesAdmin(),
  ]);

  return Response.json({
    ok: true,
    testimonials,
    sponsors,
    affiliates: aff.affiliates,
    conversions: aff.conversions,
  });
}

export async function PATCH(req: NextRequest) {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "billing")) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  let body: {
    kind?: "testimonial" | "sponsor" | "conversion";
    id?: string | number;
    approved?: boolean;
    featured?: boolean;
    status?: "active" | "rejected" | "expired" | "paid";
    durationDays?: number;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  if (body.kind === "testimonial" && typeof body.id === "string") {
    const updated = await updateTestimonialModeration(body.id, {
      approved: body.approved,
      featured: body.featured,
    });
    if (!updated) return Response.json({ error: "not-found" }, { status: 404 });
    await logAudit("growth.testimonial", `testimonial:${body.id}`, `approved=${updated.approved}`);
    return Response.json({ ok: true, item: updated });
  }

  if (body.kind === "sponsor" && typeof body.id === "number") {
    const nextStatus =
      body.status === "active" || body.status === "rejected" || body.status === "expired"
        ? body.status
        : "active";
    const updated = await updateSponsorStatus(body.id, nextStatus, body.durationDays ?? 30);
    if (!updated) return Response.json({ error: "not-found" }, { status: 404 });
    await logAudit("growth.sponsor", `sponsor:${body.id}`, `status=${nextStatus}`);
    return Response.json({ ok: true, item: updated });
  }

  if (body.kind === "conversion" && typeof body.id === "number") {
    const updated = await markConversionPaid(body.id);
    if (!updated) return Response.json({ error: "not-found" }, { status: 404 });
    await logAudit("growth.affiliate_payout", `conversion:${body.id}`, `paid=${updated.commissionIdr}`);
    return Response.json({ ok: true, item: updated });
  }

  return Response.json({ error: "invalid-action" }, { status: 400 });
}
