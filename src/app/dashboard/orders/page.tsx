import Link from "next/link";
import { redirect } from "next/navigation";
import { MessageSquare, PlusCircle, Search } from "lucide-react";
import { getSessionUser } from "@/lib/auth";
import { formatRelativeTimeId } from "@/lib/project-orders/constants";
import { listClientOrders } from "@/lib/project-orders/service";
import { formatRupiah } from "@/lib/project-orders/validation";
import {
  OrderStatusBadge,
  PriorityBadge,
  ServiceCategoryBadge,
} from "@/components/project-orders/status-badge";

export const dynamic = "force-dynamic";

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "reviewed", label: "Reviewed" },
  { id: "quoted", label: "Quoted" },
  { id: "approved", label: "Approved" },
  { id: "in_progress", label: "In Progress" },
  { id: "revision", label: "Revision" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

export default async function ClientOrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/dashboard/orders");

  const sp = await searchParams;
  const status = typeof sp.status === "string" ? sp.status : "all";
  const q = typeof sp.q === "string" ? sp.q : "";
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const data = await listClientOrders(user.id, { status, q, page, pageSize: 12 });
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daftar Order Proyek</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.total} total order pengajuan layanan Anda.
          </p>
        </div>
        <Link href="/order/new" className="btn-primary text-xs">
          <PlusCircle className="h-4 w-4" />
          Order Baru
        </Link>
      </div>

      {/* Filters */}
      <div className="card space-y-3 p-4">
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="status" value={status} />
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Cari nomor order (AK-...) atau nama proyek..."
              className="input h-9 !pl-9 text-xs"
            />
          </div>
          <button type="submit" className="btn-secondary h-9 text-xs">
            Cari
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => {
            const active = status === f.id;
            const qs = new URLSearchParams();
            if (f.id !== "all") qs.set("status", f.id);
            if (q) qs.set("q", q);
            return (
              <Link
                key={f.id}
                href={`/dashboard/orders${qs.toString() ? `?${qs.toString()}` : ""}`}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Orders List */}
      {data.items.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-sm font-medium">Tidak ada order pada filter ini.</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Ubah filter status atau ajukan kebutuhan proyek baru.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {data.items.map((o) => (
            <div
              key={o.id}
              className="card flex flex-col justify-between gap-4 p-4 transition-colors hover:border-accent/50 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-accent">
                    #{o.orderNumber}
                  </span>
                  <Link
                    href={`/dashboard/orders/${o.id}`}
                    className="truncate text-base font-semibold text-foreground hover:text-accent hover:underline"
                  >
                    {o.projectName}
                  </Link>
                  {o.unreadMessages > 0 && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
                      {o.unreadMessages} belum dibaca
                    </span>
                  )}
                </div>
                <p className="line-clamp-1 text-xs text-muted-foreground">
                  {o.shortDescription}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <ServiceCategoryBadge category={o.serviceCategory} />
                  <PriorityBadge priority={o.priority} />
                  <span className="text-muted-foreground">
                    Budget:{" "}
                    <strong className="font-mono text-foreground">
                      {o.approvedBudgetIdr !== null
                        ? formatRupiah(o.approvedBudgetIdr)
                        : o.isBudgetFlexible || o.initialBudgetIdr === null
                          ? "Fleksibel"
                          : formatRupiah(o.initialBudgetIdr)}
                    </strong>
                  </span>
                  <span className="text-muted-foreground">
                    · Diajukan{" "}
                    {new Date(o.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                  <span className="text-muted-foreground">
                    · Aktivitas {formatRelativeTimeId(o.lastActivityAt)}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <OrderStatusBadge status={o.status} />
                <Link
                  href={`/dashboard/orders/${o.id}/chat`}
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Live Chat
                </Link>
                <Link
                  href={`/dashboard/orders/${o.id}`}
                  className="btn-primary !px-3 !py-1.5 text-xs"
                >
                  Detail
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={`/dashboard/orders?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}&page=${page - 1}`}
                className="btn-secondary !px-3 !py-1 text-xs"
              >
                Sebelumnya
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/dashboard/orders?status=${encodeURIComponent(status)}&q=${encodeURIComponent(q)}&page=${page + 1}`}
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
