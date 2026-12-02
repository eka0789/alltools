import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { getUnreadUserNotificationCount } from "@/lib/project-orders/notifications";
import { DashboardNav } from "./dashboard-nav";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Dashboard Klien",
    template: "%s | Dashboard AktifKoding",
  },
  robots: { index: false },
};

export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const unreadNotifs = await getUnreadUserNotificationCount(user.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="shrink-0 lg:w-60">
          <div className="card sticky top-20 p-4">
            <div className="mb-4 border-b border-border pb-3">
              <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                Client Workspace
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-foreground">
                {user.email}
              </p>
            </div>
            <DashboardNav unreadNotifications={unreadNotifs} />
          </div>
        </aside>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
