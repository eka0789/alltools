import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import {
  projectActivityLogs,
  projectMilestones,
  projectOrders,
  projectQuotations,
  projectStatusHistories,
  type ProjectMilestone,
} from "@/db/schema";
import { logAudit, type AdminIdentity } from "@/lib/admin";
import { notifyAdmin } from "@/lib/notifications";
import { notifyClient } from "./notifications";
import { emitOrderEvent } from "./realtime";
import { sanitizePlainText, validateSafeHttpUrl } from "./validation";

export type MilestoneStatusId =
  | "pending"
  | "in_progress"
  | "delivered"
  | "approved"
  | "revision_requested";

export interface MilestoneSummary {
  milestones: ProjectMilestone[];
  revisionsUsed: number;
  revisionLimit: number;
}

export async function getMilestoneSummary(orderId: string): Promise<MilestoneSummary> {
  await ensureProjectOrderSchema();
  const [milestones, orderRows, quotationRows] = await Promise.all([
    db
      .select()
      .from(projectMilestones)
      .where(eq(projectMilestones.orderId, orderId))
      .orderBy(asc(projectMilestones.sortOrder), asc(projectMilestones.createdAt)),
    db
      .select({ revisionsUsed: projectOrders.revisionsUsed })
      .from(projectOrders)
      .where(eq(projectOrders.id, orderId))
      .limit(1),
    db
      .select({ revisionCount: projectQuotations.revisionCount })
      .from(projectQuotations)
      .where(and(eq(projectQuotations.orderId, orderId), eq(projectQuotations.status, "approved")))
      .orderBy(desc(projectQuotations.version))
      .limit(1),
  ]);
  return {
    milestones,
    revisionsUsed: orderRows[0]?.revisionsUsed ?? 0,
    revisionLimit: quotationRows[0]?.revisionCount ?? 2,
  };
}

export async function createMilestone(
  orderId: string,
  admin: AdminIdentity,
  input: {
    title: string;
    description?: string;
    stagingUrl?: string;
    deliverableNotes?: string;
    progressPercent?: number;
    dueDate?: number | null;
  },
): Promise<{ ok: true; milestone: ProjectMilestone } | { ok: false; error: string }> {
  await ensureProjectOrderSchema();
  const title = sanitizePlainText(input.title, 180);
  if (!title) return { ok: false, error: "Judul milestone wajib diisi." };

  const stagingUrl = (input.stagingUrl ?? "").trim();
  if (stagingUrl && !validateSafeHttpUrl(stagingUrl)) {
    return { ok: false, error: "URL preview staging tidak valid." };
  }

  const existing = await db
    .select({ id: projectMilestones.id })
    .from(projectMilestones)
    .where(eq(projectMilestones.orderId, orderId));

  const now = Date.now();
  const inserted = await db
    .insert(projectMilestones)
    .values({
      id: randomUUID(),
      orderId,
      title,
      description: sanitizePlainText(input.description ?? "", 1500),
      status: "pending",
      stagingUrl,
      deliverableNotes: sanitizePlainText(input.deliverableNotes ?? "", 1500),
      progressPercent: Math.min(100, Math.max(0, Math.round(input.progressPercent ?? 0))),
      sortOrder: existing.length + 1,
      dueDate: input.dueDate ?? null,
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  await db.insert(projectActivityLogs).values({
    id: randomUUID(),
    orderId,
    eventType: "milestone_created",
    title: `Milestone ditambahkan: ${title}`,
    detail: sanitizePlainText(input.description ?? "", 300),
    actorRole: admin.role,
    actorName: admin.name,
    visibility: "all",
    metadataJson: JSON.stringify({ milestoneId: inserted[0].id }),
    createdAt: now,
  });

  await logAudit("project_order.milestone.create", `project_order:${orderId}`, title);
  emitOrderEvent(orderId, { type: "order_updated", orderId, reason: "milestone_created", at: now });

  return { ok: true, milestone: inserted[0] };
}

export async function updateMilestone(
  orderId: string,
  milestoneId: string,
  admin: AdminIdentity,
  input: {
    title?: string;
    description?: string;
    status?: MilestoneStatusId;
    stagingUrl?: string;
    deliverableNotes?: string;
    progressPercent?: number;
  },
): Promise<{ ok: true; milestone: ProjectMilestone } | { ok: false; error: string }> {
  await ensureProjectOrderSchema();
  const rows = await db
    .select()
    .from(projectMilestones)
    .where(and(eq(projectMilestones.id, milestoneId), eq(projectMilestones.orderId, orderId)))
    .limit(1);
  const current = rows[0];
  if (!current) return { ok: false, error: "Milestone tidak ditemukan." };

  const stagingUrl =
    input.stagingUrl !== undefined ? input.stagingUrl.trim() : current.stagingUrl;
  if (stagingUrl && !validateSafeHttpUrl(stagingUrl)) {
    return { ok: false, error: "URL preview staging tidak valid." };
  }

  const nextStatus = input.status ?? (current.status as MilestoneStatusId);
  const now = Date.now();
  const progress =
    input.progressPercent !== undefined
      ? Math.min(100, Math.max(0, Math.round(input.progressPercent)))
      : nextStatus === "approved" || nextStatus === "delivered"
        ? 100
        : current.progressPercent;

  const updated = await db
    .update(projectMilestones)
    .set({
      title: input.title !== undefined ? sanitizePlainText(input.title, 180) || current.title : current.title,
      description:
        input.description !== undefined
          ? sanitizePlainText(input.description, 1500)
          : current.description,
      status: nextStatus,
      stagingUrl,
      deliverableNotes:
        input.deliverableNotes !== undefined
          ? sanitizePlainText(input.deliverableNotes, 1500)
          : current.deliverableNotes,
      progressPercent: progress,
      completedAt:
        nextStatus === "delivered" || nextStatus === "approved" ? current.completedAt ?? now : null,
      updatedAt: now,
    })
    .where(eq(projectMilestones.id, milestoneId))
    .returning();

  const orderRows = await db
    .select()
    .from(projectOrders)
    .where(eq(projectOrders.id, orderId))
    .limit(1);
  const order = orderRows[0];

  if (nextStatus === "delivered" && order) {
    await db.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId,
      eventType: "milestone_delivered",
      title: `Deliverable siap ditinjau: ${updated[0].title}`,
      detail: updated[0].stagingUrl ? `Preview: ${updated[0].stagingUrl}` : "",
      actorRole: admin.role,
      actorName: admin.name,
      visibility: "all",
      metadataJson: JSON.stringify({ milestoneId }),
      createdAt: now,
    });

    await notifyClient({
      userId: order.userId,
      orderId,
      type: "milestone_delivered",
      title: `Milestone "${updated[0].title}" siap ditinjau`,
      body: `Silakan cek preview deliverable di detail order #${order.orderNumber}.`,
      link: `/dashboard/orders/${orderId}#milestones`,
      idempotencyKey: `milestone-delivered:${milestoneId}:${now}`,
      sendEmailCopy: true,
      recipientEmail: order.contactEmail,
    });
  }

  emitOrderEvent(orderId, { type: "order_updated", orderId, reason: "milestone_updated", at: now });
  return { ok: true, milestone: updated[0] };
}

export async function deleteMilestone(
  orderId: string,
  milestoneId: string,
  admin: AdminIdentity,
): Promise<boolean> {
  await ensureProjectOrderSchema();
  const deleted = await db
    .delete(projectMilestones)
    .where(and(eq(projectMilestones.id, milestoneId), eq(projectMilestones.orderId, orderId)))
    .returning({ id: projectMilestones.id });
  if (deleted.length > 0) {
    await logAudit("project_order.milestone.delete", `project_order:${orderId}`, `${milestoneId} (${admin.name})`);
    emitOrderEvent(orderId, {
      type: "order_updated",
      orderId,
      reason: "milestone_deleted",
      at: Date.now(),
    });
    return true;
  }
  return false;
}

export async function respondToMilestone(input: {
  orderId: string;
  milestoneId: string;
  userId: number;
  userName: string;
  action: "approve" | "request_revision";
  note?: string;
}): Promise<
  | { ok: true; milestone: ProjectMilestone; revisionsUsed: number; revisionLimit: number }
  | { ok: false; error: string; status: number }
> {
  await ensureProjectOrderSchema();
  const orderRows = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, input.orderId), isNull(projectOrders.deletedAt)))
    .limit(1);
  const order = orderRows[0];
  if (!order || order.userId !== input.userId) {
    return { ok: false, error: "Order tidak ditemukan.", status: 404 };
  }

  const mRows = await db
    .select()
    .from(projectMilestones)
    .where(and(eq(projectMilestones.id, input.milestoneId), eq(projectMilestones.orderId, order.id)))
    .limit(1);
  const milestone = mRows[0];
  if (!milestone) {
    return { ok: false, error: "Milestone tidak ditemukan.", status: 404 };
  }

  const summary = await getMilestoneSummary(order.id);
  const now = Date.now();
  const cleanNote = sanitizePlainText(input.note ?? "", 1000);

  if (input.action === "request_revision") {
    if (summary.revisionsUsed >= summary.revisionLimit) {
      return {
        ok: false,
        error: `Kuota revisi (${summary.revisionLimit}×) telah habis. Diskusikan penambahan scope di Live Chat.`,
        status: 400,
      };
    }

    const updatedM = await db
      .update(projectMilestones)
      .set({
        status: "revision_requested",
        deliverableNotes: cleanNote
          ? `${milestone.deliverableNotes ? `${milestone.deliverableNotes}\n\n` : ""}[Revisi Klien]: ${cleanNote}`
          : milestone.deliverableNotes,
        updatedAt: now,
      })
      .where(eq(projectMilestones.id, milestone.id))
      .returning();

    const nextRev = summary.revisionsUsed + 1;
    await db
      .update(projectOrders)
      .set({
        revisionsUsed: nextRev,
        status: order.status === "review" || order.status === "in_progress" ? "revision" : order.status,
        lastActivityAt: now,
        updatedAt: now,
      })
      .where(eq(projectOrders.id, order.id));

    if (order.status !== "revision") {
      await db.insert(projectStatusHistories).values({
        id: randomUUID(),
        orderId: order.id,
        previousStatus: order.status,
        newStatus: "revision",
        actorRole: "customer",
        actorName: input.userName,
        notes: cleanNote || `Minta revisi milestone: ${milestone.title}`,
        createdAt: now,
      });
    }

    await db.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId: order.id,
      eventType: "milestone_revision_requested",
      title: `Revisi diminta pada "${milestone.title}" (${nextRev}/${summary.revisionLimit})`,
      detail: cleanNote,
      actorRole: "customer",
      actorName: input.userName,
      visibility: "all",
      metadataJson: JSON.stringify({ milestoneId: milestone.id, revisionsUsed: nextRev }),
      createdAt: now,
    });

    await notifyAdmin({
      type: "milestone_revision",
      severity: "warning",
      title: `Revisi milestone #${order.orderNumber}`,
      body: `${milestone.title} — ${cleanNote || "Klien meminta penyesuaian."}`,
      link: `/admin/project-orders/${order.id}`,
    });

    emitOrderEvent(order.id, {
      type: "order_updated",
      orderId: order.id,
      reason: "milestone_revision",
      at: now,
    });

    return {
      ok: true,
      milestone: updatedM[0],
      revisionsUsed: nextRev,
      revisionLimit: summary.revisionLimit,
    };
  }

  // Approve milestone
  const updatedM = await db
    .update(projectMilestones)
    .set({
      status: "approved",
      progressPercent: 100,
      completedAt: milestone.completedAt ?? now,
      updatedAt: now,
    })
    .where(eq(projectMilestones.id, milestone.id))
    .returning();

  await db.insert(projectActivityLogs).values({
    id: randomUUID(),
    orderId: order.id,
    eventType: "milestone_approved",
    title: `Milestone disetujui: ${milestone.title}`,
    detail: cleanNote,
    actorRole: "customer",
    actorName: input.userName,
    visibility: "all",
    metadataJson: JSON.stringify({ milestoneId: milestone.id }),
    createdAt: now,
  });

  await notifyAdmin({
    type: "milestone_approved",
    severity: "success",
    title: `Milestone disetujui #${order.orderNumber}`,
    body: milestone.title,
    link: `/admin/project-orders/${order.id}`,
  });

  emitOrderEvent(order.id, {
    type: "order_updated",
    orderId: order.id,
    reason: "milestone_approved",
    at: now,
  });

  return {
    ok: true,
    milestone: updatedM[0],
    revisionsUsed: summary.revisionsUsed,
    revisionLimit: summary.revisionLimit,
  };
}
