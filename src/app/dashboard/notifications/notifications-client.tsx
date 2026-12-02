"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, Check, CheckCheck } from "lucide-react";
import { formatRelativeTimeId } from "@/lib/project-orders/constants";

interface NotifRow {
  id: string;
  orderId: string | null;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: number | null;
  createdAt: number;
}

function groupBucket(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Hari Ini";
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === yesterday.toDateString()) return "Kemarin";
  return "Sebelumnya";
}

export function NotificationsClient({ initialItems }: { initialItems: NotifRow[] }) {
  const [items, setItems] = useState(initialItems);
  const unread = items.filter((i) => !i.readAt).length;

  async function markRead(id: string) {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, readAt: i.readAt ?? Date.now() } : i)),
    );
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => undefined);
  }

  async function markAll() {
    const now = Date.now();
    setItems((prev) => prev.map((i) => ({ ...i, readAt: i.readAt ?? now })));
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    }).catch(() => undefined);
  }

  const groups = ["Hari Ini", "Kemarin", "Sebelumnya"]
    .map((label) => ({
      label,
      rows: items.filter((i) => groupBucket(i.createdAt) === label),
    }))
    .filter((g) => g.rows.length > 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
            <Bell className="h-5 w-5 text-accent" />
            Pusat Notifikasi
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {unread} notifikasi belum dibaca · Aktivitas proyek, penawaran, dan pesan developer.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button
              type="button"
              onClick={() => void markAll()}
              className="btn-secondary text-xs"
            >
              <CheckCheck className="h-4 w-4" />
              Tandai Semua Dibaca
            </button>
          )}
          <Link href="/dashboard/profile" className="btn-secondary text-xs">
            Pengaturan Channel
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="card p-8 text-center text-sm text-muted-foreground">
          Belum ada notifikasi. Aktivitas pengajuan order dan pesan developer akan muncul di sini.
        </div>
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <section key={g.label} className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {g.label}
              </h2>
              <ul className="card divide-y divide-border">
                {g.rows.map((n) => (
                  <li
                    key={n.id}
                    className={`flex items-start justify-between gap-3 px-4 py-3.5 text-xs ${
                      n.readAt ? "opacity-75" : "bg-accent-soft/20"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.readAt && (
                          <span className="h-2 w-2 rounded-full bg-accent" aria-hidden />
                        )}
                        <p className="font-semibold text-foreground">{n.title}</p>
                        <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          {n.type}
                        </span>
                      </div>
                      {n.body && <p className="mt-1 text-muted-foreground">{n.body}</p>}
                      <p className="mt-1.5 text-[11px] text-muted-foreground/80">
                        {formatRelativeTimeId(n.createdAt)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {n.link && (
                        <Link
                          href={n.link}
                          onClick={() => {
                            if (!n.readAt) void markRead(n.id);
                          }}
                          className="btn-secondary !px-2.5 !py-1 text-xs"
                        >
                          Buka →
                        </Link>
                      )}
                      {!n.readAt && (
                        <button
                          type="button"
                          onClick={() => void markRead(n.id)}
                          title="Tandai dibaca"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
