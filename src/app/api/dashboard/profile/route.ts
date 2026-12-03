import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getNotificationPreferences,
  upsertNotificationPreferences,
} from "@/lib/project-orders/notifications";
import { getUserProfile, upsertUserProfile } from "@/lib/project-orders/service";
import { updatePublicDeveloperProfile } from "@/lib/developer-profile";
import { updateProfileSchema } from "@/lib/project-orders/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const [profile, preferences] = await Promise.all([
    getUserProfile(user.id),
    getNotificationPreferences(user.id),
  ]);
  return NextResponse.json({
    email: user.email,
    profile,
    preferences,
  });
}

export async function PUT(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload tidak valid." }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data profil tidak valid." },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const rawObj = body as Record<string, unknown>;
  const hasPublicFields =
    "username" in rawObj ||
    "headline" in rawObj ||
    "bio" in rawObj ||
    "githubUrl" in rawObj ||
    "websiteUrl" in rawObj ||
    "publicProfileEnabled" in rawObj ||
    "featuredStackSlugs" in rawObj;

  if (hasPublicFields) {
    const pubRes = await updatePublicDeveloperProfile(user.id, {
      username: typeof rawObj.username === "string" ? rawObj.username : undefined,
      headline: typeof rawObj.headline === "string" ? rawObj.headline : undefined,
      bio: typeof rawObj.bio === "string" ? rawObj.bio : undefined,
      githubUrl: typeof rawObj.githubUrl === "string" ? rawObj.githubUrl : undefined,
      websiteUrl: typeof rawObj.websiteUrl === "string" ? rawObj.websiteUrl : undefined,
      publicProfileEnabled:
        typeof rawObj.publicProfileEnabled === "boolean" ? rawObj.publicProfileEnabled : undefined,
      featuredStackSlugs: Array.isArray(rawObj.featuredStackSlugs)
        ? rawObj.featuredStackSlugs.filter((s): s is string => typeof s === "string")
        : undefined,
    });
    if (!pubRes.ok) {
      return NextResponse.json({ error: pubRes.error }, { status: 400 });
    }
  }

  const [profile, preferences] = await Promise.all([
    upsertUserProfile(user.id, {
      fullName: d.fullName,
      whatsapp: d.whatsapp,
      companyName: d.companyName,
      preferredContact: d.preferredContact,
    }),
    upsertNotificationPreferences(user.id, {
      inAppEnabled: d.inAppEnabled,
      emailEnabled: d.emailEnabled,
      whatsappEnabled: d.whatsappEnabled,
      webPushEnabled: d.webPushEnabled,
    }),
  ]);

  return NextResponse.json({ ok: true, profile, preferences });
}
