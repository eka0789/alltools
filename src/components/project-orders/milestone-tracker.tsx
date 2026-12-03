"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  ListChecks,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { ProjectMilestone } from "@/db/schema";

interface MilestoneTrackerProps {
  orderId: string;
  milestones: ProjectMilestone[];
  revisionsUsed: number;
  revisionLimit: number;
  isCustomer: boolean;
  canManage?: boolean;
}

const STATUS_META: Record<string, { label: string; cls: string }> = {
  pending: { label: "Menunggu", cls: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400" },
  in_progress: { label: "Dikerjakan", cls: "border-sky-500/30 bg-sky-500/10 text-sky-400" },
  delivered: { label: "Siap Ditinjau", cls: "border-violet-500/30 bg-violet-500/10 text-violet-400" },
  approved: { label: "Disetujui", cls: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" },
  revision_requested: {
    label: "Perlu Revisi",
    cls: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  },
};

export function MilestoneTracker({
  orderId,
  milestones,
  revisionsUsed,
  revisionLimit,
  isCustomer,
  canManage = false,
}: MilestoneTrackerProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stagingUrl, setStagingUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [revisionNoteFor, setRevisionNoteFor] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const avgProgress =
    milestones.length > 0
      ? Math.round(
          milestones.reduce((acc, m) => acc + m.progressPercent, 0) / milestones.length,
        )
      : 0;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/project-orders/${encodeURIComponent(orderId)}/milestones`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, stagingUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menambah milestone.");
        return;
      }
      setTitle("");
      setDescription("");
      setStagingUrl("");
      router.refresh();
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setCreating(false);
    }
  }

  async function handleAdminUpdate(milestoneId: string, status: string) {
    setBusyId(milestoneId);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/project-orders/${encodeURIComponent(orderId)}/milestones/${encodeURIComponent(milestoneId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            status,
            progressPercent:
              status === "approved" || status === "delivered"
                ? 100
                : status === "in_progress"
                  ? 50
                  : 0,
          }),
        },
      );
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Gagal memperbarui milestone.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(milestoneId: string) {
    setBusyId(milestoneId);
    try {
      await fetch(
        `/api/admin/project-orders/${encodeURIComponent(orderId)}/milestones/${encodeURIComponent(milestoneId)}`,
        { method: "DELETE" },
      );
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCustomerRespond(
    milestoneId: string,
    action: "approve" | "request_revision",
  ) {
    setBusyId(milestoneId);
    setError(null);
    try {
      const res = await fetch(
        `/api/project-orders/${encodeURIComponent(orderId)}/milestones/${encodeURIComponent(milestoneId)}/respond`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, note: noteText.trim() }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal mengirim respons milestone.");
        return;
      }
      setRevisionNoteFor(null);
      setNoteText("");
      router.refresh();
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setBusyId(null);
    }
  }

  if (isCustomer && milestones.length === 0) {
    return null;
  }

  return (
    <section id="milestones" className="card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ListChecks className="h-4 w-4 text-accent" />
            Milestone, Deliverable &amp; Kuota Revisi
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Kuota revisi terpakai:{" "}
            <strong className="font-mono text-foreground">
              {revisionsUsed}/{revisionLimit}
            </strong>
          </p>
        </div>
        {milestones.length > 0 && (
          <span className="font-mono text-xs font-semibold text-accent">
            Progress {avgProgress}%
          </span>
        )}
      </div>

      {milestones.length > 0 && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${avgProgress}%` }}
          />
        </div>
      )}

      {error && <p className="text-xs text-rose-400">{error}</p>}

      {milestones.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Belum ada milestone. Tambahkan tahapan deliverable agar klien dapat memantau progres dan
          melakukan approval.
        </p>
      ) : (
        <ul className="space-y-3">
          {milestones.map((m, idx) => {
            const meta = STATUS_META[m.status] ?? STATUS_META.pending;
            const isBusy = busyId === m.id;
            return (
              <li
                key={m.id}
                className="rounded-xl border border-border bg-background/60 p-4 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-muted-foreground">
                        #{idx + 1}
                      </span>
                      <p className="text-sm font-semibold text-foreground">{m.title}</p>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.cls}`}>
                        {meta.label}
                      </span>
                    </div>
                    {m.description && (
                      <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                        {m.description}
                      </p>
                    )}
                    {m.deliverableNotes && (
                      <p className="mt-2 whitespace-pre-wrap rounded-lg border border-border bg-card p-2.5 text-[11px] text-foreground">
                        {m.deliverableNotes}
                      </p>
                    )}
                  </div>

                  {m.stagingUrl && (
                    <a
                      href={m.stagingUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary !px-2.5 !py-1 text-[11px]"
                    >
                      Preview Staging
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {/* Customer actions */}
                {isCustomer && m.status === "delivered" && (
                  <div className="mt-3 border-t border-border pt-3">
                    {revisionNoteFor === m.id ? (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="Jelaskan detail revisi yang diinginkan..."
                          className="input w-full text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleCustomerRespond(m.id, "request_revision")}
                            className="btn-primary !px-3 !py-1.5 text-xs"
                          >
                            {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                            Kirim Permintaan Revisi
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRevisionNoteFor(null);
                              setNoteText("");
                            }}
                            className="btn-secondary !px-3 !py-1.5 text-xs"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCustomerRespond(m.id, "approve")}
                          className="btn-primary !px-3 !py-1.5 text-xs"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          Setujui Deliverable
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || revisionsUsed >= revisionLimit}
                          onClick={() => setRevisionNoteFor(m.id)}
                          className="btn-secondary !px-3 !py-1.5 text-xs disabled:opacity-50"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Minta Revisi ({Math.max(0, revisionLimit - revisionsUsed)} sisa)
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Staff actions */}
                {!isCustomer && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(["pending", "in_progress", "delivered", "approved"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={isBusy || m.status === st}
                          onClick={() => void handleAdminUpdate(m.id, st)}
                          className={`rounded-md border px-2 py-1 text-[11px] transition-colors ${
                            m.status === st
                              ? "border-accent bg-accent-soft font-semibold text-accent"
                              : "border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {STATUS_META[st].label}
                        </button>
                      ))}
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(m.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:underline"
                      >
                        <Trash2 className="h-3 w-3" />
                        Hapus
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {!isCustomer && (
        <form onSubmit={(e) => void handleCreate(e)} className="space-y-3 border-t border-border pt-4">
          <p className="text-xs font-semibold">Tambah Milestone Baru</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Phase 1 — UI/UX & Database"
              className="input text-xs"
            />
            <input
              type="url"
              value={stagingUrl}
              onChange={(e) => setStagingUrl(e.target.value)}
              placeholder="URL Preview Staging (opsional, https://...)"
              className="input text-xs"
            />
          </div>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi deliverable pada tahap ini..."
            className="input w-full text-xs"
          />
          <button type="submit" disabled={creating} className="btn-secondary text-xs">
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Tambah Milestone
          </button>
        </form>
      )}
    </section>
  );
}
