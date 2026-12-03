import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

describe("New Features End-to-End Integration", () => {
  let tmpDir = "";
  let dbFile = "";

  let db: typeof import("@/db/client").db;
  let dbClient: typeof import("@/db/client").dbClient;
  let schema: typeof import("@/db/schema");
  let ensureProjectOrderSchema: typeof import("@/db/ensure-project-order-schema").ensureProjectOrderSchema;
  let ensureGrowthSchema: typeof import("@/db/ensure-growth-schema").ensureGrowthSchema;
  let poService: typeof import("@/lib/project-orders/service");
  let paymentsLib: typeof import("@/lib/project-orders/payments");
  let milestonesLib: typeof import("@/lib/project-orders/milestones");
  let testimonialsLib: typeof import("@/lib/testimonials");
  let affiliatesLib: typeof import("@/lib/affiliates");
  let sponsorsLib: typeof import("@/lib/sponsors");
  let communityLib: typeof import("@/lib/tool-community");
  let reviewHistoryLib: typeof import("@/lib/ai-review-history");
  let apiKeysLib: typeof import("@/lib/api-keys");
  let devProfileLib: typeof import("@/lib/developer-profile");

  let userAId = 0;
  let userBId = 0;
  let orderId = "";
  const adminIdentity = { name: "owner-test", role: "owner" as const };

  beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "aktifkoding-newfeat-test-"));
    dbFile = path.join(tmpDir, "test.db");

    const g = globalThis as unknown as { __alltoolsDb?: unknown };
    delete g.__alltoolsDb;
    process.env.ALLTOOLS_DB = dbFile;
    vi.resetModules();

    const dbMod = await import("@/db/client");
    db = dbMod.db;
    dbClient = dbMod.dbClient;
    schema = await import("@/db/schema");

    const poSchemaMod = await import("@/db/ensure-project-order-schema");
    ensureProjectOrderSchema = poSchemaMod.ensureProjectOrderSchema;
    poSchemaMod.resetProjectOrderSchemaCache();

    const growthSchemaMod = await import("@/db/ensure-growth-schema");
    ensureGrowthSchema = growthSchemaMod.ensureGrowthSchema;
    growthSchemaMod.resetGrowthSchemaCache();

    poService = await import("@/lib/project-orders/service");
    paymentsLib = await import("@/lib/project-orders/payments");
    milestonesLib = await import("@/lib/project-orders/milestones");
    testimonialsLib = await import("@/lib/testimonials");
    affiliatesLib = await import("@/lib/affiliates");
    sponsorsLib = await import("@/lib/sponsors");
    communityLib = await import("@/lib/tool-community");
    reviewHistoryLib = await import("@/lib/ai-review-history");
    apiKeysLib = await import("@/lib/api-keys");
    devProfileLib = await import("@/lib/developer-profile");

    await ensureProjectOrderSchema();
    await ensureGrowthSchema();

    const now = Date.now();
    const a = await db
      .insert(schema.users)
      .values({ email: "alice-new@example.com", createdAt: now })
      .returning({ id: schema.users.id });
    const b = await db
      .insert(schema.users)
      .values({ email: "bob-new@example.com", createdAt: now })
      .returning({ id: schema.users.id });
    userAId = a[0].id;
    userBId = b[0].id;

    const created = await poService.createProjectOrder(
      {
        serviceCategory: "new_project",
        serviceSubcategory: "Web application",
        projectName: "Portal Analytics SaaS",
        shortDescription: "Build dashboard analytics with DOKU payment",
        detailedRequirements: "",
        currentProblems: "",
        targetUsers: "",
        currentTechStack: "",
        desiredTechStack: "",
        platforms: ["Web"],
        keyFeatures: "",
        expectedOutput: "",
        problemUrl: "",
        errorMessage: "",
        reproductionSteps: "",
        isProduction: null,
        operationalImpact: "",
        initialBudgetIdr: 1_000_000,
        isBudgetFlexible: false,
        deadlinePreset: "1_2_weeks",
        deadlineDate: null,
        priority: "normal",
        contactName: "Alice",
        contactEmail: "alice-new@example.com",
        contactWhatsapp: "081234567890",
        companyName: "PT Alice Tech",
        preferredContact: "chat",
        links: [],
        stagedUploads: [],
        acceptedTerms: true,
        website: "",
      },
      { userId: userAId, email: "alice-new@example.com" },
    );
    orderId = created.id;

    // Create & approve quotation so payment + milestone revision limits are active
    const q = await poService.createQuotation(
      orderId,
      { role: "admin", name: "owner-test" },
      {
        estimatedDuration: "10 hari",
        scopeOfWork: "Dashboard + Payment",
        deliverables: "Source code + Deploy",
        revisionCount: 1,
        paymentTerms: "DP 50% + Pelunasan 50%",
        additionalNotes: "",
        items: [{ title: "Fullstack Build", description: "Next.js + SQLite", amountIdr: 2_000_000 }],
      },
    );
    await poService.respondToQuotation(orderId, q.id, userAId, {
      action: "approve",
      note: "Setuju lanjut",
    });
  }, 30_000);

  afterAll(async () => {
    try {
      await dbClient?.execute("PRAGMA wal_checkpoint(TRUNCATE)").catch(() => undefined);
      dbClient?.close();
    } catch {
      // ignore
    }
    delete process.env.ALLTOOLS_DB;
    const g = globalThis as unknown as { __alltoolsDb?: unknown };
    delete g.__alltoolsDb;
    if (tmpDir && fs.existsSync(tmpDir)) {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      } catch {
        // Windows SQLite WAL handle may linger briefly until process exit
      }
    }
  });

  it("handles DOKU DP & final project payments idempotently", async () => {
    const dpRes = await paymentsLib.createProjectOrderPayment({
      orderId,
      userId: userAId,
      stage: "dp",
    });
    expect(dpRes.ok).toBe(true);
    if (!dpRes.ok) return;
    expect(dpRes.payment.amountIdr).toBe(1_000_000);

    const fin1 = await paymentsLib.finalizeProjectPaymentIfPaid(dpRes.payment, '{"sim":1}');
    expect(fin1).toEqual({ alreadyPaid: false, paid: true });

    // Idempotency check
    const fin2 = await paymentsLib.finalizeProjectPaymentIfPaid(dpRes.payment, '{"sim":2}');
    expect(fin2.alreadyPaid).toBe(true);

    const sumMid = await paymentsLib.getProjectOrderPaymentSummary(orderId, 2_000_000);
    expect(sumMid.totalPaidIdr).toBe(1_000_000);
    expect(sumMid.remainingIdr).toBe(1_000_000);

    const finalRes = await paymentsLib.createProjectOrderPayment({
      orderId,
      userId: userAId,
      stage: "final",
    });
    expect(finalRes.ok).toBe(true);
    if (!finalRes.ok) return;
    await paymentsLib.finalizeProjectPaymentIfPaid(finalRes.payment, '{"sim":3}');

    const sumDone = await paymentsLib.getProjectOrderPaymentSummary(orderId, 2_000_000);
    expect(sumDone.totalPaidIdr).toBe(2_000_000);
    expect(sumDone.remainingIdr).toBe(0);
  });

  it("manages milestones and enforces revision quota limits", async () => {
    const mRes = await milestonesLib.createMilestone(orderId, adminIdentity, {
      title: "Phase 1: UI & DB",
      description: "Initial prototype",
      stagingUrl: "https://staging.example.com",
    });
    expect(mRes.ok).toBe(true);
    if (!mRes.ok) return;

    await milestonesLib.updateMilestone(orderId, mRes.milestone.id, adminIdentity, {
      status: "delivered",
    });

    // First revision succeeds (limit = 1)
    const rev1 = await milestonesLib.respondToMilestone({
      orderId,
      milestoneId: mRes.milestone.id,
      userId: userAId,
      userName: "Alice",
      action: "request_revision",
      note: "Ganti warna header",
    });
    expect(rev1.ok).toBe(true);
    if (rev1.ok) expect(rev1.revisionsUsed).toBe(1);

    // Second revision blocked because quota (1) is exhausted
    const rev2 = await milestonesLib.respondToMilestone({
      orderId,
      milestoneId: mRes.milestone.id,
      userId: userAId,
      userName: "Alice",
      action: "request_revision",
      note: "Tambah fitur lagi",
    });
    expect(rev2.ok).toBe(false);

    const approve = await milestonesLib.respondToMilestone({
      orderId,
      milestoneId: mRes.milestone.id,
      userId: userAId,
      userName: "Alice",
      action: "approve",
    });
    expect(approve.ok).toBe(true);
    if (approve.ok) expect(approve.milestone.status).toBe("approved");
  });

  it("blocks testimonials until completed, then allows submission & moderation", async () => {
    const early = await testimonialsLib.submitProjectTestimonial({
      orderId,
      userId: userAId,
      rating: 5,
      quote: "Belum selesai tapi coba kirim",
      authorName: "Alice",
    });
    expect(early.ok).toBe(false);

    await poService.updateOrderStatus(
      orderId,
      { role: "admin", name: "owner-test" },
      { status: "completed", notes: "Done" },
    );

    const okRes = await testimonialsLib.submitProjectTestimonial({
      orderId,
      userId: userAId,
      rating: 5,
      quote: "Pengerjaan sangat cepat dan rapi sekali!",
      authorName: "Alice",
      authorRole: "CTO",
      companyName: "PT Alice Tech",
    });
    expect(okRes.ok).toBe(true);
    if (!okRes.ok) return;

    expect((await testimonialsLib.listApprovedTestimonials()).length).toBe(0);
    await testimonialsLib.updateTestimonialModeration(okRes.testimonial.id, {
      approved: true,
      featured: true,
    });
    expect((await testimonialsLib.listApprovedTestimonials()).length).toBe(1);
  });

  it("tracks affiliate referrals (skipping self-referral) and sponsors", async () => {
    const affA = await affiliatesLib.getOrCreateAffiliate(userAId);
    await affiliatesLib.recordAffiliateClick(affA.code);
    await affiliatesLib.attributeOrderReferral("AK-TEST-SELF", affA.code);
    await affiliatesLib.attributeOrderReferral("AK-TEST-REF", affA.code);

    // Self-referral ignored
    await affiliatesLib.recordReferralConversionOnPaid({
      id: 1,
      invoiceNo: "AK-TEST-SELF",
      userId: userAId,
      productId: "pro_lifetime",
      amount: 199_000,
      couponCode: null,
      discountAmount: 0,
      status: "paid",
      provider: "manual",
      paymentUrl: null,
      paidAt: Date.now(),
      providerPayload: null,
      refundedAmount: 0,
      refundReason: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    // Other user conversion credited (20% of 200,000 = 40,000)
    await affiliatesLib.recordReferralConversionOnPaid({
      id: 2,
      invoiceNo: "AK-TEST-REF",
      userId: userBId,
      productId: "pro_lifetime",
      amount: 200_000,
      couponCode: null,
      discountAmount: 0,
      status: "paid",
      provider: "manual",
      paymentUrl: null,
      paidAt: Date.now(),
      providerPayload: null,
      refundedAmount: 0,
      refundReason: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const stats = await affiliatesLib.getAffiliateStats(userAId);
    expect(stats.affiliate.totalClicks).toBe(1);
    expect(stats.conversions.length).toBe(1);
    expect(stats.totalEarnedIdr).toBe(40_000);

    const sp = await sponsorsLib.createSponsorApplication({
      toolSlug: "drizzle-orm",
      sponsorName: "Drizzle Labs",
      sponsorEmail: "team@drizzle.example.com",
      plan: "featured",
    });
    expect(sp.ok).toBe(true);
    if (!sp.ok) return;
    expect(await sponsorsLib.isToolSponsored("drizzle-orm")).toBe(false);
    await sponsorsLib.updateSponsorStatus(sp.listing.id, "active", 30);
    expect(await sponsorsLib.isToolSponsored("drizzle-orm")).toBe(true);
  });

  it("supports tool upvotes/reviews, AI review history, API keys, and public dev profiles", async () => {
    const up1 = await communityLib.toggleToolUpvote("drizzle-orm", userAId);
    expect(up1).toEqual({ upvoted: true, upvotes: 1 });
    const rev = await communityLib.upsertToolReview("drizzle-orm", userAId, {
      authorName: "Alice",
      authorRole: "Backend",
      rating: 5,
      pros: "Type-safe",
      comment: "Sangat ringan dan cepat untuk Turso.",
    });
    expect(rev.ok).toBe(true);
    const comm = await communityLib.getToolCommunitySummary("drizzle-orm", userAId);
    expect(comm.upvotes).toBe(1);
    expect(comm.avgRating).toBe(5);
    expect(await communityLib.deleteToolReview("drizzle-orm", userAId)).toBe(true);

    const savedAi = await reviewHistoryLib.saveAiReviewHistory({
      userId: userAId,
      language: "typescript",
      mode: "code",
      codeSnippet: "const x = 1;",
      result: { engine: "heuristic", score: 92, summary: "Good", findings: [] },
      isPro: true,
    });
    expect((await reviewHistoryLib.listAiReviewHistory(userAId)).length).toBe(1);
    expect(await reviewHistoryLib.deleteAiReviewHistory(userAId, savedAi.id)).toBe(true);

    const { keyRow, rawKey } = await apiKeysLib.createApiKey(userAId, "Laptop");
    expect(rawKey.startsWith("ak_live_")).toBe(true);
    const authed = await apiKeysLib.authenticateApiKey(`Bearer ${rawKey}`);
    expect(authed?.id).toBe(userAId);
    await apiKeysLib.revokeApiKey(userAId, keyRow.id);
    expect(await apiKeysLib.authenticateApiKey(`Bearer ${rawKey}`)).toBeNull();

    const profRes = await devProfileLib.updatePublicDeveloperProfile(userAId, {
      username: "alice-dev",
      headline: "Fullstack TypeScript Engineer",
      bio: "Building developer tools",
      publicProfileEnabled: true,
      featuredStackSlugs: ["drizzle-orm", "vitest"],
    });
    expect(profRes.ok).toBe(true);
    const pub = await devProfileLib.getPublicDeveloperProfile("alice-dev");
    expect(pub?.stackTools.map((t) => t.slug)).toEqual(["drizzle-orm", "vitest"]);
  });
});
