"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell, Check, CheckCheck } from "lucide-react";
import { formatRelativeTimeId } from "@/lib/project-orders/constants";

interface NotificationItem {
  id: string;
  orderId: string | null;
  type: string;
  title: string;
  body: string;
  link: string | null;
  readAt: number | null;
  createdAt: number;
}

export function NotificationBell({ signedIn }: { signedIn: boolean }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    let active = true;

    async function loadInitial() {
      try {
        setLoading(true);
        const res = await fetch("/api/notifications?limit=12", { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          items: NotificationItem[];
          unreadCount: number;
        };
        if (active) {
          setItems(data.items ?? []);
          setUnreadCount(data.unreadCount ?? 0);
        }
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadInitial();

    // Real-time SSE stream for live notification updates
    const es = new EventSource("/api/notifications/stream");
    es.addEventListener("init", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as { unreadCount?: number };
        if (active && typeof data.unreadCount === "number") {
          setUnreadCount(data.unreadCount);
        }
      } catch {
        // ignore
      }
    });
    es.addEventListener("notification", (ev) => {
      try {
        const notif = JSON.parse((ev as MessageEvent).data) as NotificationItem;
        if (!active) return;
        setItems((prev) => {
          if (prev.some((i) => i.id === notif.id)) return prev;
          return [notif, ...prev].slice(0, 15);
        });
        if (!notif.readAt) {
          setUnreadCount((c) => c + 1);
        }
        if (
          typeof window !== "undefined" &&
          "Notification" in window &&
          Notification.permission === "granted" &&
          document.hidden
        ) {
          const browserNotif = new Notification(notif.title, {
            body: notif.body || undefined,
            icon: "/icon-192.png",
          });
          browserNotif.onclick = () => {
            window.focus();
            if (notif.link) window.location.href = notif.link;
          };
        }
      } catch {
        // ignore
      }
    });

    return () => {
      active = false;
      es.close();
    };
  }, [signedIn]);

  if (!signedIn) return null;

  async function markOne(id: string) {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, readAt: i.readAt ?? Date.now() } : i)),
    );
    setUnreadCount((c) => Math.max(0, c - 1));
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => undefined);
  }

  async function markAll() {
    const now = Date.now();
    setItems((prev) => prev.map((i) => ({ ...i, readAt: i.readAt ?? now })));
    setUnreadCount(0);
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    }).catch(() => undefined);
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifikasi (${unreadCount} belum dibaca)`}
        aria-expanded={open}
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-accent hover:text-accent"
      >
        <Bell className="h-3.5 w-3.5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="card-glow absolute right-0 top-full z-50 mt-2 w-80 max-w-[90vw] overflow-hidden shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
            <span className="text-xs font-semibold">Notifikasi</span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAll()}
                className="inline-flex items-center gap-1 text-[11px] text-accent hover:underline"
              >
                <CheckCheck className="h-3 w-3" />
                Tandai semua dibaca
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-border">
            {loading && items.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-foreground">Memuat notifikasi...</p>
            ) : items.length === 0 ? (
              <p className="p-5 text-center text-xs text-muted-foreground">
                Belum ada notifikasi aktivitas proyek.
              </p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`px-3.5 py-2.5 text-xs transition-colors ${
                    n.readAt ? "opacity-70" : "bg-accent-soft/25"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={n.link || "/dashboard/notifications"}
                      onClick={() => {
                        if (!n.readAt) void markOne(n.id);
                        setOpen(false);
                      }}
                      className="min-w-0 flex-1 hover:text-accent"
                    >
                      <p className="font-medium text-foreground">{n.title}</p>
                      {n.body && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                          {n.body}
                        </p>
                      )}
                      <p className="mt-1 text-[10px] text-muted-foreground/80">
                        {formatRelativeTimeId(n.createdAt)}
                      </p>
                    </Link>
                    {!n.readAt && (
                      <button
                        type="button"
                        onClick={() => void markOne(n.id)}
                        title="Tandai dibaca"
                        className="mt-0.5 rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <Check className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-t border-border bg-muted/30 px-3.5 py-2 text-center">
            <Link
              href="/dashboard/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-medium text-accent hover:underline"
            >
              Lihat Semua Notifikasi →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
