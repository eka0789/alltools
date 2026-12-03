import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureGrowthSchema } from "@/db/ensure-growth-schema";
import { aiReviewHistory } from "@/db/schema";
import type { ReviewFinding, ReviewResult } from "./ai-review";

export interface SavedAiReview {
  id: string;
  title: string;
  language: string;
  mode: "code" | "diff";
  codeSnippet: string;
  score: number;
  engine: "llm" | "heuristic";
  summary: string;
  findings: ReviewFinding[];
  createdAt: number;
}

function hydrateRow(row: typeof aiReviewHistory.$inferSelect): SavedAiReview {
  let findings: ReviewFinding[] = [];
  try {
    const parsed = JSON.parse(row.findingsJson) as ReviewFinding[];
    if (Array.isArray(parsed)) findings = parsed;
  } catch {
    findings = [];
  }
  return {
    id: row.id,
    title: row.title,
    language: row.language,
    mode: row.mode === "diff" ? "diff" : "code",
    codeSnippet: row.codeSnippet,
    score: row.score,
    engine: row.engine === "llm" ? "llm" : "heuristic",
    summary: row.summary,
    findings,
    createdAt: row.createdAt,
  };
}

export async function saveAiReviewHistory(input: {
  userId: number;
  language: string;
  mode: "code" | "diff";
  codeSnippet: string;
  result: ReviewResult;
  isPro: boolean;
}): Promise<SavedAiReview> {
  await ensureGrowthSchema();
  const id = randomUUID();
  const firstLine =
    input.codeSnippet
      .trim()
      .split("\n")
      .find((l) => l.trim().length > 0)
      ?.trim()
      .slice(0, 70) || `${input.language} review`;

  const row = await db
    .insert(aiReviewHistory)
    .values({
      id,
      userId: input.userId,
      title: firstLine,
      language: input.language.slice(0, 40) || "other",
      mode: input.mode,
      codeSnippet: input.codeSnippet.slice(0, 20_000),
      score: Math.min(100, Math.max(0, Math.round(input.result.score))),
      engine: input.result.engine,
      summary: input.result.summary.slice(0, 1000),
      findingsJson: JSON.stringify(input.result.findings),
      createdAt: Date.now(),
    })
    .returning();

  const cap = input.isPro ? 50 : 10;
  const all = await db
    .select({ id: aiReviewHistory.id })
    .from(aiReviewHistory)
    .where(eq(aiReviewHistory.userId, input.userId))
    .orderBy(desc(aiReviewHistory.createdAt));
  if (all.length > cap) {
    const toRemove = all.slice(cap).map((r) => r.id);
    await db.delete(aiReviewHistory).where(inArray(aiReviewHistory.id, toRemove));
  }

  return hydrateRow(row[0]);
}

export async function listAiReviewHistory(userId: number, limit = 30): Promise<SavedAiReview[]> {
  await ensureGrowthSchema();
  const rows = await db
    .select()
    .from(aiReviewHistory)
    .where(eq(aiReviewHistory.userId, userId))
    .orderBy(desc(aiReviewHistory.createdAt))
    .limit(limit);
  return rows.map(hydrateRow);
}

export async function deleteAiReviewHistory(userId: number, id: string): Promise<boolean> {
  await ensureGrowthSchema();
  const deleted = await db
    .delete(aiReviewHistory)
    .where(and(eq(aiReviewHistory.id, id), eq(aiReviewHistory.userId, userId)))
    .returning({ id: aiReviewHistory.id });
  return deleted.length > 0;
}
