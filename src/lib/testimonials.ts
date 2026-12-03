import { randomUUID } from "node:crypto";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { ensureProjectOrderSchema } from "@/db/ensure-project-order-schema";
import { projectOrders, projectTestimonials, type ProjectTestimonial } from "@/db/schema";
import { sanitizePlainText } from "./project-orders/validation";

export async function getOrderTestimonial(orderId: string): Promise<ProjectTestimonial | null> {
  await ensureProjectOrderSchema();
  const rows = await db
    .select()
    .from(projectTestimonials)
    .where(eq(projectTestimonials.orderId, orderId))
    .limit(1);
  return rows[0] ?? null;
}

export async function submitProjectTestimonial(input: {
  orderId: string;
  userId: number;
  rating: number;
  quote: string;
  authorName: string;
  authorRole?: string;
  companyName?: string;
}): Promise<{ ok: true; testimonial: ProjectTestimonial } | { ok: false; error: string; status: number }> {
  await ensureProjectOrderSchema();
  const orderRows = await db
    .select()
    .from(projectOrders)
    .where(and(eq(projectOrders.id, input.orderId), isNull(projectOrders.deletedAt)))
    .limit(1);
  const order = orderRows[0];
  if (!order || order.userId !== input.userId) {
    return { ok: false, error: "Order tidak ditemukan.", status: 404 };
  }
  if (order.status !== "completed") {
    return {
      ok: false,
      error: "Testimoni hanya dapat dikirim setelah proyek berstatus Completed.",
      status: 400,
    };
  }

  const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
  const quote = sanitizePlainText(input.quote, 800);
  const authorName = sanitizePlainText(input.authorName, 120) || order.contactName;
  if (quote.length < 10) {
    return { ok: false, error: "Ulasan minimal 10 karakter.", status: 400 };
  }

  const existing = await getOrderTestimonial(order.id);
  if (existing) {
    return { ok: false, error: "Anda sudah mengirim testimoni untuk proyek ini.", status: 409 };
  }

  const inserted = await db
    .insert(projectTestimonials)
    .values({
      id: randomUUID(),
      orderId: order.id,
      userId: input.userId,
      rating,
      quote,
      authorName,
      authorRole: sanitizePlainText(input.authorRole ?? "", 80),
      companyName: sanitizePlainText(input.companyName ?? order.companyName ?? "", 120),
      projectTitle: order.projectName,
      serviceCategory: order.serviceCategory,
      approved: false,
      featured: false,
      createdAt: Date.now(),
    })
    .returning();

  return { ok: true, testimonial: inserted[0] };
}

export async function listApprovedTestimonials(limit = 12): Promise<ProjectTestimonial[]> {
  try {
    await ensureProjectOrderSchema();
    return db
      .select()
      .from(projectTestimonials)
      .where(eq(projectTestimonials.approved, true))
      .orderBy(desc(projectTestimonials.featured), desc(projectTestimonials.createdAt))
      .limit(limit);
  } catch {
    return [];
  }
}

export async function listAllTestimonialsAdmin(): Promise<ProjectTestimonial[]> {
  await ensureProjectOrderSchema();
  return db
    .select()
    .from(projectTestimonials)
    .orderBy(desc(projectTestimonials.createdAt))
    .limit(100);
}

export async function updateTestimonialModeration(
  id: string,
  patch: { approved?: boolean; featured?: boolean },
): Promise<ProjectTestimonial | null> {
  await ensureProjectOrderSchema();
  const rows = await db
    .select()
    .from(projectTestimonials)
    .where(eq(projectTestimonials.id, id))
    .limit(1);
  if (!rows[0]) return null;
  const updated = await db
    .update(projectTestimonials)
    .set({
      approved: patch.approved !== undefined ? patch.approved : rows[0].approved,
      featured: patch.featured !== undefined ? patch.featured : rows[0].featured,
    })
    .where(eq(projectTestimonials.id, id))
    .returning();
  return updated[0] ?? null;
}
