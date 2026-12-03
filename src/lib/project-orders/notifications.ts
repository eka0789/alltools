import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import {
  notificationPreferences,
  userNotifications,
  userProfiles,
  type NotificationPreference,
  type UserNotification,
} from "@/db/schema";
import { actionButton, emailConfigured, emailShell, escapeHtml, sendEmail, siteUrl } from "@/lib/email";
import { sendWhatsappMessage, whatsappConfigured } from "@/lib/whatsapp";
import { emitUserNotification } from "./realtime";

export interface ClientNotifyInput {
  userId: number;
  orderId?: string | null;
  type: string;
  title: string;
  body?: string;
  link?: string | null;
  idempotencyKey?: string | null;
  sendEmailCopy?: boolean;
  recipientEmail?: string | null;
  recipientWhatsapp?: string | null;
}

async function sendEmailWithRetry(
  to: string,
  subject: string,
  html: string,
  retries = 2,
): Promise<void> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await sendEmail({ to, subject, html });
    if (res.ok) return;
    if (res.error === "email-not-configured") return;
    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
    }
  }
}

export async function getNotificationPreferences(
  userId: number,
): Promise<NotificationPreference> {
  await ensureProjectOrderSchema();
  const rows = await db
    .select()
    .from(notificationPreferences)
    .where(eq(notificationPreferences.userId, userId))
    .limit(1);
  if (rows[0]) return rows[0];
  return {
    userId,
    inAppEnabled: true,
    emailEnabled: true,
    whatsappEnabled: false,
    webPushEnabled: false,
    updatedAt: Date.now(),
  };
}

export async function upsertNotificationPreferences(
  userId: number,
  prefs: {
    inAppEnabled: boolean;
    emailEnabled: boolean;
    whatsappEnabled: boolean;
    webPushEnabled: boolean;
  },
): Promise<NotificationPreference> {
  await ensureProjectOrderSchema();
  const now = Date.now();
  await db
    .insert(notificationPreferences)
    .values({
      userId,
      inAppEnabled: prefs.inAppEnabled,
      emailEnabled: prefs.emailEnabled,
      whatsappEnabled: prefs.whatsappEnabled,
      webPushEnabled: prefs.webPushEnabled,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: notificationPreferences.userId,
      set: {
        inAppEnabled: prefs.inAppEnabled,
        emailEnabled: prefs.emailEnabled,
        whatsappEnabled: prefs.whatsappEnabled,
        webPushEnabled: prefs.webPushEnabled,
        updatedAt: now,
      },
    });
  return { userId, ...prefs, updatedAt: now };
}

export async function notifyClient(input: ClientNotifyInput): Promise<UserNotification | null> {
  try {
    await ensureProjectOrderSchema();
    const prefs = await getNotificationPreferences(input.userId);
    const id = randomUUID();
    const now = Date.now();
    const record: typeof userNotifications.$inferInsert = {
      id,
      userId: input.userId,
      orderId: input.orderId ?? null,
      type: input.type.slice(0, 60),
      title: input.title.slice(0, 200),
      body: (input.body ?? "").slice(0, 2000),
      link: input.link?.slice(0, 300) ?? null,
      idempotencyKey: input.idempotencyKey?.slice(0, 180) ?? null,
      readAt: null,
      createdAt: now,
    };

    let insertedRow: UserNotification | undefined;
    if (prefs.inAppEnabled) {
      const inserted = await db
        .insert(userNotifications)
        .values(record)
        .onConflictDoNothing()
        .returning();
      insertedRow = inserted[0];
      // Duplicate event suppressed by idempotency_key -> skip realtime/email replay
      if (input.idempotencyKey && !insertedRow) {
        return null;
      }
      if (insertedRow) {
        emitUserNotification(input.userId, {
          id: insertedRow.id,
          userId: insertedRow.userId,
          orderId: insertedRow.orderId,
          type: insertedRow.type,
          title: insertedRow.title,
          body: insertedRow.body,
          link: insertedRow.link,
          readAt: insertedRow.readAt,
          createdAt: insertedRow.createdAt,
        });
      }
    }

    if (
      input.sendEmailCopy &&
      prefs.emailEnabled &&
      emailConfigured() &&
      input.recipientEmail
    ) {
      const targetUrl = input.link
        ? `${siteUrl()}${input.link.startsWith("/") ? input.link : `/${input.link}`}`
        : `${siteUrl()}/dashboard`;
      const html = emailShell(
        escapeHtml(input.title),
        `<p>${escapeHtml(input.body || input.title)}</p>
         <p style="margin:20px 0;">${actionButton(targetUrl, "Buka Detail Proyek")}</p>`,
      );
      void sendEmailWithRetry(
        input.recipientEmail,
        `[AktifKoding] ${input.title}`,
        html,
      ).catch(() => undefined);
    }

    if (prefs.whatsappEnabled && whatsappConfigured()) {
      let waPhone = input.recipientWhatsapp?.trim() ?? "";
      if (!waPhone) {
        const profileRows = await db
          .select({ whatsapp: userProfiles.whatsapp })
          .from(userProfiles)
          .where(eq(userProfiles.userId, input.userId))
          .limit(1);
        waPhone = profileRows[0]?.whatsapp ?? "";
      }
      if (waPhone) {
        const targetUrl = input.link
          ? `${siteUrl()}${input.link.startsWith("/") ? input.link : `/${input.link}`}`
          : `${siteUrl()}/dashboard`;
        const waText = `[AktifKoding] ${input.title}\n${input.body ? `${input.body}\n` : ""}${targetUrl}`;
        void sendWhatsappMessage({ to: waPhone, text: waText }).catch(() => undefined);
      }
    }

    return insertedRow ?? null;
  } catch {
    return null;
  }
}

export async function listUserNotifications(
  userId: number,
  opts?: { limit?: number; offset?: number },
): Promise<UserNotification[]> {
  await ensureProjectOrderSchema();
  const limit = Math.min(100, Math.max(1, opts?.limit ?? 30));
  const offset = Math.max(0, opts?.offset ?? 0);
  return db
    .select()
    .from(userNotifications)
    .where(eq(userNotifications.userId, userId))
    .orderBy(desc(userNotifications.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function getUnreadUserNotificationCount(userId: number): Promise<number> {
  await ensureProjectOrderSchema();
  const rows = await db
    .select({ n: sql<number>`count(*)` })
    .from(userNotifications)
    .where(and(eq(userNotifications.userId, userId), isNull(userNotifications.readAt)));
  return Number(rows[0]?.n ?? 0);
}

export async function markUserNotificationRead(
  userId: number,
  notificationId: string,
): Promise<boolean> {
  await ensureProjectOrderSchema();
  const updated = await db
    .update(userNotifications)
    .set({ readAt: Date.now() })
    .where(
      and(
        eq(userNotifications.id, notificationId),
        eq(userNotifications.userId, userId),
        isNull(userNotifications.readAt),
      ),
    )
    .returning({ id: userNotifications.id });
  return updated.length > 0;
}

export async function markAllUserNotificationsRead(userId: number): Promise<number> {
  await ensureProjectOrderSchema();
  const updated = await db
    .update(userNotifications)
    .set({ readAt: Date.now() })
    .where(and(eq(userNotifications.userId, userId), isNull(userNotifications.readAt)))
    .returning({ id: userNotifications.id });
  return updated.length;
}
