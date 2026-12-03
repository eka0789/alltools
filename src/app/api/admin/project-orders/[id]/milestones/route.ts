import { NextRequest } from "next/server";
import { getAdminIdentity, roleCan } from "@/lib/admin";
import { createMilestone, getMilestoneSummary } from "@/lib/project-orders/milestones";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "projects")) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await params;
  const summary = await getMilestoneSummary(id);
  return Response.json({ ok: true, ...summary });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "projects")) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const { id } = await params;
  let body: {
    title?: string;
    description?: string;
    stagingUrl?: string;
    deliverableNotes?: string;
    progressPercent?: number;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  const res = await createMilestone(id, identity, {
    title: String(body.title ?? ""),
    description: body.description,
    stagingUrl: body.stagingUrl,
    deliverableNotes: body.deliverableNotes,
    progressPercent: body.progressPercent,
  });
  if (!res.ok) return Response.json({ error: res.error }, { status: 400 });
  return Response.json({ ok: true, milestone: res.milestone }, { status: 201 });
}
