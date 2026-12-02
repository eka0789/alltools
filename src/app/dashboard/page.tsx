import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  FolderKanban,
  HelpCircle,
  MessageSquare,
  Wrench,
} from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { formatRelativeTimeId } from "@/lib/project-orders/constants";
import { listUserNotifications } from "@/lib/project-orders/notifications";
import {
  getClientDashboardStats,
  listClientOrders,
} from "@/lib/project-orders/service";
import { formatRupiah } from "@/lib/project-orders/validation";
import {
  OrderStatusBadge,
  ServiceCategoryBadge,
} from "@/components/project-orders/status-badge";

export const dynamic = "force-dynamic";

export default async function ClientDashboardPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard");

  const [stats, recentOrders, recentNotifs] = await Promise.all([
    getClientDashboardStats(user.id),
    listClientOrders(user.id, { page: 1, pageSize: 5 }),
    listUserNotifications(user.id, { limit: 5 }),
  ]);

  const statCards = [
    {
      label: "Total Order",
      value: stats.total,
      icon: FolderKanban,
      tone: "text-foreground",
    },
    {
      label: "Menunggu Respons",
      value: stats.awaitingResponse,
      icon: Clock,
      tone: "text-violet-400",
    },
    {
      label: "Sedang Dikerjakan",
      value: stats.inProgress,
      icon: Wrench,
      tone: "text-sky-400",
    },
    {
      label: "Proyek Selesai",
      value: stats.completed,
      icon: CheckCircle2,
      tone: "text-emerald-400",
    },
    {
      label: "Butuh Info Tambahan",
      value: stats.needInfo,
      icon: HelpCircle,
      tone: "text-amber-400",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard Proyek</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pantau status pengajuan, penawaran biaya, dan diskusi real-time dengan tim
            AktifKoding.
          </p>
        </div>
        {stats.unreadMessages > 0 && (
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-accent"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            {stats.unreadMessages} pesan baru belum dibaca
          </Link>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{c.label}</span>
                <Icon className={`h-4 w-4 ${c.tone}`} />
              </div>
              <p className={`mt-2 font-mono text-2xl font-bold ${c.tone}`}>{c.value}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Orders */}
      <section className="card p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Order Terbaru</h2>
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
          >
            Lihat semua
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {recentOrders.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <p className="text-sm font-medium">Belum ada pengajuan proyek.</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ajukan proyek baru, perbaikan bug, atau konsultasi teknis dengan budget sesuai
              kesiapan Anda.
            </p>
            <Link href="/order/new" className="btn-primary mt-4 text-xs">
              Ajukan Proyek Pertama
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {recentOrders.items.map((o) => (
              <div
                key={o.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 text-xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold text-accent">
                      #{o.orderNumber}
                    </span>
                    <Link
                      href={`/dashboard/orders/${o.id}`}
                      className="truncate text-sm font-semibold text-foreground hover:text-accent hover:underline"
                    >
                      {o.projectName}
                    </Link>
                    {o.unreadMessages > 0 && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                        {o.unreadMessages} pesan baru
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
                    <ServiceCategoryBadge category={o.serviceCategory} />
                    <span>
                      Budget:{" "}
                      <strong className="font-mono text-foreground">
                        {o.approvedBudgetIdr !== null
                          ? formatRupiah(o.approvedBudgetIdr)
                          : o.isBudgetFlexible || o.initialBudgetIdr === null
                            ? "Fleksibel"
                            : formatRupiah(o.initialBudgetIdr)}
                      </strong>
                    </span>
                    <span>· Aktivitas {formatRelativeTimeId(o.lastActivityAt)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <OrderStatusBadge status={o.status} />
                  <Link
                    href={`/dashboard/orders/${o.id}/chat`}
                    className="btn-secondary !px-2.5 !py-1.5 text-xs"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Chat
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Notifications */}
      <section className="card p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Bell className="h-4 w-4 text-accent" />
            Notifikasi Terbaru
          </h2>
          <Link
            href="/dashboard/notifications"
            className="text-xs text-accent hover:underline"
          >
            Semua notifikasi →
          </Link>
        </div>

        {recentNotifs.length === 0 ? (
          <p className="text-xs text-muted-foreground">Belum ada notifikasi.</p>
        ) : (
          <ul className="divide-y divide-border text-xs">
            {recentNotifs.map((n) => (
              <li key={n.id} className="flex items-start justify-between gap-3 py-2.5">
                <Link
                  href={n.link || "/dashboard/notifications"}
                  className="min-w-0 flex-1 hover:text-accent"
                >
                  <p className={`font-medium ${n.readAt ? "text-muted-foreground" : "text-foreground"}`}>
                    {!n.readAt && (
                      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent" />
                    )}
                    {n.title}
                  </p>
                  {n.body && <p className="mt-0.5 text-muted-foreground">{n.body}</p>}
                </Link>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {formatRelativeTimeId(n.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
