import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { listUserNotifications } from "@/lib/project-orders/notifications";
import { NotificationsClient } from "./notifications-client";

export const dynamic = "force-dynamic";

export default async function DashboardNotificationsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard/notifications");

  const items = await listUserNotifications(user.id, { limit: 100 });
  return <NotificationsClient initialItems={items} />;
}
