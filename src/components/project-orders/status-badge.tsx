"use client";

import {
  CheckCircle2,
  Clock,
  Compass,
  PlusCircle,
  Rocket,
  Sparkles,
  Wrench,
} from "lucide-react";
import {
  getOrderStatusMeta,
  getPriorityMeta,
  getServiceCategory,
  PAYMENT_STATUS_LABELS,
  QUOTATION_STATUS_LABELS,
  type PaymentStatusId,
  type QuotationStatusId,
  type ServiceCategoryId,
} from "@/lib/project-orders/constants";

export function OrderStatusBadge({ status }: { status: string }) {
  const meta = getOrderStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const meta = getPriorityMeta(priority);
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function QuotationStatusBadge({ status }: { status: string }) {
  const meta =
    QUOTATION_STATUS_LABELS[status as QuotationStatusId] ?? QUOTATION_STATUS_LABELS.sent;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const meta =
    PAYMENT_STATUS_LABELS[status as PaymentStatusId] ?? PAYMENT_STATUS_LABELS.unpaid;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function ServiceCategoryIcon({
  category,
  className = "h-5 w-5",
}: {
  category: ServiceCategoryId | string;
  className?: string;
}) {
  switch (category) {
    case "new_project":
      return <Rocket className={className} aria-hidden />;
    case "fix_project":
      return <Wrench className={className} aria-hidden />;
    case "add_feature":
      return <PlusCircle className={className} aria-hidden />;
    case "consultation":
      return <Compass className={className} aria-hidden />;
    default:
      return <Sparkles className={className} aria-hidden />;
  }
}

export function ServiceCategoryBadge({ category }: { category: string }) {
  const def = getServiceCategory(category);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium text-foreground">
      <ServiceCategoryIcon category={category} className="h-3.5 w-3.5 text-accent" />
      {def?.shortLabel ?? category}
    </span>
  );
}

const LIFECYCLE_MILESTONES = [
  { key: "pending", label: "Diajukan", minOrder: 1 },
  { key: "under_review", label: "Review", minOrder: 2 },
  { key: "quoted", label: "Penawaran", minOrder: 4 },
  { key: "approved", label: "Disetujui", minOrder: 6 },
  { key: "in_progress", label: "Pengerjaan", minOrder: 7 },
  { key: "review", label: "Uji Klien", minOrder: 8 },
  { key: "completed", label: "Selesai", minOrder: 10 },
];

export function OrderProgressIndicator({ status }: { status: string }) {
  const meta = getOrderStatusMeta(status);
  const isCancelled = status === "cancelled";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground">
          Progress Pengerjaan · <span className="text-accent">{meta.label}</span>
        </span>
        <span className="font-mono text-muted-foreground">{meta.progress}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isCancelled ? "bg-rose-500" : "bg-accent"
          }`}
          style={{ width: `${isCancelled ? 100 : meta.progress}%` }}
        />
      </div>
      {!isCancelled && (
        <div className="grid grid-cols-7 gap-1 pt-1">
          {LIFECYCLE_MILESTONES.map((m) => {
            const reached = meta.stepOrder >= m.minOrder;
            return (
              <div key={m.key} className="flex flex-col items-center text-center">
                <div
                  className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] transition-colors ${
                    reached
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-card text-muted-foreground"
                  }`}
                >
                  {reached ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Clock className="h-2.5 w-2.5" />
                  )}
                </div>
                <span
                  className={`mt-1 hidden text-[10px] sm:block ${
                    reached ? "font-medium text-foreground" : "text-muted-foreground"
                  }`}
                >
                  {m.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
      <p className="text-xs text-muted-foreground">{meta.description}</p>
    </div>
  );
}
