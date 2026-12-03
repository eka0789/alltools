import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getNotificationPreferences } from "@/lib/project-orders/notifications";
import { getUserProfile } from "@/lib/project-orders/service";
import { ProfileForm } from "./profile-form";

export const dynamic = "force-dynamic";

export default async function DashboardProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard/profile");

  const [profile, prefs] = await Promise.all([
    getUserProfile(user.id),
    getNotificationPreferences(user.id),
  ]);

  let featuredStackSlugs: string[] = [];
  try {
    const parsed = JSON.parse(profile?.featuredStackSlugs ?? "[]") as unknown;
    if (Array.isArray(parsed)) {
      featuredStackSlugs = parsed.filter((s): s is string => typeof s === "string");
    }
  } catch {
    featuredStackSlugs = [];
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profil & Preferensi</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola identitas kontak, profil publik developer, dan preferensi notifikasi proyek Anda.
        </p>
      </div>

      <ProfileForm
        email={user.email}
        initialProfile={{
          fullName: profile?.fullName ?? "",
          whatsapp: profile?.whatsapp ?? "",
          companyName: profile?.companyName ?? "",
          preferredContact: profile?.preferredContact ?? "chat",
          username: profile?.username ?? "",
          headline: profile?.headline ?? "",
          bio: profile?.bio ?? "",
          githubUrl: profile?.githubUrl ?? "",
          websiteUrl: profile?.websiteUrl ?? "",
          publicProfileEnabled: profile?.publicProfileEnabled ?? false,
          featuredStackSlugsText: featuredStackSlugs.join(", "),
        }}
        initialPrefs={{
          inAppEnabled: prefs.inAppEnabled,
          emailEnabled: prefs.emailEnabled,
          whatsappEnabled: prefs.whatsappEnabled,
          webPushEnabled: prefs.webPushEnabled,
        }}
      />
    </div>
  );
}
