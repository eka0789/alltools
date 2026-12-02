"use client";

import { Activity, ArrowRightLeft } from "lucide-react";
import { formatRelativeTimeId, getOrderStatusMeta } from "@/lib/project-orders/constants";

export interface ActivityLogItem {
  id: string;
  eventType: string;
  title: string;
  detail: string;
  actorRole: string;
  actorName: string;
  visibility?: string;
  createdAt: number;
}

export interface StatusHistoryItem {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  actorRole: string;
  actorName: string;
  notes: string;
  createdAt: number;
}

export function ActivityTimeline({ items }: { items: ActivityLogItem[] }) {
  if (items.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">Belum ada aktivitas yang tercatat.</p>
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-border pl-5">
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            className={`absolute -left-[25px] top-1 flex h-2.5 w-2.5 rounded-full border-2 border-background ${
              item.visibility === "internal" ? "bg-amber-400" : "bg-accent"
            }`}
          />
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">
              {item.title}
              {item.visibility === "internal" && (
                <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                  Internal
                </span>
              )}
            </p>
            <span className="text-[11px] text-muted-foreground">
              {formatRelativeTimeId(item.createdAt)}
            </span>
          </div>
          {item.detail && (
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {item.detail}
            </p>
          )}
          <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground/80">
            <Activity className="h-2.5 w-2.5" />
            {item.actorName} ({item.actorRole})
          </p>
        </li>
      ))}
    </ol>
  );
}

export function StatusHistoryList({ items }: { items: StatusHistoryItem[] }) {
  if (items.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">Belum ada riwayat perubahan status.</p>
    );
  }

  return (
    <ul className="space-y-3">
      {items.map((h) => {
        const nextMeta = getOrderStatusMeta(h.newStatus);
        const prevMeta = h.previousStatus ? getOrderStatusMeta(h.previousStatus) : null;
        return (
          <li
            key={h.id}
            className="rounded-lg border border-border bg-background/60 p-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-medium">
                {prevMeta ? (
                  <>
                    <span className="text-muted-foreground">{prevMeta.label}</span>
                    <ArrowRightLeft className="h-3 w-3 text-muted-foreground" />
                  </>
                ) : null}
                <span className="text-accent">{nextMeta.label}</span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                {new Date(h.createdAt).toLocaleString("id-ID", {
                  day: "numeric",
                  month: "short",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            {h.notes && <p className="mt-1 text-muted-foreground">{h.notes}</p>}
            <p className="mt-1 text-[10px] text-muted-foreground/80">
              Oleh {h.actorName} ({h.actorRole})
            </p>
          </li>
        );
      })}
    </ul>
  );
}
