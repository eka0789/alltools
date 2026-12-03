import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { resolveOrderAccess } from "@/lib/project-orders/access";
import { getOrderTestimonial, submitProjectTestimonial } from "@/lib/testimonials";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const access = await resolveOrderAccess(id);
  if (!access) return Response.json({ error: "not-found" }, { status: 404 });

  const testimonial = await getOrderTestimonial(id);
  return Response.json({ ok: true, testimonial });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  const { id } = await params;
  let body: {
    rating?: number;
    quote?: string;
    authorName?: string;
    authorRole?: string;
    companyName?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  const res = await submitProjectTestimonial({
    orderId: id,
    userId: user.id,
    rating: Number(body.rating ?? 5),
    quote: String(body.quote ?? ""),
    authorName: String(body.authorName ?? ""),
    authorRole: body.authorRole,
    companyName: body.companyName,
  });

  if (!res.ok) return Response.json({ error: res.error }, { status: res.status });
  return Response.json({ ok: true, testimonial: res.testimonial }, { status: 201 });
}
