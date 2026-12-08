"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminIdentity, logAudit, roleCan } from "@/lib/admin";
import {
  updateContactMessageNotes,
  updateContactMessageStatus,
  type ContactStatus,
} from "@/lib/contact";

async function requireModerator() {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/admin");
  if (!roleCan(identity.role, "moderate")) redirect("/admin?error=forbidden");
  return identity;
}

export async function setContactStatusAction(formData: FormData) {
  await requireModerator();
  const id = Number(formData.get("id"));
  const statusRaw = String(formData.get("status") ?? "open");
  const status: ContactStatus =
    statusRaw === "replied" || statusRaw === "archived" ? statusRaw : "open";
  if (!Number.isFinite(id) || id <= 0) return;

  await updateContactMessageStatus(id, status);
  await logAudit(`contact.${status}`, "contact", String(id));
  revalidatePath("/admin/contact");
  redirect("/admin/contact?saved=1");
}

export async function saveContactNotesAction(formData: FormData) {
  await requireModerator();
  const id = Number(formData.get("id"));
  const internalNotes = String(formData.get("internalNotes") ?? "");
  if (!Number.isFinite(id) || id <= 0) return;

  await updateContactMessageNotes(id, internalNotes);
  await logAudit("contact.notes", "contact", String(id));
  revalidatePath("/admin/contact");
  redirect("/admin/contact?saved=1");
}
