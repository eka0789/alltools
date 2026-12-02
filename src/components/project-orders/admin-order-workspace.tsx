"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  FilePlus2,
  Loader2,
  Lock,
  Plus,
  Trash2,
  UserCheck,
  UserMinus,
} from "lucide-react";
import { ORDER_STATUSES } from "@/lib/project-orders/constants";
import { formatRupiah } from "@/lib/project-orders/validation";
import { LiveChat } from "./live-chat";

interface StaffOption {
  name: string;
  role: string;
}

interface AdminOrderWorkspaceProps {
  orderId: string;
  currentStatus: string;
  confirmedDeadlineDate: number | null;
  initialInternalNotes: string;
  activeAssignments: { id: string; developerName: string; developerRole: string }[];
  staffOptions: StaffOption[];
  canManage: boolean;
  canUpdateStatus: boolean;
  viewerName: string;
}

export function AdminOrderWorkspace({
  orderId,
  currentStatus,
  confirmedDeadlineDate,
  initialInternalNotes,
  activeAssignments,
  staffOptions,
  canManage,
  canUpdateStatus,
  viewerName,
}: AdminOrderWorkspaceProps) {
  const router = useRouter();

  // Status state
  const [status, setStatus] = useState(currentStatus);
  const [statusNote, setStatusNote] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);

  // Deadline state
  const [deadlineStr, setDeadlineStr] = useState(
    confirmedDeadlineDate
      ? new Date(confirmedDeadlineDate).toISOString().split("T")[0]
      : "",
  );
  const [deadlineNote, setDeadlineNote] = useState("");
  const [savingDeadline, setSavingDeadline] = useState(false);

  // Assignment state
  const [devName, setDevName] = useState(staffOptions[0]?.name ?? "");
  const [customDevName, setCustomDevName] = useState("");
  const [assignNotes, setAssignNotes] = useState("");
  const [savingAssign, setSavingAssign] = useState(false);

  // Internal notes state
  const [internalNotes, setInternalNotes] = useState(initialInternalNotes);
  const [savingNotes, setSavingNotes] = useState(false);

  // Quotation builder state
  const [qItems, setQItems] = useState<
    { title: string; description: string; amountStr: string }[]
  >([{ title: "Analisis & Implementasi Utama", description: "", amountStr: "50000" }]);
  const [estimatedDuration, setEstimatedDuration] = useState("3–5 hari kerja");
  const [scopeOfWork, setScopeOfWork] = useState("");
  const [deliverables, setDeliverables] = useState("");
  const [revisionCount, setRevisionCount] = useState(2);
  const [paymentTerms, setPaymentTerms] = useState("DP 50% di awal, 50% setelah selesai.");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [savingQuotation, setSavingQuotation] = useState(false);

  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const quotationTotal = qItems.reduce((sum, item) => {
    const n = Number.parseInt(item.amountStr.replace(/[^\d]/g, ""), 10) || 0;
    return sum + n;
  }, 0);

  async function saveStatus() {
    setSavingStatus(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/project-orders/${encodeURIComponent(orderId)}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, notes: statusNote.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui status.");
      setStatusNote("");
      setFeedback({ ok: true, msg: "Status order berhasil diperbarui & notifikasi dikirim." });
      router.refresh();
    } catch (err) {
      setFeedback({ ok: false, msg: err instanceof Error ? err.message : "Terjadi kesalahan." });
    } finally {
      setSavingStatus(false);
    }
  }

  async function saveDeadline() {
    setSavingDeadline(true);
    setFeedback(null);
    try {
      const ts = deadlineStr ? new Date(`${deadlineStr}T17:00:00`).getTime() : null;
      const res = await fetch(
        `/api/admin/project-orders/${encodeURIComponent(orderId)}/deadline`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deadlineDate: ts, notes: deadlineNote.trim() }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memperbarui deadline.");
      setDeadlineNote("");
      setFeedback({ ok: true, msg: "Deadline proyek diperbarui." });
      router.refresh();
    } catch (err) {
      setFeedback({ ok: false, msg: err instanceof Error ? err.message : "Terjadi kesalahan." });
    } finally {
      setSavingDeadline(false);
    }
  }

  async function handleAssign() {
    const chosen = (customDevName.trim() || devName.trim());
    if (!chosen) return;
    setSavingAssign(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/project-orders/${encodeURIComponent(orderId)}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          developerName: chosen,
          developerRole: "developer",
          notes: assignNotes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menugaskan developer.");
      setCustomDevName("");
      setAssignNotes("");
      setFeedback({ ok: true, msg: `${chosen} berhasil ditugaskan ke proyek ini.` });
      router.refresh();
    } catch (err) {
      setFeedback({ ok: false, msg: err instanceof Error ? err.message : "Terjadi kesalahan." });
    } finally {
      setSavingAssign(false);
    }
  }

  async function handleUnassign(name: string) {
    setFeedback(null);
    const res = await fetch(
      `/api/admin/project-orders/${encodeURIComponent(orderId)}/assign?developerName=${encodeURIComponent(name)}`,
      { method: "DELETE" },
    );
    if (res.ok) {
      setFeedback({ ok: true, msg: `Penugasan ${name} dilepas.` });
      router.refresh();
    }
  }

  async function saveNotes() {
    setSavingNotes(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/project-orders/${encodeURIComponent(orderId)}/notes`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ internalNotes }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan catatan internal.");
      setFeedback({ ok: true, msg: "Catatan internal tersimpan." });
      router.refresh();
    } catch (err) {
      setFeedback({ ok: false, msg: err instanceof Error ? err.message : "Terjadi kesalahan." });
    } finally {
      setSavingNotes(false);
    }
  }

  async function submitQuotation() {
    setSavingQuotation(true);
    setFeedback(null);
    try {
      const items = qItems.map((i) => ({
        title: i.title.trim(),
        description: i.description.trim(),
        amountIdr: Number.parseInt(i.amountStr.replace(/[^\d]/g, ""), 10) || 0,
      }));
      const res = await fetch(
        `/api/admin/project-orders/${encodeURIComponent(orderId)}/quotations`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items,
            estimatedDuration: estimatedDuration.trim(),
            scopeOfWork: scopeOfWork.trim(),
            deliverables: deliverables.trim(),
            revisionCount: Number(revisionCount) || 0,
            paymentTerms: paymentTerms.trim(),
            additionalNotes: additionalNotes.trim(),
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengirim penawaran.");
      setFeedback({
        ok: true,
        msg: `Penawaran v${data.quotation?.version ?? ""} (${formatRupiah(data.quotation?.totalAmountIdr ?? quotationTotal)}) dikirim ke klien.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({ ok: false, msg: err instanceof Error ? err.message : "Terjadi kesalahan." });
    } finally {
      setSavingQuotation(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-300"
          }`}
        >
          {feedback.msg}
        </div>
      )}

      {/* Live Chat with Client */}
      <div>
        <h2 className="mb-3 text-base font-semibold">Live Chat dengan Klien</h2>
        <LiveChat
          orderId={orderId}
          viewerRole="staff"
          viewerName={viewerName}
          compactHeight
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Status Update */}
        {canUpdateStatus && (
          <section className="card space-y-3 p-5">
            <h3 className="text-sm font-semibold">Update Status Pengerjaan</h3>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="input text-xs"
            >
              {ORDER_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} — {s.description}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Catatan perubahan status (terlihat di timeline klien)"
              className="input text-xs"
            />
            <button
              type="button"
              disabled={savingStatus}
              onClick={() => void saveStatus()}
              className="btn-primary text-xs"
            >
              {savingStatus && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Status
            </button>
          </section>
        )}

        {/* Deadline Update */}
        {canUpdateStatus && (
          <section className="card space-y-3 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <CalendarClock className="h-4 w-4 text-accent" />
              Konfirmasi / Update Deadline
            </h3>
            <input
              type="date"
              value={deadlineStr}
              onChange={(e) => setDeadlineStr(e.target.value)}
              className="input text-xs"
            />
            <input
              type="text"
              value={deadlineNote}
              onChange={(e) => setDeadlineNote(e.target.value)}
              placeholder="Alasan / catatan penyesuaian deadline (opsional)"
              className="input text-xs"
            />
            <button
              type="button"
              disabled={savingDeadline}
              onClick={() => void saveDeadline()}
              className="btn-secondary text-xs"
            >
              {savingDeadline && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Update Deadline
            </button>
          </section>
        )}

        {/* Developer Assignment */}
        {canManage && (
          <section className="card space-y-3 p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <UserCheck className="h-4 w-4 text-accent" />
              Assign Developer
            </h3>

            {activeAssignments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {activeAssignments.map((a) => (
                  <span
                    key={a.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent"
                  >
                    {a.developerName}
                    <button
                      type="button"
                      onClick={() => void handleUnassign(a.developerName)}
                      title="Lepas penugasan"
                      className="rounded-full hover:text-rose-400"
                    >
                      <UserMinus className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {staffOptions.length > 0 && (
              <select
                value={devName}
                onChange={(e) => setDevName(e.target.value)}
                className="input text-xs"
              >
                {staffOptions.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              value={customDevName}
              onChange={(e) => setCustomDevName(e.target.value)}
              placeholder="Atau ketik nama developer dari ADMIN_TOKENS..."
              className="input text-xs"
            />
            <input
              type="text"
              value={assignNotes}
              onChange={(e) => setAssignNotes(e.target.value)}
              placeholder="Catatan penugasan (opsional)"
              className="input text-xs"
            />
            <button
              type="button"
              disabled={savingAssign}
              onClick={() => void handleAssign()}
              className="btn-secondary text-xs"
            >
              {savingAssign && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Tugaskan Developer
            </button>
          </section>
        )}

        {/* Internal Notes */}
        <section className="card space-y-3 p-5">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Lock className="h-4 w-4 text-amber-400" />
            Catatan Internal Tim (Privat)
          </h3>
          <textarea
            rows={4}
            value={internalNotes}
            onChange={(e) => setInternalNotes(e.target.value)}
            placeholder="Catatan teknis, estimasi internal, atau info akses — tidak pernah tampil ke klien."
            className="input text-xs"
          />
          <button
            type="button"
            disabled={savingNotes}
            onClick={() => void saveNotes()}
            className="btn-secondary text-xs"
          >
            {savingNotes && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Simpan Catatan Internal
          </button>
        </section>
      </div>

      {/* Quotation Builder */}
      {canManage && (
        <section className="card-glow space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-semibold">
              <FilePlus2 className="h-4 w-4 text-accent" />
              Buat & Kirim Penawaran Resmi (Quotation)
            </h3>
            <span className="font-mono text-sm font-bold text-accent">
              Total: {formatRupiah(quotationTotal)}
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">Rincian Item Biaya</p>
              <button
                type="button"
                onClick={() =>
                  setQItems((prev) => [
                    ...prev,
                    { title: "", description: "", amountStr: "50000" },
                  ])
                }
                className="btn-secondary !px-2.5 !py-1 text-xs"
              >
                <Plus className="h-3 w-3" />
                Tambah Item
              </button>
            </div>
            {qItems.map((item, idx) => (
              <div key={idx} className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-12">
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) =>
                    setQItems((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)),
                    )
                  }
                  placeholder="Nama pekerjaan / modul"
                  className="input text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) =>
                    setQItems((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, description: e.target.value } : x,
                      ),
                    )
                  }
                  placeholder="Deskripsi singkat"
                  className="input text-xs sm:col-span-4"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  value={item.amountStr}
                  onChange={(e) =>
                    setQItems((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, amountStr: e.target.value } : x,
                      ),
                    )
                  }
                  placeholder="Nominal IDR"
                  className="input font-mono text-xs sm:col-span-3"
                />
                <button
                  type="button"
                  disabled={qItems.length <= 1}
                  onClick={() =>
                    setQItems((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-rose-400 disabled:opacity-30 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium">Estimasi Durasi</label>
              <input
                type="text"
                value={estimatedDuration}
                onChange={(e) => setEstimatedDuration(e.target.value)}
                className="input mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Jumlah Revisi</label>
              <input
                type="number"
                min={0}
                max={50}
                value={revisionCount}
                onChange={(e) => setRevisionCount(Number(e.target.value))}
                className="input mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Scope Pekerjaan</label>
              <textarea
                rows={3}
                value={scopeOfWork}
                onChange={(e) => setScopeOfWork(e.target.value)}
                placeholder="Rincian modul dan batasan pekerjaan yang dikerjakan..."
                className="input mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Deliverables</label>
              <textarea
                rows={3}
                value={deliverables}
                onChange={(e) => setDeliverables(e.target.value)}
                placeholder="Source code repository, deployment live, dokumentasi..."
                className="input mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Ketentuan Pembayaran</label>
              <input
                type="text"
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className="input mt-1 text-xs"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Catatan Tambahan (Opsional)</label>
              <input
                type="text"
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                className="input mt-1 text-xs"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={savingQuotation}
            onClick={() => void submitQuotation()}
            className="btn-primary glow-accent text-xs"
          >
            {savingQuotation && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Kirim Penawaran ke Klien
          </button>
        </section>
      )}
    </div>
  );
}
