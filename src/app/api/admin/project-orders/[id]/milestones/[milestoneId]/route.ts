import { NextRequest } from "next/server";
import { getAdminIdentity, roleCan } from "@/lib/admin";
import {
  deleteMilestone,
  updateMilestone,
  type MilestoneStatusId,
} from "@/lib/project-orders/milestones";

export const runtime = "nodejs";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; milestoneId: string }> },
) {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "projects")) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const { id, milestoneId } = await params;
  let body: {
    title?: string;
    description?: string;
    status?: MilestoneStatusId;
    stagingUrl?: string;
    deliverableNotes?: string;
    progressPercent?: number;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  const res = await updateMilestone(id, milestoneId, identity, body);
  if (!res.ok) return Response.json({ error: res.error }, { status: 400 });
  return Response.json({ ok: true, milestone: res.milestone });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; milestoneId: string }> },
) {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "projects_manage")) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  const { id, milestoneId } = await params;
  const ok = await deleteMilestone(id, milestoneId, identity);
  if (!ok) return Response.json({ error: "not-found" }, { status: 404 });
  return Response.json({ ok: true });
}
