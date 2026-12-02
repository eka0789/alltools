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

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profil & Preferensi</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola identitas kontak dan preferensi notifikasi proyek Anda.
        </p>
      </div>

      <ProfileForm
        email={user.email}
        initialProfile={{
          fullName: profile?.fullName ?? "",
          whatsapp: profile?.whatsapp ?? "",
          companyName: profile?.companyName ?? "",
          preferredContact: profile?.preferredContact ?? "chat",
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
