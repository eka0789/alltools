import { and, desc, eq, isNotNull } from "drizzle-orm";
import { db, DB_ACTIVE } from "@/db/client";
import { ensureGrowthSchema } from "@/db/ensure-growth-schema";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import { toolReviews, userProfiles } from "@/db/schema";
import { getCatalog, type ToolWithMeta } from "./data";
import { sanitizePlainText, validateSafeHttpUrl } from "./project-orders/validation";

const RESERVED_USERNAMES = new Set([
  "admin",
  "api",
  "login",
  "account",
  "dashboard",
  "order",
  "pricing",
  "tools",
  "templates",
  "generators",
  "guides",
  "portfolio",
  "affiliates",
  "sponsors",
]);

export function normalizeUsername(raw: string): string | null {
  const clean = raw.trim().toLowerCase();
  if (!/^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$/.test(clean)) return null;
  if (RESERVED_USERNAMES.has(clean)) return null;
  return clean;
}

export interface PublicDeveloperProfile {
  username: string;
  fullName: string;
  headline: string;
  bio: string;
  companyName: string;
  githubUrl: string;
  websiteUrl: string;
  stackTools: ToolWithMeta[];
  recentReviews: {
    toolSlug: string;
    toolName: string;
    rating: number;
    comment: string;
    authorRole: string;
    updatedAt: number;
  }[];
}

export async function updatePublicDeveloperProfile(
  userId: number,
  input: {
    username?: string | null;
    headline?: string;
    bio?: string;
    githubUrl?: string;
    websiteUrl?: string;
    publicProfileEnabled?: boolean;
    featuredStackSlugs?: string[];
  },
): Promise<{ ok: true } | { ok: false; error: string }> {
  await ensureProjectOrderSchema();

  let username: string | null = null;
  if (input.username && input.username.trim().length > 0) {
    username = normalizeUsername(input.username);
    if (!username) {
      return {
        ok: false,
        error: "Username harus 3–30 karakter huruf kecil, angka, atau strip (-).",
      };
    }
    const taken = await db
      .select({ userId: userProfiles.userId })
      .from(userProfiles)
      .where(eq(userProfiles.username, username))
      .limit(1);
    if (taken[0] && taken[0].userId !== userId) {
      return { ok: false, error: "Username tersebut sudah digunakan developer lain." };
    }
  }

  const githubUrl = (input.githubUrl ?? "").trim();
  if (githubUrl && !validateSafeHttpUrl(githubUrl)) {
    return { ok: false, error: "URL GitHub tidak valid." };
  }
  const websiteUrl = (input.websiteUrl ?? "").trim();
  if (websiteUrl && !validateSafeHttpUrl(websiteUrl)) {
    return { ok: false, error: "URL Website tidak valid." };
  }

  const catalog = getCatalog();
  const validSlugs = Array.from(
    new Set(
      (input.featuredStackSlugs ?? [])
        .map((s) => s.trim().toLowerCase())
        .filter((s) => catalog.bySlug.has(s)),
    ),
  ).slice(0, 16);

  const now = Date.now();
  await db
    .insert(userProfiles)
    .values({
      userId,
      username,
      headline: sanitizePlainText(input.headline ?? "", 160),
      bio: sanitizePlainText(input.bio ?? "", 600),
      githubUrl,
      websiteUrl,
      publicProfileEnabled: Boolean(input.publicProfileEnabled && username),
      featuredStackSlugs: JSON.stringify(validSlugs),
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userProfiles.userId,
      set: {
        username,
        headline: sanitizePlainText(input.headline ?? "", 160),
        bio: sanitizePlainText(input.bio ?? "", 600),
        githubUrl,
        websiteUrl,
        publicProfileEnabled: Boolean(input.publicProfileEnabled && username),
        featuredStackSlugs: JSON.stringify(validSlugs),
        updatedAt: now,
      },
    });

  return { ok: true };
}

export async function getPublicDeveloperProfile(
  rawUsername: string,
): Promise<PublicDeveloperProfile | null> {
  const username = normalizeUsername(rawUsername);
  if (!username) return null;

  await ensureProjectOrderSchema();
  await ensureGrowthSchema();

  const rows = await db
    .select()
    .from(userProfiles)
    .where(and(eq(userProfiles.username, username), eq(userProfiles.publicProfileEnabled, true)))
    .limit(1);

  const profile = rows[0];
  if (!profile) return null;

  let slugs: string[] = [];
  try {
    const parsed = JSON.parse(profile.featuredStackSlugs) as unknown;
    if (Array.isArray(parsed)) slugs = parsed.filter((s): s is string => typeof s === "string");
  } catch {
    slugs = [];
  }

  const catalog = getCatalog();
  const stackTools = slugs
    .map((s) => catalog.bySlug.get(s))
    .filter((t): t is ToolWithMeta => Boolean(t));

  const reviews = await db
    .select()
    .from(toolReviews)
    .where(eq(toolReviews.userId, profile.userId))
    .orderBy(desc(toolReviews.updatedAt))
    .limit(8);

  return {
    username,
    fullName: profile.fullName || username,
    headline: profile.headline || "Developer on AktifKoding",
    bio: profile.bio,
    companyName: profile.companyName,
    githubUrl: profile.githubUrl,
    websiteUrl: profile.websiteUrl,
    stackTools,
    recentReviews: reviews.map((r) => ({
      toolSlug: r.toolSlug,
      toolName: catalog.bySlug.get(r.toolSlug)?.name ?? r.toolSlug,
      rating: r.rating,
      comment: r.comment,
      authorRole: r.authorRole,
      updatedAt: r.updatedAt,
    })),
  };
}

export interface PublicProfileSummary {
  username: string;
  fullName: string;
  headline: string;
  companyName: string;
  toolNames: string[];
}

export async function listPublicDeveloperProfiles(
  limit = 24,
): Promise<PublicProfileSummary[]> {
  if (!DB_ACTIVE) return [];
  try {
    await ensureProjectOrderSchema();
    const rows = await db
      .select()
      .from(userProfiles)
      .where(and(eq(userProfiles.publicProfileEnabled, true), isNotNull(userProfiles.username)))
      .orderBy(desc(userProfiles.updatedAt))
      .limit(limit);

    const catalog = getCatalog();
    return rows
      .filter((r) => Boolean(r.username))
      .map((r) => {
        let slugs: string[] = [];
        try {
          const parsed = JSON.parse(r.featuredStackSlugs) as unknown;
          if (Array.isArray(parsed)) slugs = parsed.filter((s): s is string => typeof s === "string");
        } catch {
          slugs = [];
        }
        return {
          username: String(r.username),
          fullName: r.fullName || String(r.username),
          headline: r.headline || "Developer on AktifKoding",
          companyName: r.companyName || "",
          toolNames: slugs
            .map((s) => catalog.bySlug.get(s)?.name ?? s)
            .slice(0, 5),
        };
      });
  } catch {
    return [];
  }
}
