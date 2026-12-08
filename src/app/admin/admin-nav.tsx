"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookA,
  CalendarDays,
  ClipboardCheck,
  Copy,
  Flag,
  FolderKanban,
  FolderTree,
  HeartPulse,
  Inbox,
  Layers,
  LayoutDashboard,
  Library,
  ListChecks,
  Mail,
  MessageSquare,
  Receipt,
  Route,
  ScrollText,
  ServerCog,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Tags,
  Users,
  UsersRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";

type Role = "owner" | "editor" | "moderator" | "developer";
type Cap = "moderate" | "catalog" | "billing" | "system" | "projects";

const RANK: Record<Role, number> = { developer: 0, moderator: 1, editor: 2, owner: 3 };

// Kept local (not imported from @/lib/admin) so this client component never
// pulls server-only modules (next/headers, db) into the browser bundle.
function allowed(role: Role, cap: Cap): boolean {
  if (cap === "projects") return role === "owner" || role === "editor" || role === "developer";
  if (cap === "moderate") return RANK[role] >= 1;
  if (cap === "catalog") return RANK[role] >= 2;
  return role === "owner";
}

interface Item {
  href: string;
  label: string;
  icon: LucideIcon;
  cap: Cap;
}

const SECTIONS: { title: string; items: Item[] }[] = [
  {
    title: "Ringkasan",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, cap: "moderate" },
      { href: "/admin/project-orders", label: "Project Orders", icon: FolderKanban, cap: "projects" },
    ],
  },
  {
    title: "Katalog",
    items: [
      { href: "/admin/tools", label: "Tools", icon: Wrench, cap: "catalog" },
      { href: "/admin/submissions", label: "Submissions", icon: Inbox, cap: "moderate" },
      { href: "/admin/categories", label: "Kategori", icon: FolderTree, cap: "catalog" },
      { href: "/admin/redirects", label: "Redirects", icon: Route, cap: "catalog" },
      { href: "/admin/calendar", label: "Kalender", icon: CalendarDays, cap: "catalog" },
      { href: "/admin/curation", label: "Kurasi Homepage", icon: SlidersHorizontal, cap: "catalog" },
      { href: "/admin/tags", label: "Tags", icon: Tags, cap: "catalog" },
      { href: "/admin/tools/duplicates", label: "Duplikat", icon: Copy, cap: "catalog" },
    ],
  },
  {
    title: "Kualitas",
    items: [
      { href: "/admin/link-health", label: "Link Health", icon: HeartPulse, cap: "catalog" },
      { href: "/admin/feedback", label: "Reports", icon: Flag, cap: "moderate" },
      { href: "/admin/contact", label: "Contact Inbox", icon: MessageSquare, cap: "moderate" },
      { href: "/admin/stacks", label: "Shared Stacks", icon: Layers, cap: "moderate" },
    ],
  },
  {
    title: "Komersial",
    items: [
      { href: "/admin/orders", label: "Orders", icon: Receipt, cap: "billing" },
      { href: "/admin/growth", label: "Growth & Sponsors", icon: Sparkles, cap: "billing" },
      { href: "/admin/approvals", label: "Approvals", icon: ClipboardCheck, cap: "billing" },
      { href: "/admin/products", label: "Produk & Harga", icon: Tag, cap: "billing" },
      { href: "/admin/users", label: "Users", icon: Users, cap: "billing" },
      { href: "/admin/teams", label: "Teams", icon: UsersRound, cap: "billing" },
    ],
  },
  {
    title: "Konten & Data",
    items: [
      { href: "/admin/newsletter", label: "Newsletter", icon: Mail, cap: "catalog" },
      { href: "/admin/campaigns", label: "Campaigns", icon: Mail, cap: "catalog" },
      { href: "/admin/collections", label: "Collections", icon: Library, cap: "catalog" },
      { href: "/admin/glossary", label: "Glossary", icon: BookA, cap: "catalog" },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3, cap: "catalog" },
      { href: "/admin/ai-usage", label: "AI Usage", icon: Sparkles, cap: "catalog" },
    ],
  },
  {
    title: "Sistem",
    items: [
      { href: "/admin/ops", label: "Ops Center", icon: ServerCog, cap: "system" },
      { href: "/admin/jobs", label: "Jobs & Cron", icon: ListChecks, cap: "system" },
      { href: "/admin/sessions", label: "Admin Sessions", icon: UsersRound, cap: "system" },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText, cap: "system" },
      { href: "/admin/settings", label: "Settings", icon: Settings, cap: "system" },
    ],
  },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin" || pathname === "/admin/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminNav({
  role,
  counts = {},
  onNavigate,
}: {
  role: Role;
  counts?: Record<string, number>;
  onNavigate?: () => void;
}) {
  const pathname = usePathname() ?? "";

  return (
    <nav className="space-y-5 text-sm">
      {SECTIONS.map((section) => {
        const items = section.items.filter((item) => allowed(role, item.cap));
        if (items.length === 0) return null;
        return (
          <div key={section.title}>
            <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                const badge = counts[item.href] ?? 0;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2 rounded-lg px-2.5 py-1.5 transition-colors ${
                        active
                          ? "bg-accent-soft font-medium text-accent"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                      {badge > 0 && (
                        <span
                          className={`ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                            active ? "bg-accent/15 text-accent" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {badge > 99 ? "99+" : badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}
