import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureGrowthSchema } from "@/db/ensure-growth-schema";
import { webPushSubscriptions, type WebPushSubscription } from "@/db/schema";

export function webPushVapidPublicKey(): string | null {
  return process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || null;
}

export function webPushConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim(),
  );
}

export async function savePushSubscription(input: {
  userId: number;
  endpoint: string;
  p256dh: string;
  auth: string;
  userAgent?: string;
}): Promise<WebPushSubscription> {
  await ensureGrowthSchema();
  const now = Date.now();
  const id = randomUUID();
  await db
    .insert(webPushSubscriptions)
    .values({
      id,
      userId: input.userId,
      endpoint: input.endpoint.slice(0, 1000),
      p256dh: input.p256dh.slice(0, 500),
      auth: input.auth.slice(0, 500),
      userAgent: (input.userAgent ?? "").slice(0, 300),
      createdAt: now,
    })
    .onConflictDoUpdate({
      target: webPushSubscriptions.endpoint,
      set: {
        userId: input.userId,
        p256dh: input.p256dh.slice(0, 500),
        auth: input.auth.slice(0, 500),
        userAgent: (input.userAgent ?? "").slice(0, 300),
      },
    });
  const rows = await db
    .select()
    .from(webPushSubscriptions)
    .where(eq(webPushSubscriptions.endpoint, input.endpoint.slice(0, 1000)))
    .limit(1);
  return rows[0];
}

export async function removePushSubscription(userId: number, endpoint: string): Promise<boolean> {
  await ensureGrowthSchema();
  const deleted = await db
    .delete(webPushSubscriptions)
    .where(
      and(
        eq(webPushSubscriptions.userId, userId),
        eq(webPushSubscriptions.endpoint, endpoint),
      ),
    )
    .returning({ id: webPushSubscriptions.id });
  return deleted.length > 0;
}

export async function listUserPushSubscriptions(userId: number): Promise<WebPushSubscription[]> {
  await ensureGrowthSchema();
  return db
    .select()
    .from(webPushSubscriptions)
    .where(eq(webPushSubscriptions.userId, userId));
}
