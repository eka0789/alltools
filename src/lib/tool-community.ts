import { and, desc, eq, sql } from "drizzle-orm";
import { db, DB_ACTIVE } from "@/db/client";
import { ensureGrowthSchema } from "@/db/ensure-growth-schema";
import { toolReviews, toolUpvotes, type ToolReviewRow } from "@/db/schema";
import { sanitizePlainText } from "./project-orders/validation";

export interface ToolCommunitySummary {
  upvotes: number;
  hasUpvoted: boolean;
  reviewCount: number;
  avgRating: number | null;
  reviews: ToolReviewRow[];
  myReview: ToolReviewRow | null;
}

export async function getToolCommunitySummary(
  toolSlug: string,
  userId: number | null,
): Promise<ToolCommunitySummary> {
  await ensureGrowthSchema();
  const [upvoteCountRows, userUpvoteRows, reviews] = await Promise.all([
    db
      .select({ n: sql<number>`count(*)` })
      .from(toolUpvotes)
      .where(eq(toolUpvotes.toolSlug, toolSlug)),
    userId
      ? db
          .select({ toolSlug: toolUpvotes.toolSlug })
          .from(toolUpvotes)
          .where(and(eq(toolUpvotes.toolSlug, toolSlug), eq(toolUpvotes.userId, userId)))
          .limit(1)
      : Promise.resolve([]),
    db
      .select()
      .from(toolReviews)
      .where(eq(toolReviews.toolSlug, toolSlug))
      .orderBy(desc(toolReviews.updatedAt))
      .limit(40),
  ]);

  const upvotes = Number(upvoteCountRows[0]?.n ?? 0);
  const reviewCount = reviews.length;
  const avgRating =
    reviewCount > 0
      ? Number((reviews.reduce((acc, r) => acc + r.rating, 0) / reviewCount).toFixed(1))
      : null;

  return {
    upvotes,
    hasUpvoted: userUpvoteRows.length > 0,
    reviewCount,
    avgRating,
    reviews,
    myReview: userId ? reviews.find((r) => r.userId === userId) ?? null : null,
  };
}

export async function toggleToolUpvote(
  toolSlug: string,
  userId: number,
): Promise<{ upvoted: boolean; upvotes: number }> {
  await ensureGrowthSchema();
  const existing = await db
    .select()
    .from(toolUpvotes)
    .where(and(eq(toolUpvotes.toolSlug, toolSlug), eq(toolUpvotes.userId, userId)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .delete(toolUpvotes)
      .where(and(eq(toolUpvotes.toolSlug, toolSlug), eq(toolUpvotes.userId, userId)));
  } else {
    await db
      .insert(toolUpvotes)
      .values({ toolSlug, userId, createdAt: Date.now() })
      .onConflictDoNothing();
  }

  const countRows = await db
    .select({ n: sql<number>`count(*)` })
    .from(toolUpvotes)
    .where(eq(toolUpvotes.toolSlug, toolSlug));
  return {
    upvoted: existing.length === 0,
    upvotes: Number(countRows[0]?.n ?? 0),
  };
}

export async function upsertToolReview(
  toolSlug: string,
  userId: number,
  input: {
    authorName: string;
    authorRole?: string;
    rating: number;
    pros?: string;
    cons?: string;
    comment: string;
  },
): Promise<{ ok: true; review: ToolReviewRow } | { ok: false; error: string }> {
  await ensureGrowthSchema();
  const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const comment = sanitizePlainText(input.comment, 1000);
  const authorName = sanitizePlainText(input.authorName, 80) || "Developer";
  const authorRole = sanitizePlainText(input.authorRole ?? "Fullstack", 40) || "Fullstack";
  const pros = sanitizePlainText(input.pros ?? "", 300);
  const cons = sanitizePlainText(input.cons ?? "", 300);

  if (comment.length < 8) {
    return { ok: false, error: "Ulasan minimal 8 karakter." };
  }

  const now = Date.now();
  await db
    .insert(toolReviews)
    .values({
      toolSlug,
      userId,
      authorName,
      authorRole,
      rating,
      pros,
      cons,
      comment,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [toolReviews.toolSlug, toolReviews.userId],
      set: { authorName, authorRole, rating, pros, cons, comment, updatedAt: now },
    });

  const rows = await db
    .select()
    .from(toolReviews)
    .where(and(eq(toolReviews.toolSlug, toolSlug), eq(toolReviews.userId, userId)))
    .limit(1);
  return { ok: true, review: rows[0] };
}

export async function deleteToolReview(toolSlug: string, userId: number): Promise<boolean> {
  await ensureGrowthSchema();
  const deleted = await db
    .delete(toolReviews)
    .where(and(eq(toolReviews.toolSlug, toolSlug), eq(toolReviews.userId, userId)))
    .returning({ id: toolReviews.id });
  return deleted.length > 0;
}

/**
 * Lightweight public aggregate rating query used for verified JSON-LD
 * `AggregateRating` on tool detail pages. Returns nulls cleanly when DB is
 * inactive or unreviewed (never fabricates ratings).
 */
export async function getToolReviewAggregate(
  toolSlug: string,
): Promise<{ reviewCount: number; avgRating: number | null }> {
  if (!DB_ACTIVE) return { reviewCount: 0, avgRating: null };
  try {
    await ensureGrowthSchema();
    const rows = await db
      .select({
        n: sql<number>`count(*)`,
        avg: sql<number | null>`avg(${toolReviews.rating})`,
      })
      .from(toolReviews)
      .where(eq(toolReviews.toolSlug, toolSlug));
    const reviewCount = Number(rows[0]?.n ?? 0);
    const rawAvg = rows[0]?.avg;
    const avgRating =
      reviewCount > 0 && rawAvg !== null && rawAvg !== undefined
        ? Number(Number(rawAvg).toFixed(1))
        : null;
    return { reviewCount, avgRating };
  } catch {
    return { reviewCount: 0, avgRating: null };
  }
}
