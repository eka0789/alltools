import Link from "next/link";
import { redirect } from "next/navigation";
import { Download, FolderKanban, MessageSquare, Search } from "lucide-react";
import { getAdminIdentity, listConfiguredStaff, roleCan } from "@/lib/admin";
import {
  formatRelativeTimeId,
  getDeadlinePresetLabel,
  ORDER_STATUSES,
  PRIORITY_LEVELS,
  SERVICE_CATEGORIES,
} from "@/lib/project-orders/constants";
import { listAdminProjectOrders } from "@/lib/project-orders/service";
import { formatRupiah } from "@/lib/project-orders/validation";
import {
  OrderStatusBadge,
  PriorityBadge,
  ServiceCategoryBadge,
} from "@/components/project-orders/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminProjectOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const identity = await getAdminIdentity();
  if (!identity) redirect("/admin");
  if (!roleCan(identity.role, "projects")) redirect("/admin?error=forbidden");

  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "all";
  const category = typeof sp.category === "string" ? sp.category : "all";
  const priority = typeof sp.priority === "string" ? sp.priority : "all";
  const assignee = typeof sp.assignee === "string" ? sp.assignee : "all";
  const sort = typeof sp.sort === "string" ? sp.sort : "created_desc";
  const q = typeof sp.q === "string" ? sp.q : "";
  const dateFromStr = typeof sp.dateFrom === "string" ? sp.dateFrom : "";
  const dateToStr = typeof sp.dateTo === "string" ? sp.dateTo : "";
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const dateFrom = dateFromStr ? new Date(`${dateFromStr}T00:00:00`).getTime() : undefined;
  const dateTo = dateToStr ? new Date(`${dateToStr}T23:59:59`).getTime() : undefined;

  const data = await listAdminProjectOrders(identity, {
    status,
    category,
    priority,
    assignee,
    sort,
    q,
    dateFrom: Number.isFinite(dateFrom) ? dateFrom : undefined,
    dateTo: Number.isFinite(dateTo) ? dateTo : undefined,
    page,
    pageSize: 20,
  });

  const staff = listConfiguredStaff();
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  function buildPageHref(targetPage: number): string {
    const params = new URLSearchParams();
    if (status !== "all") params.set("status", status);
    if (category !== "all") params.set("category", category);
    if (priority !== "all") params.set("priority", priority);
    if (assignee !== "all") params.set("assignee", assignee);
    if (sort !== "created_desc") params.set("sort", sort);
    if (q) params.set("q", q);
    if (dateFromStr) params.set("dateFrom", dateFromStr);
    if (dateToStr) params.set("dateTo", dateToStr);
    params.set("page", String(targetPage));
    return `/admin/project-orders?${params.toString()}`;
  }

  return (
    <div className="space-y-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <FolderKanban className="h-5 w-5 text-accent" />
            Project Orders
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.total} pengajuan proyek{" "}
            {identity.role === "developer" ? "yang ditugaskan kepada Anda" : "terdaftar"}.
          </p>
        </div>
        <a href="/admin/export?type=project_orders" className="btn-secondary h-9 text-xs">
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </a>
      </div>

      {/* Filters & Search */}
      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Cari Order ID (AK-...), nama klien, email, atau nama proyek..."
            className="input h-9 !pl-9 text-xs"
          />
        </div>

        <select name="category" defaultValue={category} className="input h-9 text-xs">
          <option value="all">Semua Kategori</option>
          {SERVICE_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>

        <select name="status" defaultValue={status} className="input h-9 text-xs">
          <option value="all">Semua Status</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        <select name="priority" defaultValue={priority} className="input h-9 text-xs">
          <option value="all">Semua Prioritas</option>
          {PRIORITY_LEVELS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>

        {roleCan(identity.role, "projects_manage") && (
          <select name="assignee" defaultValue={assignee} className="input h-9 text-xs">
            <option value="all">Semua Developer</option>
            <option value="unassigned">Belum Ditugaskan</option>
            {staff.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} ({s.role})
              </option>
            ))}
          </select>
        )}

        <select name="sort" defaultValue={sort} className="input h-9 text-xs">
          <option value="created_desc">Urutkan: Terbaru Diajukan</option>
          <option value="deadline_asc">Urutkan: Deadline Terdekat</option>
          <option value="activity_desc">Urutkan: Aktivitas Terbaru</option>
          <option value="budget_desc">Urutkan: Budget Tertinggi</option>
          <option value="created_asc">Urutkan: Terlama Diajukan</option>
        </select>

        <div className="flex gap-2">
          <input
            type="date"
            name="dateFrom"
            defaultValue={dateFromStr}
            title="Dari tanggal"
            className="input h-9 text-xs"
          />
          <input
            type="date"
            name="dateTo"
            defaultValue={dateToStr}
            title="Sampai tanggal"
            className="input h-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-4">
          <button type="submit" className="btn-primary h-9 text-xs">
            Terapkan Filter
          </button>
          <Link href="/admin/project-orders" className="btn-secondary h-9 text-xs">
            Reset
          </Link>
        </div>
      </form>

      {/* Table / List */}
      {data.items.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted-foreground">
          Belum ada order proyek yang cocok dengan filter.
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Order & Proyek</th>
                <th className="px-4 py-3 font-medium">Klien</th>
                <th className="px-4 py-3 font-medium">Kategori & Prioritas</th>
                <th className="px-4 py-3 font-medium">Budget</th>
                <th className="px-4 py-3 font-medium">Deadline</th>
                <th className="px-4 py-3 font-medium">Status & Dev</th>
                <th className="px-4 py-3 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.items.map((o) => (
                <tr key={o.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-accent">
                        #{o.orderNumber}
                      </span>
                      {o.unreadFromClient > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-bold text-accent-foreground">
                          <MessageSquare className="h-2.5 w-2.5" />
                          {o.unreadFromClient}
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/admin/project-orders/${o.id}`}
                      className="mt-0.5 block font-semibold text-foreground hover:text-accent hover:underline"
                    >
                      {o.projectName}
                    </Link>
                    <p className="text-[11px] text-muted-foreground">
                      Diajukan {formatRelativeTimeId(o.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{o.contactName}</p>
                    <p className="text-[11px] text-muted-foreground">{o.contactEmail}</p>
                    {o.contactWhatsapp && (
                      <p className="text-[11px] text-muted-foreground">{o.contactWhatsapp}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    <ServiceCategoryBadge category={o.serviceCategory} />
                    <div>
                      <PriorityBadge priority={o.priority} />
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <p className="font-semibold text-foreground">
                      {o.isBudgetFlexible || o.initialBudgetIdr === null
                        ? "Fleksibel"
                        : formatRupiah(o.initialBudgetIdr)}
                    </p>
                    {o.approvedBudgetIdr !== null && (
                      <p className="text-[11px] text-emerald-400">
                        Deal: {formatRupiah(o.approvedBudgetIdr)}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {o.confirmedDeadlineDate
                      ? new Date(o.confirmedDeadlineDate).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })
                      : o.deadlineDate
                        ? new Date(o.deadlineDate).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : getDeadlinePresetLabel(o.deadlinePreset)}
                  </td>
                  <td className="px-4 py-3 space-y-1">
                    <OrderStatusBadge status={o.status} />
                    <p className="text-[11px] text-muted-foreground">
                      {o.assignedDevelopers.length > 0
                        ? o.assignedDevelopers.join(", ")
                        : "Belum ada dev"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/project-orders/${o.id}`}
                      className="btn-secondary !px-3 !py-1.5 text-xs"
                    >
                      Kelola →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={buildPageHref(page - 1)}
                className="btn-secondary !px-3 !py-1 text-xs"
              >
                Sebelumnya
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildPageHref(page + 1)}
                className="btn-secondary !px-3 !py-1 text-xs"
              >
                Berikutnya
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
