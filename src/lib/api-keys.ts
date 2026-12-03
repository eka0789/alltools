import { createHash, randomBytes, randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureGrowthSchema } from "@/db/ensure-growth-schema";
import { apiKeys, users, type ApiKeyRow, type User } from "@/db/schema";

function hashKey(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export async function createApiKey(
  userId: number,
  name: string,
): Promise<{ keyRow: ApiKeyRow; rawKey: string }> {
  await ensureGrowthSchema();
  const cleanName = name.trim().slice(0, 80) || "CLI Key";
  const secret = randomBytes(24).toString("base64url");
  const rawKey = `ak_live_${secret}`;
  const keyPrefix = rawKey.slice(0, 15);
  const now = Date.now();

  const inserted = await db
    .insert(apiKeys)
    .values({
      id: randomUUID(),
      userId,
      name: cleanName,
      keyPrefix,
      keyHash: hashKey(rawKey),
      lastUsedAt: null,
      revokedAt: null,
      createdAt: now,
    })
    .returning();

  return { keyRow: inserted[0], rawKey };
}

export async function listApiKeys(userId: number): Promise<ApiKeyRow[]> {
  await ensureGrowthSchema();
  return db
    .select()
    .from(apiKeys)
    .where(and(eq(apiKeys.userId, userId), isNull(apiKeys.revokedAt)))
    .orderBy(desc(apiKeys.createdAt));
}

export async function revokeApiKey(userId: number, id: string): Promise<boolean> {
  await ensureGrowthSchema();
  const updated = await db
    .update(apiKeys)
    .set({ revokedAt: Date.now() })
    .where(and(eq(apiKeys.id, id), eq(apiKeys.userId, userId), isNull(apiKeys.revokedAt)))
    .returning({ id: apiKeys.id });
  return updated.length > 0;
}

export async function authenticateApiKey(authHeader: string | null): Promise<User | null> {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(ak_live_[A-Za-z0-9_-]+)$/i);
  if (!match) return null;
  const raw = match[1];
  await ensureGrowthSchema();
  const rows = await db
    .select({
      keyId: apiKeys.id,
      revokedAt: apiKeys.revokedAt,
      user: users,
    })
    .from(apiKeys)
    .innerJoin(users, eq(users.id, apiKeys.userId))
    .where(eq(apiKeys.keyHash, hashKey(raw)))
    .limit(1);

  const hit = rows[0];
  if (!hit || hit.revokedAt !== null) return null;

  void db
    .update(apiKeys)
    .set({ lastUsedAt: Date.now() })
    .where(eq(apiKeys.id, hit.keyId))
    .catch(() => undefined);

  return hit.user;
}
