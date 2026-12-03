import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getToolBySlug } from "@/lib/data";
import { toggleToolUpvote } from "@/lib/tool-community";

export const runtime = "nodejs";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  const { slug } = await params;
  if (!getToolBySlug(slug)) return Response.json({ error: "not-found" }, { status: 404 });

  const result = await toggleToolUpvote(slug, user.id);
  return Response.json({ ok: true, ...result });
}
