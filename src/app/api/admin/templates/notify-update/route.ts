import { NextRequest } from "next/server";
import { and, eq, isNull, or } from "drizzle-orm";
import { db } from "@/db/client";
import { entitlements, users } from "@/db/schema";
import { getAdminIdentity, logAudit, roleCan } from "@/lib/admin";
import { getTemplate } from "@/data/templates";
import { actionButton, emailConfigured, emailShell, escapeHtml, sendEmail, siteUrl } from "@/lib/email";
import { notifyClient } from "@/lib/project-orders/notifications";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const identity = await getAdminIdentity();
  if (!identity || !roleCan(identity.role, "billing")) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { slug?: string; version?: string; notes?: string };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad-json" }, { status: 400 });
  }

  const slug = String(body.slug ?? "").trim();
  const template = getTemplate(slug);
  if (!template) return Response.json({ error: "template-not-found" }, { status: 404 });

  const version = String(body.version ?? template.version ?? "1.1.0").trim().slice(0, 32);
  const notes = String(body.notes ?? "").trim().slice(0, 1000);

  const buyers = await db
    .selectDistinct({ userId: entitlements.userId, email: users.email })
    .from(entitlements)
    .innerJoin(users, eq(users.id, entitlements.userId))
    .where(
      and(
        isNull(entitlements.revokedAt),
        or(eq(entitlements.productId, `tpl:${slug}`), eq(entitlements.productId, "pro_all")),
      ),
    );

  const url = `${siteUrl()}/templates/${encodeURIComponent(slug)}`;
  let emailed = 0;

  for (const buyer of buyers) {
    await notifyClient({
      userId: buyer.userId,
      type: "template_update",
      title: `Update Template ${template.name} (v${version})`,
      body: notes || `Versi terbaru ${template.name} kini tersedia untuk diunduh.`,
      link: `/templates/${slug}`,
      sendEmailCopy: false,
    });

    if (emailConfigured() && buyer.email) {
      const html = emailShell(
        `Update Template: ${escapeHtml(template.name)} v${escapeHtml(version)}`,
        `<p>Halo! Template <strong>${escapeHtml(template.name)}</strong> yang Anda miliki baru saja diperbarui ke versi <code>v${escapeHtml(version)}</code>.</p>
         ${notes ? `<p>${escapeHtml(notes)}</p>` : ""}
         <p style="margin:20px 0;">${actionButton(url, "Unduh Versi Terbaru")}</p>`,
      );
      const sent = await sendEmail({
        to: buyer.email,
        subject: `[AktifKoding] Update ${template.name} v${version}`,
        html,
      });
      if (sent.ok) emailed += 1;
    }
  }

  await logAudit(
    "template.notify_update",
    `template:${slug}`,
    `v${version} → ${buyers.length} pembeli (${emailed} email)`,
  );

  return Response.json({
    ok: true,
    notifiedUsers: buyers.length,
    emailed,
    version,
  });
}
