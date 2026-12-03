import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getToolBySlug } from "@/lib/data";
import { deleteToolReview, upsertToolReview } from "@/lib/tool-community";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  const { slug } = await params;
  if (!getToolBySlug(slug)) return Response.json({ error: "not-found" }, { status: 404 });

  let body: {
    authorName?: string;
    authorRole?: string;
    rating?: number;
    pros?: string;
    cons?: string;
    comment?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  const res = await upsertToolReview(slug, user.id, {
    authorName: String(body.authorName ?? user.email.split("@")[0] ?? "Developer"),
    authorRole: body.authorRole,
    rating: Number(body.rating ?? 5),
    pros: body.pros,
    cons: body.cons,
    comment: String(body.comment ?? ""),
  });

  if (!res.ok) return Response.json({ error: res.error }, { status: 400 });
  return Response.json({ ok: true, review: res.review }, { status: 201 });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });
  const { slug } = await params;
  const deleted = await deleteToolReview(slug, user.id);
  return Response.json({ ok: true, deleted });
}
