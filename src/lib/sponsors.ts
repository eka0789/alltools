import { and, desc, eq, gt, isNull, or } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureGrowthSchema } from "@/db/ensure-growth-schema";
import { sponsoredListings, type SponsoredListing } from "@/db/schema";
import { sanitizePlainText } from "./project-orders/validation";

export type SponsorPlan = "verified" | "featured" | "category";

export const SPONSOR_PLAN_PRICE: Record<SponsorPlan, number> = {
  verified: 99_000,
  featured: 299_000,
  category: 1_490_000,
};

export async function createSponsorApplication(input: {
  toolSlug: string;
  sponsorName: string;
  sponsorEmail: string;
  plan: SponsorPlan;
  categorySlug?: string;
  notes?: string;
}): Promise<{ ok: true; listing: SponsoredListing } | { ok: false; error: string }> {
  await ensureGrowthSchema();
  const toolSlug = input.toolSlug.trim().toLowerCase().slice(0, 120);
  const sponsorName = sanitizePlainText(input.sponsorName, 120);
  const sponsorEmail = input.sponsorEmail.trim().toLowerCase().slice(0, 160);
  if (!toolSlug || !sponsorName || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sponsorEmail)) {
    return { ok: false, error: "Lengkapi slug tool, nama sponsor, dan email yang valid." };
  }

  const inserted = await db
    .insert(sponsoredListings)
    .values({
      toolSlug,
      sponsorName,
      sponsorEmail,
      plan: input.plan,
      categorySlug: sanitizePlainText(input.categorySlug ?? "", 80),
      amountIdr: SPONSOR_PLAN_PRICE[input.plan],
      status: "pending",
      startsAt: null,
      endsAt: null,
      notes: sanitizePlainText(input.notes ?? "", 1000),
      createdAt: Date.now(),
    })
    .returning();

  return { ok: true, listing: inserted[0] };
}

export async function listActiveSponsoredToolSlugs(): Promise<Set<string>> {
  try {
    await ensureGrowthSchema();
    const now = Date.now();
    const rows = await db
      .select({ toolSlug: sponsoredListings.toolSlug })
      .from(sponsoredListings)
      .where(
        and(
          eq(sponsoredListings.status, "active"),
          or(isNull(sponsoredListings.endsAt), gt(sponsoredListings.endsAt, now)),
        ),
      );
    return new Set(rows.map((r) => r.toolSlug));
  } catch {
    return new Set();
  }
}

export async function isToolSponsored(slug: string): Promise<boolean> {
  const active = await listActiveSponsoredToolSlugs();
  return active.has(slug);
}

export async function listSponsorsAdmin(): Promise<SponsoredListing[]> {
  await ensureGrowthSchema();
  return db
    .select()
    .from(sponsoredListings)
    .orderBy(desc(sponsoredListings.createdAt))
    .limit(100);
}

export async function updateSponsorStatus(
  id: number,
  status: "active" | "rejected" | "expired",
  durationDays = 30,
): Promise<SponsoredListing | null> {
  await ensureGrowthSchema();
  const now = Date.now();
  const patch: Partial<SponsoredListing> = { status };
  if (status === "active") {
    patch.startsAt = now;
    patch.endsAt = now + Math.max(1, durationDays) * 24 * 60 * 60 * 1000;
  }
  const updated = await db
    .update(sponsoredListings)
    .set(patch)
    .where(eq(sponsoredListings.id, id))
    .returning();
  return updated[0] ?? null;
}
