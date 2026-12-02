"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  FolderKanban,
  LayoutDashboard,
  PlusCircle,
  UserRound,
} from "lucide-react";

const LINKS = [
  { href: "/dashboard", label: "Ringkasan", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/orders", label: "Daftar Order", icon: FolderKanban },
  { href: "/dashboard/notifications", label: "Notifikasi", icon: Bell },
  { href: "/dashboard/profile", label: "Profil & Preferensi", icon: UserRound },
];

export function DashboardNav({ unreadNotifications = 0 }: { unreadNotifications?: number }) {
  const pathname = usePathname() ?? "/dashboard";

  return (
    <div className="space-y-4">
      <Link href="/order/new" className="btn-primary glow-accent w-full text-xs">
        <PlusCircle className="h-4 w-4" />
        Ajukan Proyek Baru
      </Link>

      <nav className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
        {LINKS.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                active
                  ? "border-accent/40 bg-accent-soft text-accent"
                  : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {item.href === "/dashboard/notifications" && unreadNotifications > 0 && (
                <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
