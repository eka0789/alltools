import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, isNull, like, lt, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import {
  developerAssignments,
  projectActivityLogs,
  projectConversations,
  projectMessageAttachments,
  projectMessages,
  projectOrderAttachments,
  projectOrderLinks,
  projectOrderRequirements,
  projectOrders,
  projectOrderSequences,
  projectQuotationItems,
  projectQuotations,
  projectStagedUploads,
  projectStatusHistories,
  userProfiles,
  type DeveloperAssignment,
  type ProjectActivityLog,
  type ProjectOrder,
  type ProjectOrderLink,
  type ProjectOrderRequirement,
  type ProjectQuotation,
  type ProjectQuotationItem,
  type ProjectStatusHistory,
  type UserProfile,
} from "@/db/schema";
import { logAudit, type AdminIdentity } from "@/lib/admin";
import { notifyAdmin } from "@/lib/notifications";
import type { OrderViewer } from "./access";
import { getOrderStatusMeta, getServiceCategory } from "./constants";
import { notifyClient } from "./notifications";
import { emitOrderEvent } from "./realtime";
import { signAttachmentUrl } from "./storage";
import { formatRupiah, type CreateProjectOrderInput } from "./validation";

export interface HydratedAttachment {
  id: string;
  category: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  uploadedByRole: string;
  createdAt: number;
  downloadUrl: string;
}

export interface HydratedQuotation extends ProjectQuotation {
  items: ProjectQuotationItem[];
}

export interface HydratedProjectOrderDetail {
  order: Omit<ProjectOrder, "internalNotes"> & { internalNotes?: string };
  requirements: (Omit<ProjectOrderRequirement, "platforms"> & { platforms: string[] }) | null;
  attachments: HydratedAttachment[];
  links: ProjectOrderLink[];
  quotations: HydratedQuotation[];
  assignments: DeveloperAssignment[];
  statusHistories: ProjectStatusHistory[];
  activityLogs: ProjectActivityLog[];
  conversation: {
    id: string;
    lastMessageAt: number | null;
    lastMessagePreview: string;
    unreadCount: number;
  } | null;
}

export interface HydratedMessage {
  id: string;
  conversationId: string;
  orderId: string;
  senderRole: string;
  senderId: string;
  senderName: string;
  body: string;
  replyToMessageId: string | null;
  replyPreview: { id: string; senderName: string; body: string } | null;
  readAt: number | null;
  createdAt: number;
  attachments: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
  }[];
}

export async function generateOrderNumber(): Promise<string> {
  await ensureProjectOrderSchema();
  const year = new Date().getFullYear();
  const rows = await db
    .insert(projectOrderSequences)
    .values({ year, lastSeq: 1 })
    .onConflictDoUpdate({
      target: projectOrderSequences.year,
      set: { lastSeq: sql`${projectOrderSequences.lastSeq} + 1` },
    })
    .returning({ lastSeq: projectOrderSequences.lastSeq });
  const seq = Number(rows[0]?.lastSeq ?? 1);
  return `AK-${year}-${String(seq).padStart(4, "0")}`;
}

export async function getUserProfile(userId: number): Promise<UserProfile | null> {
  await ensureProjectOrderSchema();
  const rows = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function upsertUserProfile(
  userId: number,
  input: {
    fullName: string;
    whatsapp: string;
    companyName: string;
    preferredContact: string;
  },
): Promise<UserProfile> {
  await ensureProjectOrderSchema();
  const now = Date.now();
  await db
    .insert(userProfiles)
    .values({
      userId,
      fullName: input.fullName.slice(0, 120),
      whatsapp: input.whatsapp.slice(0, 40),
      companyName: input.companyName.slice(0, 120),
      preferredContact: input.preferredContact,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userProfiles.userId,
      set: {
        fullName: input.fullName.slice(0, 120),
        whatsapp: input.whatsapp.slice(0, 40),
        companyName: input.companyName.slice(0, 120),
        preferredContact: input.preferredContact,
        updatedAt: now,
      },
    });
  const saved = await getUserProfile(userId);
  return saved!;
}

export async function createProjectOrder(
  input: CreateProjectOrderInput,
  actor: { userId: number; email: string },
): Promise<{ id: string; orderNumber: string; conversationId: string }> {
  await ensureProjectOrderSchema();
  const now = Date.now();
  const orderId = randomUUID();
  const reqId = randomUUID();
  const conversationId = randomUUID();
  const orderNumber = await generateOrderNumber();

  const initialBudget = input.isBudgetFlexible ? null : input.initialBudgetIdr ?? 50_000;
  const welcomeMessage =
    `Halo ${input.contactName}! Pengajuan proyek "${input.projectName}" (${orderNumber}) sudah kami terima. ` +
    `Tim AktifKoding akan segera meninjau kebutuhan Anda. Anda dapat mengirim pesan, tangkapan layar, atau dokumen tambahan langsung di ruang diskusi ini.`;

  await db.transaction(async (tx) => {
    await tx.insert(projectOrders).values({
      id: orderId,
      orderNumber,
      userId: actor.userId,
      serviceCategory: input.serviceCategory,
      serviceSubcategory: input.serviceSubcategory ?? "",
      projectName: input.projectName,
      shortDescription: input.shortDescription,
      status: "pending",
      paymentStatus: "unpaid",
      initialBudgetIdr: initialBudget,
      isBudgetFlexible: Boolean(input.isBudgetFlexible),
      approvedBudgetIdr: null,
      deadlinePreset: input.deadlinePreset,
      deadlineDate: input.deadlineDate ?? null,
      confirmedDeadlineDate: null,
      priority: input.priority,
      contactName: input.contactName,
      contactEmail: actor.email,
      contactWhatsapp: input.contactWhatsapp ?? "",
      companyName: input.companyName ?? "",
      preferredContact: input.preferredContact,
      internalNotes: "",
      lastActivityAt: now,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(projectOrderRequirements).values({
      id: reqId,
      orderId,
      detailedRequirements: input.detailedRequirements ?? "",
      currentProblems: input.currentProblems ?? "",
      targetUsers: input.targetUsers ?? "",
      currentTechStack: input.currentTechStack ?? "",
      desiredTechStack: input.desiredTechStack ?? "",
      platforms: JSON.stringify(input.platforms ?? []),
      keyFeatures: input.keyFeatures ?? "",
      expectedOutput: input.expectedOutput ?? "",
      problemUrl: input.problemUrl ?? "",
      errorMessage: input.errorMessage ?? "",
      reproductionSteps: input.reproductionSteps ?? "",
      isProduction: input.isProduction ?? null,
      operationalImpact: input.operationalImpact ?? "",
      createdAt: now,
      updatedAt: now,
    });

    if (input.stagedUploads && input.stagedUploads.length > 0) {
      for (const ref of input.stagedUploads) {
        const claimed = await tx
          .update(projectStagedUploads)
          .set({ claimedOrderId: orderId })
          .where(
            and(
              eq(projectStagedUploads.id, ref.id),
              eq(projectStagedUploads.uploadToken, ref.uploadToken),
              isNull(projectStagedUploads.claimedOrderId),
            ),
          )
          .returning();
        const staged = claimed[0];
        if (staged && staged.expiresAt >= now) {
          await tx.insert(projectOrderAttachments).values({
            id: randomUUID(),
            orderId,
            uploadedByRole: "customer",
            uploadedById: String(actor.userId),
            category: staged.category,
            originalName: staged.originalName,
            mimeType: staged.mimeType,
            sizeBytes: staged.sizeBytes,
            storageDriver: staged.storageDriver,
            storageKey: staged.storageKey,
            createdAt: now,
          });
        }
      }
    }

    if (input.links && input.links.length > 0) {
      await tx.insert(projectOrderLinks).values(
        input.links.map((l) => ({
          id: randomUUID(),
          orderId,
          linkType: l.linkType,
          label: l.label ?? "",
          url: l.url,
          createdAt: now,
        })),
      );
    }

    await tx.insert(projectConversations).values({
      id: conversationId,
      orderId,
      lastMessageAt: now,
      lastMessagePreview: welcomeMessage.slice(0, 140),
      clientLastReadAt: null,
      staffLastReadAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(projectMessages).values({
      id: randomUUID(),
      conversationId,
      orderId,
      senderRole: "system",
      senderId: "system",
      senderName: "AktifKoding",
      body: welcomeMessage,
      replyToMessageId: null,
      readAt: null,
      createdAt: now,
    });

    await tx.insert(projectStatusHistories).values({
      id: randomUUID(),
      orderId,
      previousStatus: null,
      newStatus: "pending",
      actorRole: "customer",
      actorName: input.contactName,
      notes: "Order proyek diajukan oleh klien.",
      createdAt: now,
    });

    await tx.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId,
      eventType: "order_created",
      title: `Order ${orderNumber} dibuat`,
      detail: `${getServiceCategory(input.serviceCategory)?.label ?? input.serviceCategory} · Budget awal: ${
        input.isBudgetFlexible ? "Fleksibel" : formatRupiah(initialBudget ?? 50_000)
      }`,
      actorRole: "customer",
      actorName: input.contactName,
      visibility: "all",
      metadataJson: JSON.stringify({ orderNumber }),
      createdAt: now,
    });
  });

  // Update saved profile (best effort)
  await upsertUserProfile(actor.userId, {
    fullName: input.contactName,
    whatsapp: input.contactWhatsapp ?? "",
    companyName: input.companyName ?? "",
    preferredContact: input.preferredContact,
  }).catch(() => undefined);

  // Client confirmation notification (with idempotency key)
  await notifyClient({
    userId: actor.userId,
    orderId,
    type: "order_created",
    title: `Order ${orderNumber} berhasil dibuat`,
    body: `Pengajuan "${input.projectName}" telah kami terima dan sedang menunggu peninjauan tim.`,
    link: `/dashboard/orders/${orderId}`,
    idempotencyKey: `order_created:${orderId}`,
    sendEmailCopy: true,
    recipientEmail: actor.email,
  });

  // Admin alert notification
  await notifyAdmin({
    type: "project_order_created",
    severity: input.priority === "critical" ? "warning" : "info",
    title: `Order Proyek Baru ${orderNumber}: ${input.projectName}`,
    body: `${input.contactName} (${actor.email}) · ${
      getServiceCategory(input.serviceCategory)?.label ?? input.serviceCategory
    } · ${input.isBudgetFlexible ? "Budget Fleksibel" : formatRupiah(initialBudget ?? 50_000)}`,
    link: `/admin/project-orders/${orderId}`,
  });

  return { id: orderId, orderNumber, conversationId };
}

export async function getClientDashboardStats(userId: number) {
  await ensureProjectOrderSchema();
  const rows = await db
    .select({
      id: projectOrders.id,
      status: projectOrders.status,
    })
    .from(projectOrders)
    .where(and(eq(projectOrders.userId, userId), isNull(projectOrders.deletedAt)));

  let awaitingResponse = 0;
  let inProgress = 0;
  let completed = 0;
  let needInfo = 0;
  for (const r of rows) {
    if (r.status === "pending" || r.status === "under_review" || r.status === "quoted" || r.status === "awaiting_approval") {
      awaitingResponse += 1;
    }
    if (r.status === "approved" || r.status === "in_progress" || r.status === "review" || r.status === "revision") {
      inProgress += 1;
    }
    if (r.status === "completed") completed += 1;
    if (r.status === "need_information") needInfo += 1;
  }

  let unreadMessages = 0;
  if (rows.length > 0) {
    const unreadRows = await db
      .select({ n: sql<number>`count(*)` })
      .from(projectMessages)
      .where(
        and(
          inArray(
            projectMessages.orderId,
            rows.map((r) => r.id),
          ),
          inArray(projectMessages.senderRole, ["admin", "developer"]),
          isNull(projectMessages.readAt),
        ),
      );
    unreadMessages = Number(unreadRows[0]?.n ?? 0);
  }

  return {
    total: rows.length,
    awaitingResponse,
    inProgress,
    completed,
    needInfo,
    unreadMessages,
  };
}

export async function listClientOrders(
  userId: number,
  opts?: { status?: string; q?: string; page?: number; pageSize?: number },
) {
  await ensureProjectOrderSchema();
  const page = Math.max(1, opts?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, opts?.pageSize ?? 12));
  const offset = (page - 1) * pageSize;

  const conditions = [eq(projectOrders.userId, userId), isNull(projectOrders.deletedAt)];
  if (opts?.status && opts.status !== "all") {
    if (opts.status === "reviewed") {
      conditions.push(eq(projectOrders.status, "under_review"));
    } else {
      conditions.push(eq(projectOrders.status, opts.status));
    }
  }
  const q = opts?.q?.trim();
  if (q) {
    conditions.push(
      or(
        like(projectOrders.orderNumber, `%${q.toUpperCase()}%`),
        like(projectOrders.projectName, `%${q}%`),
      )!,
    );
  }
  const where = and(...conditions);

  const [items, countRows] = await Promise.all([
    db
      .select()
      .from(projectOrders)
      .where(where)
      .orderBy(desc(projectOrders.lastActivityAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ n: sql<number>`count(*)` }).from(projectOrders).where(where),
  ]);

  const orderIds = items.map((o) => o.id);
  const unreadMap = new Map<string, number>();
  if (orderIds.length > 0) {
    const unreadGrouped = await db
      .select({
        orderId: projectMessages.orderId,
        n: sql<number>`count(*)`,
      })
      .from(projectMessages)
      .where(
        and(
          inArray(projectMessages.orderId, orderIds),
          inArray(projectMessages.senderRole, ["admin", "developer"]),
          isNull(projectMessages.readAt),
        ),
      )
      .groupBy(projectMessages.orderId);
    for (const row of unreadGrouped) {
      unreadMap.set(row.orderId, Number(row.n));
    }
  }

  return {
    items: items.map((o) => ({
      ...o,
      internalNotes: undefined,
      unreadMessages: unreadMap.get(o.id) ?? 0,
    })),
    total: Number(countRows[0]?.n ?? 0),
    page,
    pageSize,
  };
}

const ADMIN_PENDING_PROJECT_ORDER_STATUSES = [
  "pending",
  "under_review",
  "need_information",
] as const;

async function getDeveloperAssignedOrderIds(developerName: string): Promise<string[]> {
  const assigned = await db
    .select({ orderId: developerAssignments.orderId })
    .from(developerAssignments)
    .where(
      and(
        eq(developerAssignments.active, true),
        sql`lower(${developerAssignments.developerName}) = lower(${developerName})`,
      ),
    );
  return assigned.map((a) => a.orderId);
}

/**
 * Counts actionable project orders (`pending`, `under_review`, `need_information`)
 * scoped to the admin's RBAC visibility (developers see only assigned orders).
 */
export async function countPendingAdminProjectOrders(identity: AdminIdentity): Promise<number> {
  await ensureProjectOrderSchema();
  const conditions = [
    isNull(projectOrders.deletedAt),
    inArray(projectOrders.status, [...ADMIN_PENDING_PROJECT_ORDER_STATUSES]),
  ];

  if (identity.role === "developer") {
    const ids = await getDeveloperAssignedOrderIds(identity.name);
    if (ids.length === 0) return 0;
    conditions.push(inArray(projectOrders.id, ids));
  }

  const rows = await db
    .select({ n: sql<number>`count(*)` })
    .from(projectOrders)
    .where(and(...conditions));
  return Number(rows[0]?.n ?? 0);
}

/**
 * Returns dashboard metrics and recent project orders scoped by the admin's role.
 */
export async function getAdminProjectOrderDashboardSummary(
  identity: AdminIdentity,
  recentLimit = 5,
): Promise<{
  total: number;
  pendingReview: number;
  recent: {
    id: string;
    orderNumber: string;
    projectName: string;
    contactName: string;
    status: string;
    priority: string;
    initialBudgetIdr: number | null;
    isBudgetFlexible: boolean;
    approvedBudgetIdr: number | null;
    createdAt: number;
  }[];
}> {
  await ensureProjectOrderSchema();
  const baseConditions = [isNull(projectOrders.deletedAt)];

  if (identity.role === "developer") {
    const ids = await getDeveloperAssignedOrderIds(identity.name);
    if (ids.length === 0) {
      return { total: 0, pendingReview: 0, recent: [] };
    }
    baseConditions.push(inArray(projectOrders.id, ids));
  }

  const baseWhere = and(...baseConditions);
  const pendingWhere = and(
    ...baseConditions,
    inArray(projectOrders.status, [...ADMIN_PENDING_PROJECT_ORDER_STATUSES]),
  );

  const [totalRows, pendingRows, recent] = await Promise.all([
    db.select({ n: sql<number>`count(*)` }).from(projectOrders).where(baseWhere),
    db.select({ n: sql<number>`count(*)` }).from(projectOrders).where(pendingWhere),
    db
      .select({
        id: projectOrders.id,
        orderNumber: projectOrders.orderNumber,
        projectName: projectOrders.projectName,
        contactName: projectOrders.contactName,
        status: projectOrders.status,
        priority: projectOrders.priority,
        initialBudgetIdr: projectOrders.initialBudgetIdr,
        isBudgetFlexible: projectOrders.isBudgetFlexible,
        approvedBudgetIdr: projectOrders.approvedBudgetIdr,
        createdAt: projectOrders.createdAt,
      })
      .from(projectOrders)
      .where(baseWhere)
      .orderBy(desc(projectOrders.createdAt))
      .limit(Math.max(1, Math.min(20, recentLimit))),
  ]);

  return {
    total: Number(totalRows[0]?.n ?? 0),
    pendingReview: Number(pendingRows[0]?.n ?? 0),
    recent,
  };
}

export async function listAdminProjectOrders(
  identity: AdminIdentity,
  opts?: {
    status?: string;
    category?: string;
    priority?: string;
    q?: string;
    assignee?: string;
    dateFrom?: number;
    dateTo?: number;
    sort?: string;
    page?: number;
    pageSize?: number;
  },
) {
  await ensureProjectOrderSchema();
  const page = Math.max(1, opts?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, opts?.pageSize ?? 20));
  const offset = (page - 1) * pageSize;

  const conditions = [isNull(projectOrders.deletedAt)];

  // Developers only see orders actively assigned to them
  if (identity.role === "developer") {
    const assigned = await db
      .select({ orderId: developerAssignments.orderId })
      .from(developerAssignments)
      .where(
        and(
          eq(developerAssignments.active, true),
          sql`lower(${developerAssignments.developerName}) = lower(${identity.name})`,
        ),
      );
    const ids = assigned.map((a) => a.orderId);
    if (ids.length === 0) {
      return { items: [], total: 0, page, pageSize };
    }
    conditions.push(inArray(projectOrders.id, ids));
  } else if (opts?.assignee && opts.assignee !== "all") {
    if (opts.assignee === "unassigned") {
      const assignedAll = await db
        .select({ orderId: developerAssignments.orderId })
        .from(developerAssignments)
        .where(eq(developerAssignments.active, true));
      const ids = assignedAll.map((a) => a.orderId);
      if (ids.length > 0) {
        conditions.push(sql`${projectOrders.id} NOT IN (${sql.join(ids.map((id) => sql`${id}`), sql`, `)})`);
      }
    } else {
      const assigned = await db
        .select({ orderId: developerAssignments.orderId })
        .from(developerAssignments)
        .where(
          and(
            eq(developerAssignments.active, true),
            sql`lower(${developerAssignments.developerName}) = lower(${opts.assignee})`,
          ),
        );
      const ids = assigned.map((a) => a.orderId);
      if (ids.length === 0) return { items: [], total: 0, page, pageSize };
      conditions.push(inArray(projectOrders.id, ids));
    }
  }

  if (opts?.status && opts.status !== "all") {
    conditions.push(eq(projectOrders.status, opts.status));
  }
  if (opts?.category && opts.category !== "all") {
    conditions.push(eq(projectOrders.serviceCategory, opts.category));
  }
  if (opts?.priority && opts.priority !== "all") {
    conditions.push(eq(projectOrders.priority, opts.priority));
  }
  if (opts?.dateFrom) {
    conditions.push(sql`${projectOrders.createdAt} >= ${opts.dateFrom}`);
  }
  if (opts?.dateTo) {
    conditions.push(sql`${projectOrders.createdAt} <= ${opts.dateTo}`);
  }
  const q = opts?.q?.trim();
  if (q) {
    conditions.push(
      or(
        like(projectOrders.orderNumber, `%${q.toUpperCase()}%`),
        like(projectOrders.contactName, `%${q}%`),
        like(projectOrders.contactEmail, `%${q.toLowerCase()}%`),
        like(projectOrders.projectName, `%${q}%`),
      )!,
    );
  }

  const where = and(...conditions);

  const orderBy = (() => {
    switch (opts?.sort) {
      case "deadline_asc":
        return asc(sql`COALESCE(${projectOrders.confirmedDeadlineDate}, ${projectOrders.deadlineDate}, 9999999999999)`);
      case "budget_desc":
        return desc(sql`COALESCE(${projectOrders.approvedBudgetIdr}, ${projectOrders.initialBudgetIdr}, 0)`);
      case "activity_desc":
        return desc(projectOrders.lastActivityAt);
      case "created_asc":
        return asc(projectOrders.createdAt);
      default:
        return desc(projectOrders.createdAt);
    }
  })();

  const [items, countRows] = await Promise.all([
    db
      .select()
      .from(projectOrders)
      .where(where)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset(offset),
    db.select({ n: sql<number>`count(*)` }).from(projectOrders).where(where),
  ]);

  const orderIds = items.map((o) => o.id);
  const assignMap = new Map<string, string[]>();
  const unreadMap = new Map<string, number>();

  if (orderIds.length > 0) {
    const [assignments, unreadGrouped] = await Promise.all([
      db
        .select()
        .from(developerAssignments)
        .where(and(inArray(developerAssignments.orderId, orderIds), eq(developerAssignments.active, true))),
      db
        .select({ orderId: projectMessages.orderId, n: sql<number>`count(*)` })
        .from(projectMessages)
        .where(
          and(
            inArray(projectMessages.orderId, orderIds),
            eq(projectMessages.senderRole, "customer"),
            isNull(projectMessages.readAt),
          ),
        )
        .groupBy(projectMessages.orderId),
    ]);
    for (const a of assignments) {
      const list = assignMap.get(a.orderId) ?? [];
      list.push(a.developerName);
      assignMap.set(a.orderId, list);
    }
    for (const row of unreadGrouped) {
      unreadMap.set(row.orderId, Number(row.n));
    }
  }

  return {
    items: items.map((o) => ({
      ...o,
      assignedDevelopers: assignMap.get(o.id) ?? [],
      unreadFromClient: unreadMap.get(o.id) ?? 0,
    })),
    total: Number(countRows[0]?.n ?? 0),
    page,
    pageSize,
  };
}

export async function getProjectOrderDetail(
  orderId: string,
  viewer: OrderViewer,
): Promise<HydratedProjectOrderDetail | null> {
  await ensureProjectOrderSchema();
  const [
    orderRows,
    reqRows,
    attRows,
    linkRows,
    quotRows,
    assignRows,
    historyRows,
    activityRows,
    convRows,
  ] = await Promise.all([
    db
      .select()
      .from(projectOrders)
      .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)))
      .limit(1),
    db
      .select()
      .from(projectOrderRequirements)
      .where(eq(projectOrderRequirements.orderId, orderId))
      .limit(1),
    db
      .select()
      .from(projectOrderAttachments)
      .where(eq(projectOrderAttachments.orderId, orderId))
      .orderBy(asc(projectOrderAttachments.createdAt)),
    db
      .select()
      .from(projectOrderLinks)
      .where(eq(projectOrderLinks.orderId, orderId))
      .orderBy(asc(projectOrderLinks.createdAt)),
    db
      .select()
      .from(projectQuotations)
      .where(eq(projectQuotations.orderId, orderId))
      .orderBy(desc(projectQuotations.version)),
    db
      .select()
      .from(developerAssignments)
      .where(and(eq(developerAssignments.orderId, orderId), eq(developerAssignments.active, true)))
      .orderBy(asc(developerAssignments.assignedAt)),
    db
      .select()
      .from(projectStatusHistories)
      .where(eq(projectStatusHistories.orderId, orderId))
      .orderBy(desc(projectStatusHistories.createdAt)),
    db
      .select()
      .from(projectActivityLogs)
      .where(
        viewer.role === "customer"
          ? and(
              eq(projectActivityLogs.orderId, orderId),
              eq(projectActivityLogs.visibility, "all"),
            )
          : eq(projectActivityLogs.orderId, orderId),
      )
      .orderBy(desc(projectActivityLogs.createdAt)),
    db
      .select()
      .from(projectConversations)
      .where(eq(projectConversations.orderId, orderId))
      .limit(1),
  ]);

  const rawOrder = orderRows[0];
  if (!rawOrder) return null;

  const quotationIds = quotRows.map((q) => q.id);
  const qItems =
    quotationIds.length > 0
      ? await db
          .select()
          .from(projectQuotationItems)
          .where(inArray(projectQuotationItems.quotationId, quotationIds))
          .orderBy(asc(projectQuotationItems.sortOrder))
      : [];
  const itemsByQ = new Map<string, ProjectQuotationItem[]>();
  for (const item of qItems) {
    const arr = itemsByQ.get(item.quotationId) ?? [];
    arr.push(item);
    itemsByQ.set(item.quotationId, arr);
  }

  const unreadSenderRoles =
    viewer.role === "customer" ? ["admin", "developer"] : ["customer"];
  const unreadRows = await db
    .select({ n: sql<number>`count(*)` })
    .from(projectMessages)
    .where(
      and(
        eq(projectMessages.orderId, orderId),
        inArray(projectMessages.senderRole, unreadSenderRoles),
        isNull(projectMessages.readAt),
      ),
    );

  const req = reqRows[0];
  let parsedPlatforms: string[] = [];
  if (req?.platforms) {
    try {
      const p = JSON.parse(req.platforms);
      if (Array.isArray(p)) parsedPlatforms = p.filter((x): x is string => typeof x === "string");
    } catch {
      parsedPlatforms = [];
    }
  }

  const { internalNotes, ...publicOrder } = rawOrder;
  const orderResult =
    viewer.role === "customer"
      ? publicOrder
      : { ...publicOrder, internalNotes };

  return {
    order: orderResult,
    requirements: req ? { ...req, platforms: parsedPlatforms } : null,
    attachments: attRows.map((a) => ({
      id: a.id,
      category: a.category,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      uploadedByRole: a.uploadedByRole,
      createdAt: a.createdAt,
      downloadUrl: signAttachmentUrl(a.id, "order"),
    })),
    links: linkRows,
    quotations: quotRows.map((q) => ({
      ...q,
      items: itemsByQ.get(q.id) ?? [],
    })),
    assignments: assignRows,
    statusHistories: historyRows,
    activityLogs: activityRows,
    conversation: convRows[0]
      ? {
          id: convRows[0].id,
          lastMessageAt: convRows[0].lastMessageAt,
          lastMessagePreview: convRows[0].lastMessagePreview,
          unreadCount: Number(unreadRows[0]?.n ?? 0),
        }
      : null,
  };
}

export async function updateOrderStatus(
  orderId: string,
  actor: { role: "admin" | "developer"; name: string },
  input: { status: string; notes?: string },
) {
  await ensureProjectOrderSchema();
  const existing = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)))
    .limit(1);
  const order = existing[0];
  if (!order) throw new Error("order-not-found");

  const now = Date.now();
  const prev = order.status;
  const meta = getOrderStatusMeta(input.status);

  await db.transaction(async (tx) => {
    await tx
      .update(projectOrders)
      .set({
        status: input.status,
        lastActivityAt: now,
        updatedAt: now,
      })
      .where(eq(projectOrders.id, orderId));

    await tx.insert(projectStatusHistories).values({
      id: randomUUID(),
      orderId,
      previousStatus: prev,
      newStatus: input.status,
      actorRole: actor.role,
      actorName: actor.name,
      notes: input.notes ?? "",
      createdAt: now,
    });

    await tx.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId,
      eventType: "status_changed",
      title: `Status berubah menjadi ${meta.label}`,
      detail: input.notes ? input.notes : `Sebelumnya: ${getOrderStatusMeta(prev).label}`,
      actorRole: actor.role,
      actorName: actor.name,
      visibility: "all",
      metadataJson: JSON.stringify({ previousStatus: prev, newStatus: input.status }),
      createdAt: now,
    });
  });

  await logAudit(
    "project_order.status",
    `project_order:${order.orderNumber}`,
    `${prev} -> ${input.status}`,
  );

  emitOrderEvent(orderId, {
    type: "order_updated",
    orderId,
    reason: "status_changed",
    at: now,
  });

  const notifType =
    input.status === "need_information"
      ? "info_requested"
      : input.status === "completed"
        ? "project_completed"
        : input.status === "revision"
          ? "revision_requested"
          : "status_changed";
  const notifTitle =
    input.status === "need_information"
      ? "Developer meminta tambahan informasi"
      : input.status === "completed"
        ? `Proyek ${order.orderNumber} telah selesai`
        : `Status proyek berubah menjadi ${meta.label}`;

  await notifyClient({
    userId: order.userId,
    orderId,
    type: notifType,
    title: notifTitle,
    body: input.notes || `${order.projectName} (${order.orderNumber}) · ${meta.description}`,
    link: `/dashboard/orders/${orderId}`,
    idempotencyKey: `status:${orderId}:${prev}->${input.status}:${now}`,
    sendEmailCopy: true,
    recipientEmail: order.contactEmail,
  });
}

export async function updateOrderDeadline(
  orderId: string,
  actor: { role: "admin" | "developer"; name: string },
  input: { deadlineDate: number | null; notes?: string },
) {
  await ensureProjectOrderSchema();
  const existing = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)))
    .limit(1);
  const order = existing[0];
  if (!order) throw new Error("order-not-found");

  const now = Date.now();
  const label = input.deadlineDate
    ? new Date(input.deadlineDate).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "Fleksibel";

  await db.transaction(async (tx) => {
    await tx
      .update(projectOrders)
      .set({
        confirmedDeadlineDate: input.deadlineDate,
        lastActivityAt: now,
        updatedAt: now,
      })
      .where(eq(projectOrders.id, orderId));

    await tx.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId,
      eventType: "deadline_updated",
      title: `Deadline diperbarui: ${label}`,
      detail: input.notes ?? "",
      actorRole: actor.role,
      actorName: actor.name,
      visibility: "all",
      metadataJson: JSON.stringify({ confirmedDeadlineDate: input.deadlineDate }),
      createdAt: now,
    });
  });

  emitOrderEvent(orderId, {
    type: "order_updated",
    orderId,
    reason: "deadline_updated",
    at: now,
  });

  await notifyClient({
    userId: order.userId,
    orderId,
    type: "deadline_updated",
    title: `Deadline proyek ${order.orderNumber} diperbarui`,
    body: `Target penyelesaian dikonfirmasi menjadi ${label}.${input.notes ? ` Catatan: ${input.notes}` : ""}`,
    link: `/dashboard/orders/${orderId}`,
    idempotencyKey: `deadline:${orderId}:${input.deadlineDate ?? "flex"}:${now}`,
  });
}

export async function updateInternalNotes(
  orderId: string,
  actor: { role: "admin" | "developer"; name: string },
  internalNotes: string,
) {
  await ensureProjectOrderSchema();
  const now = Date.now();
  await db
    .update(projectOrders)
    .set({ internalNotes, updatedAt: now })
    .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)));

  await db.insert(projectActivityLogs).values({
    id: randomUUID(),
    orderId,
    eventType: "internal_note_updated",
    title: "Catatan internal diperbarui",
    detail: internalNotes.slice(0, 200),
    actorRole: actor.role,
    actorName: actor.name,
    visibility: "internal",
    metadataJson: "{}",
    createdAt: now,
  });

  await logAudit("project_order.internal_notes", `project_order:${orderId}`, "Updated internal notes");
}

export async function assignDeveloper(
  orderId: string,
  actor: { name: string },
  input: { developerName: string; developerRole?: string; notes?: string },
) {
  await ensureProjectOrderSchema();
  const existing = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)))
    .limit(1);
  const order = existing[0];
  if (!order) throw new Error("order-not-found");

  const now = Date.now();
  const currentActive = await db
    .select()
    .from(developerAssignments)
    .where(and(eq(developerAssignments.orderId, orderId), eq(developerAssignments.active, true)));

  const already = currentActive.some(
    (a) => a.developerName.toLowerCase() === input.developerName.trim().toLowerCase(),
  );
  if (already) return;

  await db.transaction(async (tx) => {
    await tx.insert(developerAssignments).values({
      id: randomUUID(),
      orderId,
      developerName: input.developerName.trim(),
      developerRole: input.developerRole ?? "developer",
      assignedBy: actor.name,
      notes: input.notes ?? "",
      active: true,
      assignedAt: now,
      unassignedAt: null,
    });

    await tx
      .update(projectOrders)
      .set({
        status: order.status === "pending" ? "under_review" : order.status,
        lastActivityAt: now,
        updatedAt: now,
      })
      .where(eq(projectOrders.id, orderId));

    if (order.status === "pending") {
      await tx.insert(projectStatusHistories).values({
        id: randomUUID(),
        orderId,
        previousStatus: "pending",
        newStatus: "under_review",
        actorRole: "admin",
        actorName: actor.name,
        notes: `Developer ${input.developerName} ditugaskan untuk menangani proyek.`,
        createdAt: now,
      });
    }

    await tx.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId,
      eventType: "developer_assigned",
      title: `Developer ${input.developerName} ditugaskan`,
      detail: input.notes ?? "",
      actorRole: "admin",
      actorName: actor.name,
      visibility: "all",
      metadataJson: JSON.stringify({ developerName: input.developerName }),
      createdAt: now,
    });
  });

  await logAudit(
    "project_order.assign",
    `project_order:${order.orderNumber}`,
    `Assigned ${input.developerName}`,
  );

  emitOrderEvent(orderId, {
    type: "order_updated",
    orderId,
    reason: "developer_assigned",
    at: now,
  });

  await notifyClient({
    userId: order.userId,
    orderId,
    type: "order_accepted",
    title: `Developer menangani proyek ${order.orderNumber}`,
    body: `${input.developerName} dari tim AktifKoding telah ditugaskan untuk meninjau dan mengerjakan "${order.projectName}".`,
    link: `/dashboard/orders/${orderId}`,
    idempotencyKey: `assign:${orderId}:${input.developerName.toLowerCase()}`,
  });
}

export async function unassignDeveloper(
  orderId: string,
  actor: { name: string },
  developerName: string,
) {
  await ensureProjectOrderSchema();
  const now = Date.now();
  await db
    .update(developerAssignments)
    .set({ active: false, unassignedAt: now })
    .where(
      and(
        eq(developerAssignments.orderId, orderId),
        eq(developerAssignments.active, true),
        sql`lower(${developerAssignments.developerName}) = lower(${developerName.trim()})`,
      ),
    );

  await db.insert(projectActivityLogs).values({
    id: randomUUID(),
    orderId,
    eventType: "developer_unassigned",
    title: `Penugasan ${developerName} dilepas`,
    detail: "",
    actorRole: "admin",
    actorName: actor.name,
    visibility: "internal",
    metadataJson: JSON.stringify({ developerName }),
    createdAt: now,
  });

  emitOrderEvent(orderId, {
    type: "order_updated",
    orderId,
    reason: "developer_unassigned",
    at: now,
  });
}

export async function createQuotation(
  orderId: string,
  actor: { role: "admin" | "developer"; name: string },
  input: {
    items: { title: string; description?: string; amountIdr: number }[];
    estimatedDuration: string;
    scopeOfWork: string;
    deliverables: string;
    revisionCount: number;
    paymentTerms: string;
    additionalNotes?: string;
  },
) {
  await ensureProjectOrderSchema();
  const existing = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)))
    .limit(1);
  const order = existing[0];
  if (!order) throw new Error("order-not-found");

  const prior = await db
    .select({ version: projectQuotations.version })
    .from(projectQuotations)
    .where(eq(projectQuotations.orderId, orderId))
    .orderBy(desc(projectQuotations.version))
    .limit(1);

  const version = (prior[0]?.version ?? 0) + 1;
  const totalAmountIdr = input.items.reduce((sum, item) => sum + item.amountIdr, 0);
  const quotationId = randomUUID();
  const now = Date.now();

  await db.transaction(async (tx) => {
    // Supersede any open sent quotations
    await tx
      .update(projectQuotations)
      .set({ status: "superseded", updatedAt: now })
      .where(and(eq(projectQuotations.orderId, orderId), eq(projectQuotations.status, "sent")));

    await tx.insert(projectQuotations).values({
      id: quotationId,
      orderId,
      version,
      status: "sent",
      totalAmountIdr,
      estimatedDuration: input.estimatedDuration,
      scopeOfWork: input.scopeOfWork,
      deliverables: input.deliverables,
      revisionCount: input.revisionCount,
      paymentTerms: input.paymentTerms,
      additionalNotes: input.additionalNotes ?? "",
      createdBy: actor.name,
      clientResponseNote: "",
      respondedAt: null,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(projectQuotationItems).values(
      input.items.map((item, idx) => ({
        id: randomUUID(),
        quotationId,
        title: item.title,
        description: item.description ?? "",
        amountIdr: item.amountIdr,
        sortOrder: idx,
      })),
    );

    // IMPORTANT: Never overwrite initialBudgetIdr or isBudgetFlexible!
    await tx
      .update(projectOrders)
      .set({
        status: "quoted",
        lastActivityAt: now,
        updatedAt: now,
      })
      .where(eq(projectOrders.id, orderId));

    if (order.status !== "quoted") {
      await tx.insert(projectStatusHistories).values({
        id: randomUUID(),
        orderId,
        previousStatus: order.status,
        newStatus: "quoted",
        actorRole: actor.role,
        actorName: actor.name,
        notes: `Penawaran v${version} dikirim (${formatRupiah(totalAmountIdr)}).`,
        createdAt: now,
      });
    }

    await tx.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId,
      eventType: "quotation_sent",
      title: `Penawaran resmi v${version} dikirim`,
      detail: `Estimasi biaya: ${formatRupiah(totalAmountIdr)} · Durasi: ${input.estimatedDuration}`,
      actorRole: actor.role,
      actorName: actor.name,
      visibility: "all",
      metadataJson: JSON.stringify({ quotationId, version, totalAmountIdr }),
      createdAt: now,
    });
  });

  await logAudit(
    "project_order.quotation",
    `project_order:${order.orderNumber}`,
    `Sent quotation v${version} (${formatRupiah(totalAmountIdr)})`,
  );

  emitOrderEvent(orderId, {
    type: "order_updated",
    orderId,
    reason: "quotation_sent",
    at: now,
  });

  await notifyClient({
    userId: order.userId,
    orderId,
    type: "quotation_sent",
    title: "Estimasi biaya proyek sudah tersedia",
    body: `Penawaran v${version} untuk ${order.projectName} (${order.orderNumber}) sebesar ${formatRupiah(totalAmountIdr)} siap ditinjau.`,
    link: `/dashboard/orders/${orderId}#quotation`,
    idempotencyKey: `quotation:${quotationId}`,
    sendEmailCopy: true,
    recipientEmail: order.contactEmail,
  });

  return { id: quotationId, version, totalAmountIdr };
}

export async function respondToQuotation(
  orderId: string,
  quotationId: string,
  userId: number,
  input: { action: "approve" | "request_revision" | "reject"; note?: string },
) {
  await ensureProjectOrderSchema();
  const [orderRows, quotRows] = await Promise.all([
    db
      .select()
      .from(projectOrders)
      .where(
        and(
          eq(projectOrders.id, orderId),
          eq(projectOrders.userId, userId),
          isNull(projectOrders.deletedAt),
        ),
      )
      .limit(1),
    db
      .select()
      .from(projectQuotations)
      .where(and(eq(projectQuotations.id, quotationId), eq(projectQuotations.orderId, orderId)))
      .limit(1),
  ]);

  const order = orderRows[0];
  const quotation = quotRows[0];
  if (!order || !quotation) throw new Error("not-found");
  if (quotation.status !== "sent") throw new Error("quotation-not-actionable");

  const now = Date.now();
  const newQuotStatus =
    input.action === "approve"
      ? "approved"
      : input.action === "request_revision"
        ? "revision_requested"
        : "rejected";
  const newOrderStatus =
    input.action === "approve"
      ? "approved"
      : input.action === "request_revision"
        ? "under_review"
        : "cancelled";

  await db.transaction(async (tx) => {
    await tx
      .update(projectQuotations)
      .set({
        status: newQuotStatus,
        clientResponseNote: input.note ?? "",
        respondedAt: now,
        updatedAt: now,
      })
      .where(eq(projectQuotations.id, quotationId));

    await tx
      .update(projectOrders)
      .set({
        status: newOrderStatus,
        approvedBudgetIdr: input.action === "approve" ? quotation.totalAmountIdr : order.approvedBudgetIdr,
        lastActivityAt: now,
        updatedAt: now,
      })
      .where(eq(projectOrders.id, orderId));

    await tx.insert(projectStatusHistories).values({
      id: randomUUID(),
      orderId,
      previousStatus: order.status,
      newStatus: newOrderStatus,
      actorRole: "customer",
      actorName: order.contactName,
      notes:
        input.action === "approve"
          ? `Klien menyetujui penawaran v${quotation.version} (${formatRupiah(quotation.totalAmountIdr)}).`
          : input.action === "request_revision"
            ? `Klien meminta perubahan penawaran v${quotation.version}: ${input.note || "-"}`
            : `Klien menolak penawaran v${quotation.version}: ${input.note || "-"}`,
      createdAt: now,
    });

    await tx.insert(projectActivityLogs).values({
      id: randomUUID(),
      orderId,
      eventType: `quotation_${newQuotStatus}`,
      title:
        input.action === "approve"
          ? `Penawaran v${quotation.version} disetujui klien`
          : input.action === "request_revision"
            ? `Klien meminta penyesuaian penawaran v${quotation.version}`
            : `Penawaran v${quotation.version} ditolak klien`,
      detail: input.note ?? "",
      actorRole: "customer",
      actorName: order.contactName,
      visibility: "all",
      metadataJson: JSON.stringify({ quotationId, action: input.action }),
      createdAt: now,
    });
  });

  emitOrderEvent(orderId, {
    type: "order_updated",
    orderId,
    reason: `quotation_${newQuotStatus}`,
    at: now,
  });

  await notifyAdmin({
    type: `quotation_${newQuotStatus}`,
    severity: input.action === "approve" ? "success" : "warning",
    title:
      input.action === "approve"
        ? `Penawaran ${order.orderNumber} Disetujui Klien`
        : input.action === "request_revision"
          ? `Revisi Penawaran Diminta: ${order.orderNumber}`
          : `Penawaran ${order.orderNumber} Ditolak Klien`,
    body: `${order.contactName} merespons penawaran v${quotation.version}. ${input.note ?? ""}`.trim(),
    link: `/admin/project-orders/${orderId}`,
  });
}

export async function listOrderMessages(
  orderId: string,
  opts?: { before?: number; after?: number; limit?: number },
): Promise<{ messages: HydratedMessage[]; hasMore: boolean }> {
  await ensureProjectOrderSchema();
  const limit = Math.min(100, Math.max(1, opts?.limit ?? 40));

  const conditions = [eq(projectMessages.orderId, orderId)];
  if (opts?.before) {
    conditions.push(lt(projectMessages.createdAt, opts.before));
  }
  if (opts?.after) {
    conditions.push(sql`${projectMessages.createdAt} > ${opts.after}`);
  }

  const rows = await db
    .select()
    .from(projectMessages)
    .where(and(...conditions))
    .orderBy(opts?.after ? asc(projectMessages.createdAt) : desc(projectMessages.createdAt))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const ordered = opts?.after ? sliced : [...sliced].reverse();

  const messageIds = ordered.map((m) => m.id);
  const replyIds = ordered
    .map((m) => m.replyToMessageId)
    .filter((id): id is string => Boolean(id));

  const [attRows, replyRows] = await Promise.all([
    messageIds.length > 0
      ? db
          .select()
          .from(projectMessageAttachments)
          .where(inArray(projectMessageAttachments.messageId, messageIds))
      : Promise.resolve([]),
    replyIds.length > 0
      ? db
          .select({
            id: projectMessages.id,
            senderName: projectMessages.senderName,
            body: projectMessages.body,
          })
          .from(projectMessages)
          .where(inArray(projectMessages.id, replyIds))
      : Promise.resolve([]),
  ]);

  const attByMsg = new Map<string, HydratedMessage["attachments"]>();
  for (const a of attRows) {
    const arr = attByMsg.get(a.messageId) ?? [];
    arr.push({
      id: a.id,
      originalName: a.originalName,
      mimeType: a.mimeType,
      sizeBytes: a.sizeBytes,
      downloadUrl: signAttachmentUrl(a.id, "message"),
    });
    attByMsg.set(a.messageId, arr);
  }

  const replyMap = new Map(
    replyRows.map((r) => [
      r.id,
      { id: r.id, senderName: r.senderName, body: r.body.slice(0, 140) },
    ]),
  );

  return {
    messages: ordered.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      orderId: m.orderId,
      senderRole: m.senderRole,
      senderId: m.senderId,
      senderName: m.senderName,
      body: m.body,
      replyToMessageId: m.replyToMessageId,
      replyPreview: m.replyToMessageId ? replyMap.get(m.replyToMessageId) ?? null : null,
      readAt: m.readAt,
      createdAt: m.createdAt,
      attachments: attByMsg.get(m.id) ?? [],
    })),
    hasMore,
  };
}

export async function sendOrderMessage(
  orderId: string,
  viewer: OrderViewer,
  input: {
    body: string;
    replyToMessageId?: string | null;
    stagedUploads?: { id: string; uploadToken: string }[];
  },
): Promise<HydratedMessage> {
  await ensureProjectOrderSchema();
  const [orderRows, convRows] = await Promise.all([
    db
      .select()
      .from(projectOrders)
      .where(and(eq(projectOrders.id, orderId), isNull(projectOrders.deletedAt)))
      .limit(1),
    db
      .select()
      .from(projectConversations)
      .where(eq(projectConversations.orderId, orderId))
      .limit(1),
  ]);

  const order = orderRows[0];
  if (!order) throw new Error("order-not-found");

  let conversationId = convRows[0]?.id;
  const now = Date.now();
  if (!conversationId) {
    conversationId = randomUUID();
    await db.insert(projectConversations).values({
      id: conversationId,
      orderId,
      lastMessageAt: now,
      lastMessagePreview: "",
      clientLastReadAt: null,
      staffLastReadAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  const messageId = randomUUID();
  const senderRole = viewer.role;
  const senderId =
    viewer.role === "customer" ? String(viewer.userId) : `staff:${viewer.staffName}`;
  const senderName =
    viewer.role === "customer" ? viewer.name : viewer.staffName;

  // Validate reply target belongs to same order (prevent cross-order reference leak!)
  let validReplyId: string | null = null;
  let replyPreview: HydratedMessage["replyPreview"] = null;
  if (input.replyToMessageId) {
    const rRows = await db
      .select({
        id: projectMessages.id,
        senderName: projectMessages.senderName,
        body: projectMessages.body,
      })
      .from(projectMessages)
      .where(
        and(
          eq(projectMessages.id, input.replyToMessageId),
          eq(projectMessages.orderId, orderId),
        ),
      )
      .limit(1);
    if (rRows[0]) {
      validReplyId = rRows[0].id;
      replyPreview = {
        id: rRows[0].id,
        senderName: rRows[0].senderName,
        body: rRows[0].body.slice(0, 140),
      };
    }
  }

  const createdAttachments: HydratedMessage["attachments"] = [];

  await db.transaction(async (tx) => {
    await tx.insert(projectMessages).values({
      id: messageId,
      conversationId: conversationId!,
      orderId,
      senderRole,
      senderId,
      senderName,
      body: input.body,
      replyToMessageId: validReplyId,
      readAt: null,
      createdAt: now,
    });

    if (input.stagedUploads && input.stagedUploads.length > 0) {
      for (const ref of input.stagedUploads) {
        const claimed = await tx
          .update(projectStagedUploads)
          .set({ claimedOrderId: orderId })
          .where(
            and(
              eq(projectStagedUploads.id, ref.id),
              eq(projectStagedUploads.uploadToken, ref.uploadToken),
              isNull(projectStagedUploads.claimedOrderId),
            ),
          )
          .returning();
        const staged = claimed[0];
        if (staged && staged.expiresAt >= now) {
          const attId = randomUUID();
          await tx.insert(projectMessageAttachments).values({
            id: attId,
            messageId,
            orderId,
            originalName: staged.originalName,
            mimeType: staged.mimeType,
            sizeBytes: staged.sizeBytes,
            storageDriver: staged.storageDriver,
            storageKey: staged.storageKey,
            createdAt: now,
          });
          createdAttachments.push({
            id: attId,
            originalName: staged.originalName,
            mimeType: staged.mimeType,
            sizeBytes: staged.sizeBytes,
            downloadUrl: signAttachmentUrl(attId, "message"),
          });
        }
      }
    }

    const preview = (
      input.body ||
      (createdAttachments.length > 0 ? `[Lampiran: ${createdAttachments[0].originalName}]` : "")
    ).slice(0, 140);

    await tx
      .update(projectConversations)
      .set({
        lastMessageAt: now,
        lastMessagePreview: preview,
        updatedAt: now,
        ...(senderRole === "customer" ? { clientLastReadAt: now } : { staffLastReadAt: now }),
      })
      .where(eq(projectConversations.id, conversationId!));

    await tx
      .update(projectOrders)
      .set({ lastActivityAt: now, updatedAt: now })
      .where(eq(projectOrders.id, orderId));
  });

  const hydrated: HydratedMessage = {
    id: messageId,
    conversationId,
    orderId,
    senderRole,
    senderId,
    senderName,
    body: input.body,
    replyToMessageId: validReplyId,
    replyPreview,
    readAt: null,
    createdAt: now,
    attachments: createdAttachments,
  };

  emitOrderEvent(orderId, {
    type: "message",
    orderId,
    message: hydrated,
  });

  if (senderRole === "customer") {
    await notifyAdmin({
      type: "project_chat_message",
      severity: "info",
      title: `Pesan Baru pada ${order.orderNumber}`,
      body: `${senderName}: ${input.body || "[Lampiran file]"}`.slice(0, 200),
      link: `/admin/project-orders/${orderId}`,
    });
  } else {
    await notifyClient({
      userId: order.userId,
      orderId,
      type: "developer_message",
      title: "Developer membalas diskusi proyekmu.",
      body: `${senderName} (${order.orderNumber}): ${input.body || "[Mengirim lampiran]"}`.slice(0, 240),
      link: `/dashboard/orders/${orderId}/chat`,
      idempotencyKey: `msg:${messageId}`,
    });
  }

  return hydrated;
}

export async function markOrderMessagesRead(orderId: string, viewer: OrderViewer): Promise<number> {
  await ensureProjectOrderSchema();
  const now = Date.now();
  const targetRoles =
    viewer.role === "customer" ? ["admin", "developer", "system"] : ["customer"];

  const updated = await db
    .update(projectMessages)
    .set({ readAt: now })
    .where(
      and(
        eq(projectMessages.orderId, orderId),
        inArray(projectMessages.senderRole, targetRoles),
        isNull(projectMessages.readAt),
      ),
    )
    .returning({ id: projectMessages.id });

  await db
    .update(projectConversations)
    .set(
      viewer.role === "customer"
        ? { clientLastReadAt: now, updatedAt: now }
        : { staffLastReadAt: now, updatedAt: now },
    )
    .where(eq(projectConversations.orderId, orderId));

  if (updated.length > 0) {
    emitOrderEvent(orderId, {
      type: "read",
      orderId,
      readerRole: viewer.role === "customer" ? "customer" : "staff",
      readAt: now,
    });
  }

  return updated.length;
}
