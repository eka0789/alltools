"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageSquare, Sparkles, Star, ThumbsUp, Trash2 } from "lucide-react";

interface ReviewItem {
  id: number;
  authorName: string;
  authorRole: string;
  rating: number;
  pros: string;
  cons: string;
  comment: string;
  updatedAt: number;
}

interface CommunityState {
  signedIn: boolean;
  sponsored: boolean;
  upvotes: number;
  hasUpvoted: boolean;
  reviewCount: number;
  avgRating: number | null;
  reviews: ReviewItem[];
  myReview: ReviewItem | null;
}

const ROLES = ["Frontend", "Backend", "Fullstack", "Mobile", "DevOps", "AI / Data"];

export function ToolCommunity({ slug, toolName }: { slug: string; toolName: string }) {
  const router = useRouter();
  const [state, setState] = useState<CommunityState | null>(null);
  const [busyUpvote, setBusyUpvote] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [authorName, setAuthorName] = useState("");
  const [authorRole, setAuthorRole] = useState("Fullstack");
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyData = useCallback((data: CommunityState) => {
    setState(data);
    if (data.myReview) {
      setRating(data.myReview.rating);
      setAuthorName(data.myReview.authorName);
      setAuthorRole(data.myReview.authorRole);
      setPros(data.myReview.pros);
      setCons(data.myReview.cons);
      setComment(data.myReview.comment);
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/tools/${encodeURIComponent(slug)}/community`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as CommunityState;
      applyData(data);
    } catch {
      // ignore
    }
  }, [slug, applyData]);

  useEffect(() => {
    let active = true;
    fetch(`/api/tools/${encodeURIComponent(slug)}/community`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: CommunityState | null) => {
        if (active && data) applyData(data);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [slug, applyData]);

  async function toggleUpvote() {
    if (!state?.signedIn) {
      router.push(`/login?next=${encodeURIComponent(`/tools/${slug}`)}`);
      return;
    }
    setBusyUpvote(true);
    try {
      const res = await fetch(`/api/tools/${encodeURIComponent(slug)}/upvote`, {
        method: "POST",
      });
      if (res.ok) {
        const data = (await res.json()) as { upvoted: boolean; upvotes: number };
        setState((prev) =>
          prev ? { ...prev, hasUpvoted: data.upvoted, upvotes: data.upvotes } : prev,
        );
      }
    } finally {
      setBusyUpvote(false);
    }
  }

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/tools/${encodeURIComponent(slug)}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ authorName, authorRole, rating, pros, cons, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal menyimpan ulasan.");
        return;
      }
      setShowForm(false);
      await load();
    } catch {
      setError("Koneksi gagal.");
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteMyReview() {
    await fetch(`/api/tools/${encodeURIComponent(slug)}/reviews`, { method: "DELETE" });
    setComment("");
    setPros("");
    setCons("");
    await load();
  }

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
              <MessageSquare className="h-4 w-4 text-accent" />
              Komunitas Developer ({state?.reviewCount ?? 0} ulasan)
            </h2>
            {state?.sponsored && (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold text-accent">
                <Sparkles className="h-3 w-3" />
                Verified Sponsor
              </span>
            )}
            {state?.avgRating !== null && state?.avgRating !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-semibold text-amber-400">
                <Star className="h-3 w-3 fill-current" />
                {state.avgRating} / 5
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Klik &ldquo;Saya Pakai Ini&rdquo; atau ceritakan proyek nyata yang kamu bangun dengan {toolName} (masalah, stack, dan hasilnya).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyUpvote}
            onClick={() => void toggleUpvote()}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
              state?.hasUpvoted
                ? "border-accent bg-accent-soft text-accent"
                : "border-border bg-background text-foreground hover:border-accent/50"
            }`}
          >
            {busyUpvote ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ThumbsUp className={`h-3.5 w-3.5 ${state?.hasUpvoted ? "fill-current" : ""}`} />
            )}
            Saya Pakai Ini ({state?.upvotes ?? 0})
          </button>
          {state?.signedIn ? (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              {state.myReview ? "Edit Cerita Saya" : "Bagikan Use Case / Ulasan"}
            </button>
          ) : (
            <Link
              href={`/login?next=${encodeURIComponent(`/tools/${slug}`)}`}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              Login untuk Bagikan Use Case
            </Link>
          )}
        </div>
      </div>

      {showForm && state?.signedIn && (
        <form
          onSubmit={(e) => void submitReview(e)}
          className="space-y-3 rounded-xl border border-border bg-background/60 p-4 text-xs"
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n} bintang`}
                >
                  <Star
                    className={`h-4 w-4 ${
                      n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"
                    }`}
                  />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Nama tampilan"
              className="input max-w-[180px] text-xs"
            />
            <select
              value={authorRole}
              onChange={(e) => setAuthorRole(e.target.value)}
              className="input max-w-[140px] text-xs"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={pros}
              onChange={(e) => setPros(e.target.value)}
              placeholder="Kelebihan singkat (opsional)"
              className="input text-xs"
            />
            <input
              type="text"
              value={cons}
              onChange={(e) => setCons(e.target.value)}
              placeholder="Kekurangan singkat (opsional)"
              className="input text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">
                Ceritakan proyek nyata yang kamu bangun dengan {toolName}:
              </span>
              {!comment.trim() && (
                <button
                  type="button"
                  onClick={() =>
                    setComment(
                      "Proyek & masalah: \nStack yang dipakai: \nHasil / trade-off: ",
                    )
                  }
                  className="text-[11px] font-medium text-accent hover:underline"
                >
                  + Pakai template use case
                </button>
              )}
            </div>
            <textarea
              rows={4}
              required
              minLength={8}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder={`Contoh: Kami pakai ${toolName} untuk ... bersama stack ... sehingga ...`}
              className="input w-full text-xs"
            />
          </div>
          {error && <p className="text-rose-400">{error}</p>}
          <div className="flex items-center justify-between">
            <button type="submit" disabled={submitting} className="btn-primary text-xs">
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Simpan Ulasan
            </button>
            {state.myReview && (
              <button
                type="button"
                onClick={() => void deleteMyReview()}
                className="inline-flex items-center gap-1 text-rose-400 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Ulasan
              </button>
            )}
          </div>
        </form>
      )}

      {state && state.reviews.length > 0 && (
        <ul className="space-y-3 border-t border-border pt-4">
          {state.reviews.map((r) => (
            <li key={r.id} className="rounded-lg border border-border bg-background/50 p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">{r.authorName}</span>
                  <span className="tag-badge">{r.authorRole}</span>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: r.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3 w-3 fill-current" />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-sm text-foreground">{r.comment}</p>
              {(r.pros || r.cons) && (
                <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                  {r.pros && <span className="text-emerald-400">+ {r.pros}</span>}
                  {r.cons && <span className="text-amber-400">- {r.cons}</span>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
