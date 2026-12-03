import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

describe("Project Order & Collaboration End-to-End Integration", () => {
  let tmpDir = "";
  let dbFile = "";
  let uploadDir = "";

  // Dynamically loaded modules bound to temporary DB
  let db: typeof import("@/db/client").db;
  let dbClient: typeof import("@/db/client").dbClient;
  let usersTable: typeof import("@/db/schema").users;
  let stagedUploadsTable: typeof import("@/db/schema").projectStagedUploads;
  let ensureProjectOrderSchema: typeof import("@/db/ensure-project-order-schema").ensureProjectOrderSchema;
  let service: typeof import("@/lib/project-orders/service");
  let access: typeof import("@/lib/project-orders/access");
  let notifs: typeof import("@/lib/project-orders/notifications");
  let storage: typeof import("@/lib/project-orders/storage");

  let customerAId = 0;
  let customerBId = 0;
  let orderAId = "";
  let orderBId = "";

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aktifkoding-po-test-"));
    dbFile = path.join(tmpDir, "test.db");
    uploadDir = path.join(tmpDir, "private-uploads");

    const g = globalThis as unknown as { __alltoolsDb?: unknown };
    delete g.__alltoolsDb;
    process.env.ALLTOOLS_DB = dbFile;
    process.env.PROJECT_UPLOAD_DIR = uploadDir;
    vi.resetModules();

    const dbMod = await import("@/db/client");
    db = dbMod.db;
    dbClient = dbMod.dbClient;

    const schemaMod = await import("@/db/schema");
    usersTable = schemaMod.users;
    stagedUploadsTable = schemaMod.projectStagedUploads;

    const ensureMod = await import("@/db/ensure-project-order-schema");
    ensureProjectOrderSchema = ensureMod.ensureProjectOrderSchema;
    ensureMod.resetProjectOrderSchemaCache();

    service = await import("@/lib/project-orders/service");
    access = await import("@/lib/project-orders/access");
    notifs = await import("@/lib/project-orders/notifications");
    storage = await import("@/lib/project-orders/storage");

    await ensureProjectOrderSchema();

    const now = Date.now();
    const insertedA = await db
      .insert(usersTable)
      .values({ email: "client-a@example.com", createdAt: now })
      .returning({ id: usersTable.id });
    const insertedB = await db
      .insert(usersTable)
      .values({ email: "client-b@example.com", createdAt: now })
      .returning({ id: usersTable.id });
    customerAId = insertedA[0].id;
    customerBId = insertedB[0].id;
  }, 30_000);

  afterAll(async () => {
    try {
      await dbClient?.execute("PRAGMA wal_checkpoint(TRUNCATE)").catch(() => undefined);
      dbClient?.close();
    } catch {
      // ignore
    }
    const g = globalThis as unknown as { __alltoolsDb?: unknown };
    delete g.__alltoolsDb;
    process.env.ALLTOOLS_DB = ".";
    delete process.env.PROJECT_UPLOAD_DIR;
    if (tmpDir) {
      try {
        fs.rmSync(tmpDir, {
          recursive: true,
          force: true,
          maxRetries: 5,
          retryDelay: 100,
        });
      } catch {
        // Windows SQLite WAL handle may linger briefly until process exit
      }
    }
  });

  it("creates orders with unique AK-YYYY-XXXX numbers, staged attachments, links, and auto conversation", async () => {
    const fileBuf = Buffer.from("%PDF-1.7\n%spec", "ascii");
    const saved = await storage.savePrivateFile("staged", ".pdf", fileBuf);
    const now = Date.now();
    await db.insert(stagedUploadsTable).values({
      id: "staged-1",
      uploadToken: "tok_secret_123456",
      category: "requirement",
      originalName: "spec.pdf",
      mimeType: "application/pdf",
      sizeBytes: fileBuf.length,
      storageDriver: saved.storageDriver,
      storageKey: saved.storageKey,
      claimedOrderId: null,
      expiresAt: now + 60_000,
      createdAt: now,
    });

    const createdA = await service.createProjectOrder(
      {
        serviceCategory: "new_project",
        serviceSubcategory: "Web application",
        projectName: "Portal Klien SaaS",
        shortDescription: "Membangun portal pelanggan dengan dashboard analitik.",
        detailedRequirements: "Autentikasi dan laporan realtime.",
        currentProblems: "",
        targetUsers: "B2B",
        currentTechStack: "",
        desiredTechStack: "Next.js",
        platforms: ["Web"],
        keyFeatures: "Dashboard, Export",
        expectedOutput: "Deploy VPS",
        problemUrl: "",
        errorMessage: "",
        reproductionSteps: "",
        isProduction: null,
        operationalImpact: "",
        initialBudgetIdr: 50_000,
        isBudgetFlexible: false,
        deadlinePreset: "1_2_weeks",
        deadlineDate: null,
        priority: "normal",
        stagedUploads: [{ id: "staged-1", uploadToken: "tok_secret_123456" }],
        links: [
          {
            linkType: "github",
            label: "Repo Awal",
            url: "https://github.com/aktifkoding/demo",
          },
        ],
        contactName: "Client A",
        contactEmail: "client-a@example.com",
        contactWhatsapp: "08123456789",
        companyName: "PT Alpha",
        preferredContact: "chat",
        acceptedTerms: true,
        website: "",
      },
      { userId: customerAId, email: "client-a@example.com" },
    );

    const createdB = await service.createProjectOrder(
      {
        serviceCategory: "fix_project",
        serviceSubcategory: "Bug fixing",
        projectName: "Fix API Timeout",
        shortDescription: "Perbaikan error 504 pada endpoint checkout.",
        detailedRequirements: "",
        currentProblems: "Timeout saat trafik tinggi",
        targetUsers: "Pembeli",
        currentTechStack: "Node.js",
        desiredTechStack: "",
        platforms: ["API"],
        keyFeatures: "",
        expectedOutput: "",
        problemUrl: "https://shop.example.com",
        errorMessage: "504 Gateway Timeout",
        reproductionSteps: "Klik bayar pada jam sibuk",
        isProduction: true,
        operationalImpact: "Checkout terganggu",
        initialBudgetIdr: null,
        isBudgetFlexible: true,
        deadlinePreset: "today_tomorrow",
        deadlineDate: null,
        priority: "critical",
        stagedUploads: [],
        links: [],
        contactName: "Client B",
        contactEmail: "client-b@example.com",
        contactWhatsapp: "",
        companyName: "",
        preferredContact: "whatsapp",
        acceptedTerms: true,
        website: "",
      },
      { userId: customerBId, email: "client-b@example.com" },
    );

    orderAId = createdA.id;
    orderBId = createdB.id;

    expect(createdA.orderNumber).toMatch(/^AK-\d{4}-\d{4}$/);
    expect(createdB.orderNumber).toMatch(/^AK-\d{4}-\d{4}$/);
    expect(createdA.orderNumber).not.toBe(createdB.orderNumber);

    const accA = await access.resolveOrderAccess(orderAId, {
      user: { id: customerAId, email: "client-a@example.com" },
      admin: null,
    });
    expect(accA).not.toBeNull();
    const detailA = await service.getProjectOrderDetail(orderAId, accA!.viewer);
    expect(detailA).not.toBeNull();
    expect(detailA!.order.initialBudgetIdr).toBe(50_000);
    expect(detailA!.attachments).toHaveLength(1);
    expect(detailA!.links).toHaveLength(1);
    expect(detailA!.conversation).not.toBeNull();
    expect(detailA!.statusHistories).toHaveLength(1);

    // Verify private file bytes are readable from storage
    const msgs = await service.listOrderMessages(orderAId);
    expect(msgs.messages.length).toBe(1);
    expect(msgs.messages[0].senderRole).toBe("system");
  });

  it("enforces strict RBAC & IDOR isolation across customers and developers", async () => {
    // Customer B cannot access Customer A's order
    const crossCustomer = await access.resolveOrderAccess(orderAId, {
      user: { id: customerBId, email: "client-b@example.com" },
      admin: null,
    });
    expect(crossCustomer).toBeNull();

    // Unassigned developer cannot access Order A
    const unassignedDev = await access.resolveOrderAccess(orderAId, {
      user: null,
      admin: { name: "budi-dev", role: "developer" },
      preferStaff: true,
    });
    expect(unassignedDev).toBeNull();

    // Admin assigns budi-dev to Order A
    await service.assignDeveloper(
      orderAId,
      { name: "owner-admin" },
      { developerName: "budi-dev", developerRole: "developer", notes: "Handle SaaS" },
    );

    // Assigned developer can access Order A, but still not Order B
    const assignedDevA = await access.resolveOrderAccess(orderAId, {
      user: null,
      admin: { name: "budi-dev", role: "developer" },
      preferStaff: true,
    });
    expect(assignedDevA).not.toBeNull();
    expect(assignedDevA!.canUpdateStatus).toBe(true);
    expect(assignedDevA!.canManage).toBe(false);

    const assignedDevB = await access.resolveOrderAccess(orderBId, {
      user: null,
      admin: { name: "budi-dev", role: "developer" },
      preferStaff: true,
    });
    expect(assignedDevB).toBeNull();

    // Internal notes are saved by staff and strictly stripped from customer response
    await service.updateInternalNotes(
      orderAId,
      { role: "admin", name: "owner-admin" },
      "CONFIDENTIAL_STAFF_NOTE",
    );

    const custView = await service.getProjectOrderDetail(
      orderAId,
      (await access.resolveOrderAccess(orderAId, {
        user: { id: customerAId, email: "client-a@example.com" },
        admin: null,
      }))!.viewer,
    );
    expect(custView!.order.internalNotes).toBeUndefined();
    expect(custView!.activityLogs.some((l) => l.visibility === "internal")).toBe(false);
  });

  it("preserves initialBudgetIdr when sending quotation and handles approval lifecycle", async () => {
    const q = await service.createQuotation(
      orderAId,
      { role: "admin", name: "owner-admin" },
      {
        items: [
          { title: "Backend & Auth", amountIdr: 450_000 },
          { title: "Frontend Dashboard", amountIdr: 550_000 },
        ],
        estimatedDuration: "10 hari kerja",
        scopeOfWork: "Implementasi penuh modul autentikasi & dashboard.",
        deliverables: "Repo + Production Deploy",
        revisionCount: 2,
        paymentTerms: "DP 50% / Pelunasan 50%",
      },
    );
    expect(q.totalAmountIdr).toBe(1_000_000);

    await service.respondToQuotation(orderAId, q.id, customerAId, {
      action: "approve",
      note: "Setuju, silakan lanjutkan.",
    });

    const accA = await access.resolveOrderAccess(orderAId, {
      user: { id: customerAId, email: "client-a@example.com" },
      admin: null,
    });
    const detail = await service.getProjectOrderDetail(orderAId, accA!.viewer);
    // Initial budget MUST remain Rp50.000
    expect(detail!.order.initialBudgetIdr).toBe(50_000);
    expect(detail!.order.approvedBudgetIdr).toBe(1_000_000);
    expect(detail!.order.status).toBe("approved");
    expect(detail!.quotations[0].status).toBe("approved");
  });

  it("isolates chat messages per order, supports reply & read status, and deduplicates notifications", async () => {
    const accCustA = await access.resolveOrderAccess(orderAId, {
      user: { id: customerAId, email: "client-a@example.com" },
      admin: null,
    });
    const accDevA = await access.resolveOrderAccess(orderAId, {
      user: null,
      admin: { name: "budi-dev", role: "developer" },
      preferStaff: true,
    });

    const m1 = await service.sendOrderMessage(orderAId, accCustA!.viewer, {
      body: "Halo tim, apakah repo sudah diterima?",
    });
    const m2 = await service.sendOrderMessage(orderAId, accDevA!.viewer, {
      body: "Sudah kami terima dan sedang kami kerjakan.",
      replyToMessageId: m1.id,
    });
    expect(m2.replyPreview?.id).toBe(m1.id);

    // Order B must NOT contain Order A's messages
    const msgsB = await service.listOrderMessages(orderBId);
    expect(msgsB.messages.some((m) => m.id === m1.id || m.id === m2.id)).toBe(false);

    // Mark read by customer A
    const readCount = await service.markOrderMessagesRead(orderAId, accCustA!.viewer);
    expect(readCount).toBeGreaterThanOrEqual(1);

    // Idempotent notification deduplication check
    const first = await notifs.notifyClient({
      userId: customerAId,
      orderId: orderAId,
      type: "status_changed",
      title: "Event Idempoten",
      idempotencyKey: "unique-evt-1",
    });
    const duplicate = await notifs.notifyClient({
      userId: customerAId,
      orderId: orderAId,
      type: "status_changed",
      title: "Event Idempoten",
      idempotencyKey: "unique-evt-1",
    });
    expect(first).not.toBeNull();
    expect(duplicate).toBeNull();

    const unreadBefore = await notifs.getUnreadUserNotificationCount(customerAId);
    expect(unreadBefore).toBeGreaterThan(0);
    await notifs.markAllUserNotificationsRead(customerAId);
    const unreadAfter = await notifs.getUnreadUserNotificationCount(customerAId);
    expect(unreadAfter).toBe(0);
  });

  it("scopes admin project order counts, dashboard summary, and parsed platforms by role", async () => {
    const detailA = await service.getProjectOrderDetail(orderAId, {
      role: "admin",
      staffName: "owner-admin",
      adminRole: "owner",
    });
    const detailB = await service.getProjectOrderDetail(orderBId, {
      role: "admin",
      staffName: "owner-admin",
      adminRole: "owner",
    });
    expect(detailA!.requirements?.platforms).toEqual(["Web"]);
    expect(detailB!.requirements?.platforms).toEqual(["API"]);

    // Order A is currently 'approved', Order B is 'pending'
    const ownerPendingInitial = await service.countPendingAdminProjectOrders({
      name: "owner-admin",
      role: "owner",
    });
    expect(ownerPendingInitial).toBe(1);

    const unassignedDevPending = await service.countPendingAdminProjectOrders({
      name: "other-dev",
      role: "developer",
    });
    expect(unassignedDevPending).toBe(0);

    // Move Order A (assigned to budi-dev) to 'need_information' -> counts as pending review
    await service.updateOrderStatus(
      orderAId,
      { role: "developer", name: "budi-dev" },
      { status: "need_information", notes: "Need staging credentials" },
    );

    const budiPending = await service.countPendingAdminProjectOrders({
      name: "budi-dev",
      role: "developer",
    });
    expect(budiPending).toBe(1);

    const ownerPendingAfter = await service.countPendingAdminProjectOrders({
      name: "owner-admin",
      role: "owner",
    });
    expect(ownerPendingAfter).toBe(2);

    const ownerSummary = await service.getAdminProjectOrderDashboardSummary({
      name: "owner-admin",
      role: "owner",
    });
    expect(ownerSummary.total).toBe(2);
    expect(ownerSummary.pendingReview).toBe(2);
    expect(ownerSummary.recent.map((r) => r.id)).toContain(orderAId);
    expect(ownerSummary.recent.map((r) => r.id)).toContain(orderBId);

    const budiSummary = await service.getAdminProjectOrderDashboardSummary({
      name: "budi-dev",
      role: "developer",
    });
    expect(budiSummary.total).toBe(1);
    expect(budiSummary.pendingReview).toBe(1);
    expect(budiSummary.recent.map((r) => r.id)).toEqual([orderAId]);
  });
});
