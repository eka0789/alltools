import { randomBytes } from "node:crypto";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureGrowthSchema } from "@/db/ensure-growth-schema";
import {
  affiliates,
  referralAttributions,
  referralConversions,
  users,
  type Affiliate,
  type Order,
  type ReferralConversion,
} from "@/db/schema";
import { sanitizePlainText } from "./project-orders/validation";

function generateAffiliateCode(): string {
  return `AK${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function getOrCreateAffiliate(userId: number): Promise<Affiliate> {
  await ensureGrowthSchema();
  const existing = await db
    .select()
    .from(affiliates)
    .where(eq(affiliates.userId, userId))
    .limit(1);
  if (existing[0]) return existing[0];

  const inserted = await db
    .insert(affiliates)
    .values({
      userId,
      code: generateAffiliateCode(),
      commissionRatePct: 20,
      payoutInfo: "",
      totalClicks: 0,
      createdAt: Date.now(),
    })
    .returning();
  return inserted[0];
}

export async function updateAffiliatePayout(
  userId: number,
  payoutInfo: string,
): Promise<Affiliate> {
  const aff = await getOrCreateAffiliate(userId);
  const clean = sanitizePlainText(payoutInfo, 240);
  const updated = await db
    .update(affiliates)
    .set({ payoutInfo: clean })
    .where(eq(affiliates.id, aff.id))
    .returning();
  return updated[0] ?? aff;
}

export async function recordAffiliateClick(rawCode: string): Promise<boolean> {
  const code = rawCode.trim().toUpperCase().slice(0, 32);
  if (!code) return false;
  await ensureGrowthSchema();
  const updated = await db
    .update(affiliates)
    .set({ totalClicks: sql`${affiliates.totalClicks} + 1` })
    .where(eq(affiliates.code, code))
    .returning({ id: affiliates.id });
  return updated.length > 0;
}

export async function attributeOrderReferral(
  invoiceNo: string,
  rawCode: string | null | undefined,
): Promise<void> {
  const code = rawCode?.trim().toUpperCase();
  if (!code) return;
  await ensureGrowthSchema();
  const rows = await db
    .select({ id: affiliates.id })
    .from(affiliates)
    .where(eq(affiliates.code, code))
    .limit(1);
  if (!rows[0]) return;

  await db
    .insert(referralAttributions)
    .values({
      invoiceNo,
      affiliateCode: code,
      createdAt: Date.now(),
    })
    .onConflictDoNothing();
}

export async function recordReferralConversionOnPaid(order: Order): Promise<void> {
  if (order.amount <= 0) return;
  await ensureGrowthSchema();

  const attrRows = await db
    .select()
    .from(referralAttributions)
    .where(eq(referralAttributions.invoiceNo, order.invoiceNo))
    .limit(1);
  const attr = attrRows[0];
  if (!attr) return;

  const affRows = await db
    .select()
    .from(affiliates)
    .where(eq(affiliates.code, attr.affiliateCode))
    .limit(1);
  const aff = affRows[0];
  if (!aff) return;

  // Prevent self-referral commission
  if (aff.userId === order.userId) return;

  const commissionIdr = Math.round((order.amount * aff.commissionRatePct) / 100);
  await db
    .insert(referralConversions)
    .values({
      affiliateId: aff.id,
      orderInvoiceNo: order.invoiceNo,
      referredUserId: order.userId,
      orderAmountIdr: order.amount,
      commissionIdr,
      status: "approved",
      createdAt: Date.now(),
      paidAt: null,
    })
    .onConflictDoNothing();
}

export async function getAffiliateStats(userId: number): Promise<{
  affiliate: Affiliate;
  conversions: ReferralConversion[];
  totalEarnedIdr: number;
  pendingPayoutIdr: number;
}> {
  const affiliate = await getOrCreateAffiliate(userId);
  const conversions = await db
    .select()
    .from(referralConversions)
    .where(eq(referralConversions.affiliateId, affiliate.id))
    .orderBy(desc(referralConversions.createdAt));

  const totalEarnedIdr = conversions.reduce((acc, c) => acc + c.commissionIdr, 0);
  const pendingPayoutIdr = conversions
    .filter((c) => c.status !== "paid")
    .reduce((acc, c) => acc + c.commissionIdr, 0);

  return { affiliate, conversions, totalEarnedIdr, pendingPayoutIdr };
}

export async function listAffiliatesAdmin(): Promise<{
  affiliates: (Affiliate & { email: string })[];
  conversions: ReferralConversion[];
}> {
  await ensureGrowthSchema();
  const [affRows, convRows] = await Promise.all([
    db
      .select({
        id: affiliates.id,
        userId: affiliates.userId,
        code: affiliates.code,
        commissionRatePct: affiliates.commissionRatePct,
        payoutInfo: affiliates.payoutInfo,
        totalClicks: affiliates.totalClicks,
        createdAt: affiliates.createdAt,
        email: users.email,
      })
      .from(affiliates)
      .innerJoin(users, eq(users.id, affiliates.userId))
      .orderBy(desc(affiliates.createdAt))
      .limit(100),
    db
      .select()
      .from(referralConversions)
      .orderBy(desc(referralConversions.createdAt))
      .limit(100),
  ]);
  return { affiliates: affRows, conversions: convRows };
}

export async function markConversionPaid(conversionId: number): Promise<ReferralConversion | null> {
  await ensureGrowthSchema();
  const updated = await db
    .update(referralConversions)
    .set({ status: "paid", paidAt: Date.now() })
    .where(eq(referralConversions.id, conversionId))
    .returning();
  return updated[0] ?? null;
}
