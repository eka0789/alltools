import { NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { respondToMilestone } from "@/lib/project-orders/milestones";

export const runtime = "nodejs";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; milestoneId: string }> },
) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "login-required" }, { status: 401 });

  const { id, milestoneId } = await params;
  let body: { action?: string; note?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  if (body.action !== "approve" && body.action !== "request_revision") {
    return Response.json({ error: "Aksi tidak valid." }, { status: 400 });
  }

  const res = await respondToMilestone({
    orderId: id,
    milestoneId,
    userId: user.id,
    userName: user.email.split("@")[0] || "Klien",
    action: body.action,
    note: body.note,
  });

  if (!res.ok) return Response.json({ error: res.error }, { status: res.status });
  return Response.json({
    ok: true,
    milestone: res.milestone,
    revisionsUsed: res.revisionsUsed,
    revisionLimit: res.revisionLimit,
  });
}
