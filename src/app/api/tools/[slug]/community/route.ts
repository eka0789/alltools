import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getToolBySlug } from "@/lib/data";
import { isToolSponsored } from "@/lib/sponsors";
import { getToolCommunitySummary } from "@/lib/tool-community";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const tool = getToolBySlug(slug);
  if (!tool) return Response.json({ error: "not-found" }, { status: 404 });

  const user = await getSessionUser();
  const [summary, sponsored] = await Promise.all([
    getToolCommunitySummary(slug, user?.id ?? null),
    isToolSponsored(slug),
  ]);
  return Response.json({
    ok: true,
    signedIn: Boolean(user),
    sponsored,
    ...summary,
  });
}
