"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCheck,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquare,
  Paperclip,
  RefreshCw,
  Reply,
  Send,
  X,
} from "lucide-react";
import {
  formatBytes,
  getDeadlinePresetLabel,
  getServiceCategory,
  MAX_MESSAGE_ATTACHMENTS,
} from "@/lib/project-orders/constants";
import { formatRupiah } from "@/lib/project-orders/validation";
import { AttachmentUploader, type StagedAttachmentItem } from "./attachment-uploader";
import { OrderStatusBadge } from "./status-badge";

export interface ChatMessageItem {
  id: string;
  conversationId: string;
  orderId: string;
  senderRole: string;
  senderId: string;
  senderName: string;
  body: string;
  replyToMessageId: string | null;
  replyPreview: { id: string; senderName: string; body: string } | null;
  readAt: number | null;
  createdAt: number;
  attachments: {
    id: string;
    originalName: string;
    mimeType: string;
    sizeBytes: number;
    downloadUrl: string;
  }[];
  pending?: boolean;
  failed?: boolean;
}

export interface ChatProjectSidebarInfo {
  orderId: string;
  orderNumber: string;
  projectName: string;
  serviceCategory: string;
  serviceSubcategory: string;
  initialBudgetIdr: number | null;
  isBudgetFlexible: boolean;
  approvedBudgetIdr: number | null;
  deadlinePreset: string;
  deadlineDate: number | null;
  confirmedDeadlineDate: number | null;
  status: string;
  assignedDevelopers: string[];
  detailHref: string;
}

interface LiveChatProps {
  orderId: string;
  viewerRole: "customer" | "staff";
  viewerName: string;
  projectInfo?: ChatProjectSidebarInfo;
  compactHeight?: boolean;
}

function extractSafeLinks(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s<>"{}|\\^`[\]]+/g) ?? [];
  const unique: string[] = [];
  for (const m of matches) {
    try {
      const u = new URL(m);
      if ((u.protocol === "http:" || u.protocol === "https:") && !unique.includes(u.href)) {
        unique.push(u.href);
      }
    } catch {
      // ignore invalid url
    }
    if (unique.length >= 3) break;
  }
  return unique;
}

function formatDayHeading(ts: number): string {
  const d = new Date(ts);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return "Hari Ini";
  const yesterday = new Date(Date.now() - 86_400_000);
  if (d.toDateString() === yesterday.toDateString()) return "Kemarin";
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function buildOptimisticMessage(opts: {
  orderId: string;
  viewerRole: "customer" | "staff";
  viewerName: string;
  bodyText: string;
  replyTarget: string | null;
  replyTo: ChatMessageItem | null;
}): ChatMessageItem {
  const now = Date.now();
  const tempId = `temp-${now}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: tempId,
    conversationId: "",
    orderId: opts.orderId,
    senderRole: opts.viewerRole === "customer" ? "customer" : "admin",
    senderId: "",
    senderName: opts.viewerName,
    body: opts.bodyText,
    replyToMessageId: opts.replyTarget,
    replyPreview: opts.replyTo
      ? {
          id: opts.replyTo.id,
          senderName: opts.replyTo.senderName,
          body: opts.replyTo.body.slice(0, 120),
        }
      : null,
    readAt: null,
    createdAt: now,
    attachments: [],
    pending: true,
    failed: false,
  };
}

export function LiveChat({
  orderId,
  viewerRole,
  viewerName,
  projectInfo,
  compactHeight = false,
}: LiveChatProps) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessageItem | null>(null);
  const [showAttach, setShowAttach] = useState(false);
  const [stagedUploads, setStagedUploads] = useState<StagedAttachmentItem[]>([]);
  const [typers, setTypers] = useState<{ name: string; role: string }[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<{ name: string; role: string }[]>([]);
  const [connected, setConnected] = useState(false);
  const [mobileTab, setMobileTab] = useState<"chat" | "detail">("chat");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSentRef = useRef<boolean>(false);

  const viewQuery = viewerRole === "staff" ? "?view=staff" : "";

  const markRead = useCallback(async () => {
    try {
      await fetch(`/api/project-orders/${encodeURIComponent(orderId)}/messages/read${viewQuery}`, {
        method: "POST",
      });
    } catch {
      // ignore
    }
  }, [orderId, viewQuery]);

  const loadMessages = useCallback(async (showSpinner = true) => {
    if (showSpinner) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await fetch(
        `/api/project-orders/${encodeURIComponent(orderId)}/messages${viewQuery}`,
        { cache: "no-store" },
      );
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Gagal memuat riwayat percakapan.");
      }
      const data = (await res.json()) as {
        messages: ChatMessageItem[];
        hasMore: boolean;
      };
      setMessages(data.messages);
      setHasMore(data.hasMore);
      void markRead();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat percakapan.");
    } finally {
      setLoading(false);
    }
  }, [orderId, viewQuery, markRead]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadMessages(false);
    }, 0);
    return () => clearTimeout(timer);
  }, [loadMessages]);

  // Auto-scroll when messages arrive
  useEffect(() => {
    if (!loading) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [messages.length, loading]);

  // SSE subscription + clean unmount teardown
  useEffect(() => {
    const afterParam = messages.length > 0 ? messages[messages.length - 1].createdAt : Date.now();
    const qs = new URLSearchParams();
    if (viewerRole === "staff") qs.set("view", "staff");
    qs.set("after", String(afterParam));

    const es = new EventSource(
      `/api/project-orders/${encodeURIComponent(orderId)}/stream?${qs.toString()}`,
    );

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);

    es.addEventListener("init", (ev) => {
      setConnected(true);
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          online?: { name: string; role: string }[];
          typers?: { name: string; role: string }[];
        };
        if (data.online) setOnlineUsers(data.online);
        if (data.typers) setTypers(data.typers);
      } catch {
        // ignore
      }
    });

    es.addEventListener("message", (ev) => {
      try {
        const incoming = JSON.parse((ev as MessageEvent).data) as ChatMessageItem;
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });
        const isFromOther =
          viewerRole === "customer"
            ? incoming.senderRole !== "customer"
            : incoming.senderRole === "customer";
        if (isFromOther) {
          void markRead();
        }
      } catch {
        // ignore
      }
    });

    es.addEventListener("read", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          readerRole: "customer" | "staff";
          readAt: number;
        };
        setMessages((prev) =>
          prev.map((m) => {
            if (m.readAt) return m;
            if (data.readerRole === "customer" && m.senderRole !== "customer") {
              return { ...m, readAt: data.readAt };
            }
            if (data.readerRole === "staff" && m.senderRole === "customer") {
              return { ...m, readAt: data.readAt };
            }
            return m;
          }),
        );
      } catch {
        // ignore
      }
    });

    es.addEventListener("typing", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          typers: { name: string; role: string }[];
        };
        setTypers(data.typers ?? []);
      } catch {
        // ignore
      }
    });

    es.addEventListener("presence", (ev) => {
      try {
        const data = JSON.parse((ev as MessageEvent).data) as {
          online: { name: string; role: string }[];
        };
        setOnlineUsers(data.online ?? []);
      } catch {
        // ignore
      }
    });

    return () => {
      es.close();
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
    // Intentionally subscribe once per orderId/viewerRole; incremental DB sync handles catch-up
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId, viewerRole, markRead]);

  async function loadOlderMessages() {
    if (!hasMore || loadingMore || messages.length === 0) return;
    setLoadingMore(true);
    try {
      const oldest = messages[0].createdAt;
      const sep = viewQuery ? "&" : "?";
      const res = await fetch(
        `/api/project-orders/${encodeURIComponent(orderId)}/messages${viewQuery}${sep}before=${oldest}&limit=30`,
        { cache: "no-store" },
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        messages: ChatMessageItem[];
        hasMore: boolean;
      };
      setHasMore(data.hasMore);
      setMessages((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        const uniqueOlder = data.messages.filter((m) => !ids.has(m.id));
        return [...uniqueOlder, ...prev];
      });
    } finally {
      setLoadingMore(false);
    }
  }

  function sendTypingSignal(isTyping: boolean) {
    if (lastTypingSentRef.current === isTyping) return;
    lastTypingSentRef.current = isTyping;
    void fetch(`/api/project-orders/${encodeURIComponent(orderId)}/typing${viewQuery}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ typing: isTyping }),
    }).catch(() => undefined);
  }

  function handleTextChange(val: string) {
    setText(val);
    if (val.trim().length > 0) {
      sendTypingSignal(true);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => sendTypingSignal(false), 3000);
    } else {
      sendTypingSignal(false);
    }
  }

  async function handleSend(retryItem?: ChatMessageItem) {
    const bodyText = retryItem ? retryItem.body : text.trim();
    const attachmentsToSend = retryItem ? [] : stagedUploads;
    const replyTarget = retryItem ? retryItem.replyToMessageId : replyTo?.id ?? null;

    if (!bodyText && attachmentsToSend.length === 0) return;

    const optimistic = retryItem
      ? retryItem
      : buildOptimisticMessage({
          orderId,
          viewerRole,
          viewerName,
          bodyText,
          replyTarget,
          replyTo,
        });
    const tempId = optimistic.id;

    if (retryItem) {
      setMessages((prev) =>
        prev.map((m) => (m.id === retryItem.id ? { ...m, pending: true, failed: false } : m)),
      );
    } else {
      setMessages((prev) => [...prev, optimistic]);
      setText("");
      setReplyTo(null);
      setStagedUploads([]);
      setShowAttach(false);
      sendTypingSignal(false);
    }

    setSending(true);
    try {
      const res = await fetch(
        `/api/project-orders/${encodeURIComponent(orderId)}/messages${viewQuery}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            body: bodyText,
            replyToMessageId: replyTarget,
            stagedUploads: attachmentsToSend.map((u) => ({
              id: u.id,
              uploadToken: u.uploadToken,
            })),
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal mengirim pesan.");
      }
      const saved = data.message as ChatMessageItem;
      setMessages((prev) => {
        // Replace optimistic item or deduplicate if SSE arrived first
        const withoutTemp = prev.filter((m) => m.id !== tempId);
        if (withoutTemp.some((m) => m.id === saved.id)) return withoutTemp;
        return [...withoutTemp, saved];
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, pending: false, failed: true } : m)),
      );
    } finally {
      setSending(false);
    }
  }

  const counterpartOnline = useMemo(
    () =>
      onlineUsers.some((u) =>
        viewerRole === "customer" ? u.role !== "customer" : u.role === "customer",
      ),
    [onlineUsers, viewerRole],
  );

  const counterpartTyping = useMemo(
    () =>
      typers.filter((t) =>
        viewerRole === "customer" ? t.role !== "customer" : t.role === "customer",
      ),
    [typers, viewerRole],
  );

  const chatBody = (
    <div
      className={`card-glow flex flex-col overflow-hidden ${
        compactHeight ? "h-[520px]" : "h-[calc(100vh-13rem)] min-h-[520px]"
      }`}
    >
      {/* Chat Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border bg-card/80 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
            <MessageSquare className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-semibold">
                {viewerRole === "customer" ? "Tim AktifKoding" : "Diskusi dengan Klien"}
              </p>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                  counterpartOnline
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    counterpartOnline ? "bg-emerald-400" : "bg-zinc-500"
                  }`}
                />
                {counterpartOnline ? "Online" : "Offline"}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {counterpartTyping.length > 0
                ? `${counterpartTyping.map((t) => t.name).join(", ")} sedang mengetik...`
                : connected
                  ? "Terhubung real-time · Riwayat tersimpan aman"
                  : "Menyambungkan ulang..."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadMessages()}
          title="Muat ulang pesan"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Messages Viewport */}
      <div className="chat-scroll flex-1 space-y-3 overflow-y-auto p-4">
        {hasMore && (
          <div className="text-center">
            <button
              type="button"
              onClick={() => void loadOlderMessages()}
              disabled={loadingMore}
              className="btn-secondary !px-3 !py-1 text-xs"
            >
              {loadingMore && <Loader2 className="h-3 w-3 animate-spin" />}
              Muat pesan sebelumnya
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-3 py-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-14 animate-pulse rounded-xl bg-muted/60" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-2 py-10 text-center text-xs text-rose-300">
            <AlertCircle className="h-6 w-6" />
            <p>{error}</p>
            <button
              type="button"
              onClick={() => void loadMessages()}
              className="btn-secondary text-xs"
            >
              Coba Lagi
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="py-12 text-center text-xs text-muted-foreground">
            Belum ada pesan. Mulai diskusi kebutuhan proyek Anda di sini.
          </div>
        ) : (
          messages.map((msg, idx) => {
            const prev = idx > 0 ? messages[idx - 1] : null;
            const showDate =
              !prev ||
              new Date(prev.createdAt).toDateString() !== new Date(msg.createdAt).toDateString();

            if (msg.senderRole === "system") {
              return (
                <Fragment key={msg.id}>
                  {showDate && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full border border-border bg-muted/60 px-3 py-0.5 text-[10px] text-muted-foreground">
                        {formatDayHeading(msg.createdAt)}
                      </span>
                    </div>
                  )}
                  <div className="mx-auto max-w-lg rounded-xl border border-accent/25 bg-accent-soft/30 px-4 py-2.5 text-center text-xs leading-relaxed text-muted-foreground">
                    {msg.body}
                  </div>
                </Fragment>
              );
            }

            const isOwn =
              viewerRole === "customer"
                ? msg.senderRole === "customer"
                : msg.senderRole !== "customer";

            const grouped =
              Boolean(prev) &&
              !showDate &&
              prev!.senderRole === msg.senderRole &&
              prev!.senderName === msg.senderName &&
              msg.createdAt - prev!.createdAt < 3 * 60 * 1000;

            const safeLinks = extractSafeLinks(msg.body);

            return (
              <Fragment key={msg.id}>
                {showDate && (
                  <div className="my-2 flex justify-center">
                    <span className="rounded-full border border-border bg-muted/60 px-3 py-0.5 text-[10px] text-muted-foreground">
                      {formatDayHeading(msg.createdAt)}
                    </span>
                  </div>
                )}

                <div
                  className={`group flex flex-col ${isOwn ? "items-end" : "items-start"} ${
                    grouped ? "!mt-1" : "mt-3"
                  }`}
                >
                  {!grouped && (
                    <span className="mb-1 px-1 text-[11px] font-medium text-muted-foreground">
                      {msg.senderName}
                      {msg.senderRole !== "customer" && (
                        <span className="ml-1.5 rounded bg-accent/15 px-1.5 py-0.5 text-[9px] uppercase text-accent">
                          {msg.senderRole}
                        </span>
                      )}
                    </span>
                  )}

                  <div className="flex max-w-[85%] items-end gap-1.5 sm:max-w-[75%]">
                    {isOwn && (
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        title="Balas pesan"
                        className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"
                      >
                        <Reply className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        isOwn
                          ? "rounded-br-sm bg-accent text-accent-foreground"
                          : "rounded-bl-sm border border-border bg-muted/70 text-foreground"
                      } ${msg.pending ? "opacity-70" : ""}`}
                    >
                      {msg.replyPreview && (
                        <div
                          className={`mb-2 rounded-lg border-l-2 px-2.5 py-1.5 text-[11px] ${
                            isOwn
                              ? "border-white/50 bg-black/20 text-white/90"
                              : "border-accent bg-background/60 text-muted-foreground"
                          }`}
                        >
                          <p className="font-semibold">{msg.replyPreview.senderName}</p>
                          <p className="line-clamp-1">{msg.replyPreview.body}</p>
                        </div>
                      )}

                      {msg.body && <p className="whitespace-pre-wrap break-words">{msg.body}</p>}

                      {safeLinks.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {safeLinks.map((u) => (
                            <a
                              key={u}
                              href={u}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] underline-offset-2 hover:underline ${
                                isOwn ? "bg-black/20 text-white" : "bg-background/80 text-accent"
                              }`}
                            >
                              <ExternalLink className="h-3 w-3 shrink-0" />
                              <span className="truncate">{u}</span>
                            </a>
                          ))}
                        </div>
                      )}

                      {msg.attachments.length > 0 && (
                        <div className="mt-2 space-y-2">
                          {msg.attachments.map((att) => {
                            const isImg = att.mimeType.startsWith("image/");
                            return isImg ? (
                              <div key={att.id} className="space-y-1">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={att.downloadUrl}
                                  alt={att.originalName}
                                  loading="lazy"
                                  decoding="async"
                                  onClick={() => setLightboxUrl(att.downloadUrl)}
                                  className="max-h-52 cursor-pointer rounded-lg border border-white/10 object-cover"
                                />
                                <a
                                  href={`${att.downloadUrl}&disposition=attachment`}
                                  className="inline-flex items-center gap-1 text-[10px] underline"
                                >
                                  Unduh {att.originalName} ({formatBytes(att.sizeBytes)})
                                </a>
                              </div>
                            ) : (
                              <a
                                key={att.id}
                                href={`${att.downloadUrl}&disposition=attachment`}
                                className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] ${
                                  isOwn
                                    ? "border-white/20 bg-black/20 text-white"
                                    : "border-border bg-background text-foreground"
                                }`}
                              >
                                <FileText className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate font-medium">{att.originalName}</span>
                                <span className="shrink-0 opacity-75">
                                  ({formatBytes(att.sizeBytes)})
                                </span>
                              </a>
                            );
                          })}
                        </div>
                      )}

                      <div
                        className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                          isOwn ? "text-white/75" : "text-muted-foreground"
                        }`}
                      >
                        <span>
                          {new Date(msg.createdAt).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {isOwn &&
                          (msg.pending ? (
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          ) : msg.readAt ? (
                            <CheckCheck className="h-3 w-3" />
                          ) : (
                            <Check className="h-3 w-3" />
                          ))}
                      </div>
                    </div>

                    {!isOwn && (
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        title="Balas pesan"
                        className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"
                      >
                        <Reply className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {msg.failed && (
                    <button
                      type="button"
                      onClick={() => void handleSend(msg)}
                      className="mt-1 text-[11px] text-rose-400 hover:underline"
                    >
                      Gagal terkirim · Klik untuk coba lagi
                    </button>
                  )}
                </div>
              </Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-border bg-card/90 p-3">
        {replyTo && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded-lg border border-accent/30 bg-accent-soft/40 px-3 py-1.5 text-xs">
            <div className="min-w-0">
              <p className="font-semibold text-accent">Membalas {replyTo.senderName}</p>
              <p className="truncate text-muted-foreground">{replyTo.body || "[Lampiran]"}</p>
            </div>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {showAttach && (
          <div className="mb-3">
            <AttachmentUploader
              items={stagedUploads}
              onChange={setStagedUploads}
              maxFiles={MAX_MESSAGE_ATTACHMENTS}
              scope="message"
              allowCategorySelect={false}
              compact
            />
          </div>
        )}

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setShowAttach((v) => !v)}
            title="Lampirkan file atau gambar"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              showAttach || stagedUploads.length > 0
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-background text-muted-foreground hover:text-foreground"
            }`}
          >
            <Paperclip className="h-4 w-4" />
          </button>

          <textarea
            rows={1}
            value={text}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="Tulis pesan untuk diskusi proyek... (Enter untuk kirim)"
            className="input max-h-32 min-h-[40px] flex-1 resize-y py-2 text-xs"
          />

          <button
            type="button"
            disabled={sending || (!text.trim() && stagedUploads.length === 0)}
            onClick={() => void handleSend()}
            className="btn-primary h-10 shrink-0 !px-4 disabled:opacity-40"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </div>
      </div>

      {/* Image Lightbox */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Preview lampiran"
            loading="eager"
            decoding="async"
            className="max-h-[90vh] max-w-[90vw] rounded-xl border border-border object-contain"
          />
        </div>
      )}
    </div>
  );

  if (!projectInfo) return chatBody;

  const sidebarPanel = (
    <aside className="card space-y-4 p-5 text-xs">
      <div className="border-b border-border pb-3">
        <p className="font-mono text-[11px] text-accent">#{projectInfo.orderNumber}</p>
        <h3 className="mt-1 text-base font-semibold text-foreground">
          {projectInfo.projectName}
        </h3>
        <div className="mt-2">
          <OrderStatusBadge status={projectInfo.status} />
        </div>
      </div>

      <dl className="space-y-3">
        <div>
          <dt className="text-muted-foreground">Jenis Layanan</dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {getServiceCategory(projectInfo.serviceCategory)?.label ?? projectInfo.serviceCategory}
            {projectInfo.serviceSubcategory ? ` · ${projectInfo.serviceSubcategory}` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Budget Awal Diajukan</dt>
          <dd className="mt-0.5 font-mono font-semibold text-foreground">
            {projectInfo.isBudgetFlexible || projectInfo.initialBudgetIdr === null
              ? "Fleksibel"
              : formatRupiah(projectInfo.initialBudgetIdr)}
          </dd>
        </div>
        {projectInfo.approvedBudgetIdr !== null && (
          <div>
            <dt className="text-muted-foreground">Budget Disetujui</dt>
            <dd className="mt-0.5 font-mono font-semibold text-emerald-400">
              {formatRupiah(projectInfo.approvedBudgetIdr)}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-muted-foreground">Target Deadline</dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {projectInfo.confirmedDeadlineDate
              ? new Date(projectInfo.confirmedDeadlineDate).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : projectInfo.deadlineDate
                ? new Date(projectInfo.deadlineDate).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })
                : getDeadlinePresetLabel(projectInfo.deadlinePreset)}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Developer yang Menangani</dt>
          <dd className="mt-0.5 font-medium text-foreground">
            {projectInfo.assignedDevelopers.length > 0
              ? projectInfo.assignedDevelopers.join(", ")
              : "Tim AktifKoding (Menunggu Penugasan)"}
          </dd>
        </div>
      </dl>

      <div className="border-t border-border pt-3">
        <Link href={projectInfo.detailHref} className="btn-secondary w-full text-xs">
          Lihat Detail Lengkap Proyek
        </Link>
      </div>
    </aside>
  );

  return (
    <div className="space-y-4">
      {/* Mobile tab switcher */}
      <div className="grid grid-cols-2 gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("chat")}
          className={`rounded-xl border py-2 text-xs font-semibold ${
            mobileTab === "chat"
              ? "border-accent bg-accent-soft text-accent"
              : "border-border bg-card text-muted-foreground"
          }`}
        >
          Live Chat
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("detail")}
          className={`rounded-xl border py-2 text-xs font-semibold ${
            mobileTab === "detail"
              ? "border-accent bg-accent-soft text-accent"
              : "border-border bg-card text-muted-foreground"
          }`}
        >
          Detail Proyek
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className={`lg:col-span-8 ${mobileTab === "chat" ? "block" : "hidden lg:block"}`}>
          {chatBody}
        </div>
        <div className={`lg:col-span-4 ${mobileTab === "detail" ? "block" : "hidden lg:block"}`}>
          {sidebarPanel}
        </div>
      </div>
    </div>
  );
}
