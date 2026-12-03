"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  Flame,
  Loader2,
  MessageSquare,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  DEADLINE_PRESETS,
  DEFAULT_BUDGET_IDR,
  formatBytes,
  getDeadlinePresetLabel,
  getPriorityMeta,
  getServiceCategory,
  PLATFORM_OPTIONS,
  PREFERRED_CONTACT_OPTIONS,
  PRIORITY_LEVELS,
  SERVICE_CATEGORIES,
  type DeadlinePresetId,
  type PriorityId,
  type ServiceCategoryId,
} from "@/lib/project-orders/constants";
import { formatRupiah } from "@/lib/project-orders/validation";
import { AttachmentUploader, type StagedAttachmentItem } from "./attachment-uploader";
import { BudgetInput } from "./budget-input";
import { ReferenceLinksInput, type ReferenceLinkItem } from "./reference-links-input";
import { ServiceCategoryIcon } from "./status-badge";

const DRAFT_STORAGE_KEY = "aktifkoding_order_draft_v1";

interface WizardDraft {
  step: number;
  serviceCategory: ServiceCategoryId;
  serviceSubcategory: string;
  projectName: string;
  shortDescription: string;
  detailedRequirements: string;
  currentProblems: string;
  targetUsers: string;
  currentTechStack: string;
  desiredTechStack: string;
  platforms: string[];
  keyFeatures: string;
  expectedOutput: string;
  problemUrl: string;
  errorMessage: string;
  reproductionSteps: string;
  isProduction: boolean | null;
  operationalImpact: string;
  initialBudgetIdr: number | null;
  isBudgetFlexible: boolean;
  deadlinePreset: DeadlinePresetId;
  deadlineDateStr: string;
  priority: PriorityId;
  stagedUploads: StagedAttachmentItem[];
  links: ReferenceLinkItem[];
  contactName: string;
  contactEmail: string;
  contactWhatsapp: string;
  companyName: string;
  preferredContact: "chat" | "whatsapp" | "email";
  acceptedTerms: boolean;
  updatedAt: number;
}

function createInitialDraft(prefill?: {
  category?: string;
  subcategory?: string;
  projectName?: string;
  shortDescription?: string;
  desiredTechStack?: string;
  budget?: number;
  deadline?: string;
  priority?: string;
  features?: string;
  platforms?: string[];
  email?: string;
  fullName?: string;
  whatsapp?: string;
  companyName?: string;
  preferredContact?: string;
}): WizardDraft {
  const validCat = SERVICE_CATEGORIES.some((c) => c.id === prefill?.category)
    ? (prefill?.category as ServiceCategoryId)
    : "new_project";
  const catDef = getServiceCategory(validCat);
  const validDeadline = DEADLINE_PRESETS.some((d) => d.id === prefill?.deadline)
    ? (prefill?.deadline as DeadlinePresetId)
    : "flexible";
  const validPriority = PRIORITY_LEVELS.some((p) => p.id === prefill?.priority)
    ? (prefill?.priority as PriorityId)
    : "normal";
  const validBudget =
    typeof prefill?.budget === "number" && Number.isFinite(prefill.budget) && prefill.budget >= 50_000
      ? Math.round(prefill.budget)
      : DEFAULT_BUDGET_IDR;
  const validPlatforms =
    prefill?.platforms && prefill.platforms.length > 0
      ? prefill.platforms.filter((p) => (PLATFORM_OPTIONS as readonly string[]).includes(p))
      : ["Web"];

  return {
    step: 1,
    serviceCategory: validCat,
    serviceSubcategory: prefill?.subcategory || catDef?.subcategories[0] || "",
    projectName: prefill?.projectName ?? "",
    shortDescription: prefill?.shortDescription ?? "",
    detailedRequirements: "",
    currentProblems: "",
    targetUsers: "",
    currentTechStack: "",
    desiredTechStack: prefill?.desiredTechStack ?? "",
    platforms: validPlatforms.length > 0 ? validPlatforms : ["Web"],
    keyFeatures: prefill?.features ?? "",
    expectedOutput: "",
    problemUrl: "",
    errorMessage: "",
    reproductionSteps: "",
    isProduction: null,
    operationalImpact: "",
    initialBudgetIdr: validBudget,
    isBudgetFlexible: false,
    deadlinePreset: validDeadline,
    deadlineDateStr: "",
    priority: validPriority,
    stagedUploads: [],
    links: [],
    contactName: prefill?.fullName ?? "",
    contactEmail: prefill?.email ?? "",
    contactWhatsapp: prefill?.whatsapp ?? "",
    companyName: prefill?.companyName ?? "",
    preferredContact:
      prefill?.preferredContact === "whatsapp" || prefill?.preferredContact === "email"
        ? prefill.preferredContact
        : "chat",
    acceptedTerms: false,
    updatedAt: Date.now(),
  };
}

const STEP_LABELS = [
  "Jenis Kebutuhan",
  "Informasi Proyek",
  "Budget & Deadline",
  "Referensi & File",
  "Kontak & Konfirmasi",
];

interface OrderWizardProps {
  initialCategory?: string;
  initialSubcategory?: string;
  initialProjectName?: string;
  initialShortDescription?: string;
  initialDesiredTechStack?: string;
  initialBudget?: number;
  initialDeadline?: string;
  initialPriority?: string;
  initialFeatures?: string;
  initialPlatforms?: string[];
  initialStep?: number;
  signedInUser: {
    email: string;
    fullName: string;
    whatsapp: string;
    companyName: string;
    preferredContact: string;
  } | null;
}

export function OrderWizard({
  initialCategory,
  initialSubcategory,
  initialProjectName,
  initialShortDescription,
  initialDesiredTechStack,
  initialBudget,
  initialDeadline,
  initialPriority,
  initialFeatures,
  initialPlatforms,
  initialStep,
  signedInUser,
}: OrderWizardProps) {
  const router = useRouter();
  const hasEstimatorPrefill = Boolean(
    initialBudget ||
      initialDeadline ||
      initialFeatures ||
      initialSubcategory ||
      initialProjectName ||
      initialShortDescription,
  );
  const [draft, setDraft] = useState<WizardDraft>(() =>
    createInitialDraft({
      category: initialCategory,
      subcategory: initialSubcategory,
      projectName: initialProjectName,
      shortDescription: initialShortDescription,
      desiredTechStack: initialDesiredTechStack,
      budget: initialBudget,
      deadline: initialDeadline,
      priority: initialPriority,
      features: initialFeatures,
      platforms: initialPlatforms,
      email: signedInUser?.email,
      fullName: signedInUser?.fullName,
      whatsapp: signedInUser?.whatsapp,
      companyName: signedInUser?.companyName,
      preferredContact: signedInUser?.preferredContact,
    }),
  );
  const [hasSavedDraftPrompt, setHasSavedDraftPrompt] = useState(false);
  const [savedDraftCandidate, setSavedDraftCandidate] = useState<WizardDraft | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [submittedResult, setSubmittedResult] = useState<{
    id: string;
    orderNumber: string;
    authenticated: boolean;
    email?: string;
    emailSent?: boolean;
    devVerifyUrl?: string;
  } | null>(null);

  // Load saved draft from localStorage once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<WizardDraft>;
          if (parsed && (parsed.projectName || parsed.shortDescription || (parsed.step ?? 1) > 1)) {
            const merged = {
              ...createInitialDraft({
                category: initialCategory,
                email: signedInUser?.email,
                fullName: signedInUser?.fullName,
                whatsapp: signedInUser?.whatsapp,
                companyName: signedInUser?.companyName,
                preferredContact: signedInUser?.preferredContact,
              }),
              ...parsed,
              // Always prefer authenticated user's profile if current draft field is empty
              contactEmail: signedInUser?.email || parsed.contactEmail || "",
              contactName: parsed.contactName || signedInUser?.fullName || "",
              contactWhatsapp: parsed.contactWhatsapp || signedInUser?.whatsapp || "",
              companyName: parsed.companyName || signedInUser?.companyName || "",
            };
            if (initialStep && initialStep >= 1 && initialStep <= 5) {
              merged.step = initialStep;
              setDraft(merged);
            } else if (!hasEstimatorPrefill) {
              setSavedDraftCandidate(merged);
              setHasSavedDraftPrompt(true);
            }
          }
        }
      } catch {
        // ignore malformed localStorage
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [hasEstimatorPrefill, initialCategory, initialStep, signedInUser]);

  // Autosave draft whenever state changes after hydration
  useEffect(() => {
    if (!hydrated || submittedResult) return;
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({ ...draft, updatedAt: Date.now() }),
      );
    } catch {
      // ignore quota errors
    }
  }, [draft, hydrated, submittedResult]);

  // Warn before closing tab with unsaved progress
  const isDirty = useMemo(
    () =>
      !submittedResult &&
      Boolean(
        draft.projectName.trim() ||
          draft.shortDescription.trim() ||
          draft.stagedUploads.length > 0 ||
          draft.links.length > 0,
      ),
    [draft, submittedResult],
  );

  useEffect(() => {
    if (!isDirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [isDirty]);

  const categoryDef = getServiceCategory(draft.serviceCategory) ?? SERVICE_CATEGORIES[0];

  function update<K extends keyof WizardDraft>(key: K, value: WizardDraft[K]) {
    setStepError(null);
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function togglePlatform(p: string) {
    setDraft((prev) => {
      const exists = prev.platforms.includes(p);
      return {
        ...prev,
        platforms: exists
          ? prev.platforms.filter((item) => item !== p)
          : [...prev.platforms, p],
      };
    });
  }

  function validateStep(step: number): string | null {
    if (step === 1) {
      if (!draft.serviceCategory) return "Pilih salah satu jenis kebutuhan proyek.";
      return null;
    }
    if (step === 2) {
      if (draft.projectName.trim().length < 3) {
        return "Nama proyek minimal 3 karakter.";
      }
      if (draft.shortDescription.trim().length < 10) {
        return "Deskripsi singkat minimal 10 karakter agar tim kami memahami konteksnya.";
      }
      if (draft.problemUrl.trim() && !/^https?:\/\//i.test(draft.problemUrl.trim())) {
        return "URL aplikasi yang bermasalah harus diawali http:// atau https://.";
      }
      return null;
    }
    if (step === 3) {
      if (!draft.isBudgetFlexible) {
        if (draft.initialBudgetIdr === null || draft.initialBudgetIdr < 1_000) {
          return "Masukkan nominal budget minimal Rp1.000 atau pilih opsi budget fleksibel.";
        }
      }
      if (draft.deadlinePreset === "custom" && !draft.deadlineDateStr) {
        return "Pilih tanggal target jika memilih deadline custom.";
      }
      return null;
    }
    if (step === 5) {
      if (draft.contactName.trim().length < 2) return "Nama lengkap wajib diisi.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(draft.contactEmail.trim())) {
        return "Masukkan alamat email yang valid.";
      }
      if (!draft.acceptedTerms) {
        return "Centang persetujuan kebijakan layanan untuk melanjutkan.";
      }
      return null;
    }
    return null;
  }

  function goNext() {
    const err = validateStep(draft.step);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setDraft((prev) => ({ ...prev, step: Math.min(5, prev.step + 1) }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function goBack() {
    setStepError(null);
    setDraft((prev) => ({ ...prev, step: Math.max(1, prev.step - 1) }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function jumpToStep(target: number) {
    if (target < draft.step) {
      setStepError(null);
      setDraft((prev) => ({ ...prev, step: target }));
      return;
    }
    if (target === draft.step + 1) {
      goNext();
    }
  }

  function resetDraft() {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setHasSavedDraftPrompt(false);
    setSavedDraftCandidate(null);
    setStepError(null);
    setDraft(
      createInitialDraft({
        category: initialCategory,
        email: signedInUser?.email,
        fullName: signedInUser?.fullName,
        whatsapp: signedInUser?.whatsapp,
        companyName: signedInUser?.companyName,
        preferredContact: signedInUser?.preferredContact,
      }),
    );
  }

  async function handleSubmit() {
    const err = validateStep(5);
    if (err) {
      setStepError(err);
      return;
    }
    setStepError(null);
    setSubmitting(true);

    const deadlineTimestamp =
      draft.deadlinePreset === "custom" && draft.deadlineDateStr
        ? new Date(`${draft.deadlineDateStr}T17:00:00`).getTime()
        : null;

    try {
      const res = await fetch("/api/project-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceCategory: draft.serviceCategory,
          serviceSubcategory: draft.serviceSubcategory,
          projectName: draft.projectName.trim(),
          shortDescription: draft.shortDescription.trim(),
          detailedRequirements: draft.detailedRequirements.trim(),
          currentProblems: draft.currentProblems.trim(),
          targetUsers: draft.targetUsers.trim(),
          currentTechStack: draft.currentTechStack.trim(),
          desiredTechStack: draft.desiredTechStack.trim(),
          platforms: draft.platforms,
          keyFeatures: draft.keyFeatures.trim(),
          expectedOutput: draft.expectedOutput.trim(),
          problemUrl: draft.problemUrl.trim(),
          errorMessage: draft.errorMessage.trim(),
          reproductionSteps: draft.reproductionSteps.trim(),
          isProduction: draft.isProduction,
          operationalImpact: draft.operationalImpact.trim(),
          initialBudgetIdr: draft.isBudgetFlexible
            ? null
            : draft.initialBudgetIdr ?? DEFAULT_BUDGET_IDR,
          isBudgetFlexible: draft.isBudgetFlexible,
          deadlinePreset: draft.deadlinePreset,
          deadlineDate: Number.isFinite(deadlineTimestamp) ? deadlineTimestamp : null,
          priority: draft.priority,
          stagedUploads: draft.stagedUploads.map((u) => ({
            id: u.id,
            uploadToken: u.uploadToken,
          })),
          links: draft.links,
          contactName: draft.contactName.trim(),
          contactEmail: draft.contactEmail.trim(),
          contactWhatsapp: draft.contactWhatsapp.trim(),
          companyName: draft.companyName.trim(),
          preferredContact: draft.preferredContact,
          acceptedTerms: true,
          website: honeypot,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStepError(data.error || "Gagal mengajukan proyek. Periksa kembali isian Anda.");
        setSubmitting(false);
        return;
      }

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }

      setSubmittedResult(data);
      if (data.authenticated) {
        router.push(`/dashboard/orders/${data.id}?created=1`);
        router.refresh();
      }
    } catch {
      setStepError("Koneksi terganggu. Silakan coba kirim ulang.");
    } finally {
      setSubmitting(false);
    }
  }

  // Success screen (guest or transitional screen while redirecting)
  if (submittedResult) {
    return (
      <div className="card-glow mx-auto max-w-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Pengajuan Proyek Berhasil
            </p>
            <h2 className="text-xl font-bold tracking-tight">
              Order #{submittedResult.orderNumber}
            </h2>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Seluruh kebutuhan proyek, lampiran referensi, dan ruang diskusi live chat telah dibuat
          secara otomatis. Tim AktifKoding juga telah menerima notifikasi untuk segera meninjau
          pengajuan Anda.
        </p>

        {submittedResult.authenticated ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/dashboard/orders/${submittedResult.id}/chat`}
              className="btn-primary glow-accent"
            >
              <MessageSquare className="h-4 w-4" />
              Mulai Diskusi di Live Chat
            </Link>
            <Link
              href={`/dashboard/orders/${submittedResult.id}`}
              className="btn-secondary"
            >
              Lihat Detail Order
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4 rounded-xl border border-accent/30 bg-accent-soft/40 p-5">
            <h3 className="text-sm font-semibold text-foreground">
              Langkah Terakhir: Verifikasi Email untuk Masuk ke Dashboard & Live Chat
            </h3>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Demi keamanan data dan privasi file proyek Anda, akses ke detail order dan live chat
              dilindungi akun terverifikasi. Kami telah menyiapkan tautan akses untuk{" "}
              <strong className="text-foreground">{submittedResult.email}</strong>.
            </p>
            {submittedResult.devVerifyUrl && (
              <div className="rounded-lg border border-accent/40 bg-background/80 p-3 text-xs">
                <p className="font-medium text-accent">
                  Mode Pengembangan — Klik untuk langsung verifikasi & buka order:
                </p>
                <a
                  href={submittedResult.devVerifyUrl}
                  className="mt-1 inline-block break-all font-medium text-accent underline"
                >
                  Masuk ke Order #{submittedResult.orderNumber} & Live Chat →
                </a>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Link href="/login" className="btn-secondary text-xs">
                Kirim Ulang Link Login
              </Link>
              <Link href="/order" className="btn-secondary text-xs">
                Kembali ke Halaman Layanan
              </Link>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Resume draft banner */}
      {hasSavedDraftPrompt && savedDraftCandidate && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent-soft/50 px-4 py-3 text-xs">
          <div>
            <p className="font-semibold text-foreground">
              Draft pengajuan proyek tersimpan ditemukan
            </p>
            <p className="text-muted-foreground">
              {savedDraftCandidate.projectName
                ? `Proyek: "${savedDraftCandidate.projectName}"`
                : `Langkah ${savedDraftCandidate.step} dari 5`}{" "}
              · Disimpan otomatis di browser Anda.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(savedDraftCandidate);
                setHasSavedDraftPrompt(false);
              }}
              className="btn-primary !px-3 !py-1.5 text-xs"
            >
              Lanjutkan Draft
            </button>
            <button
              type="button"
              onClick={resetDraft}
              className="btn-secondary !px-3 !py-1.5 text-xs"
            >
              Mulai Baru
            </button>
          </div>
        </div>
      )}

      {/* Wizard Stepper */}
      <div className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <Clock className="h-3.5 w-3.5 text-accent" />
            Estimasi pengisian: ~3–5 menit · Autosave aktif
          </span>
          {isDirty && (
            <button
              type="button"
              onClick={resetDraft}
              className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-foreground"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Draft
            </button>
          )}
        </div>

        <ol className="grid grid-cols-5 gap-2">
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const active = draft.step === num;
            const completed = draft.step > num;
            return (
              <li key={label}>
                <button
                  type="button"
                  onClick={() => jumpToStep(num)}
                  disabled={num > draft.step + 1}
                  className={`flex w-full flex-col items-center gap-1.5 rounded-xl border p-2 text-center transition-all sm:flex-row sm:justify-start sm:gap-2.5 sm:px-3 sm:py-2 sm:text-left ${
                    active
                      ? "border-accent bg-accent-soft/60 text-foreground shadow-sm"
                      : completed
                        ? "border-accent/30 bg-card text-foreground hover:border-accent"
                        : "border-border bg-card/40 text-muted-foreground opacity-70"
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      active
                        ? "bg-accent text-accent-foreground"
                        : completed
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {completed ? <Check className="h-3.5 w-3.5" /> : num}
                  </span>
                  <span className="hidden truncate text-xs font-medium md:inline">
                    {label}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <p className="mt-2 text-center text-xs font-medium text-accent md:hidden">
          Langkah {draft.step}/5: {STEP_LABELS[draft.step - 1]}
        </p>
      </div>

      {/* Main Step Card */}
      <div className="card-glow p-5 sm:p-8">
        {/* STEP 1 */}
        {draft.step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight">
                Pilih Jenis Kebutuhan Proyek
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Pilih kategori yang paling sesuai agar tim engineer kami menyiapkan pendekatan yang
                tepat.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SERVICE_CATEGORIES.map((cat) => {
                const selected = draft.serviceCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        serviceCategory: cat.id,
                        serviceSubcategory: cat.subcategories[0] ?? "",
                      }))
                    }
                    className={`group flex flex-col justify-between rounded-xl border p-4 text-left transition-all ${
                      selected
                        ? "border-accent bg-accent-soft/50 shadow-[0_0_24px_-8px_var(--accent)]"
                        : "border-border bg-background/60 hover:border-accent/50 hover:bg-card-hover"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                            selected
                              ? "border-accent/50 bg-accent text-accent-foreground"
                              : "border-border bg-card text-accent"
                          }`}
                        >
                          <ServiceCategoryIcon category={cat.id} className="h-5 w-5" />
                        </span>
                        {selected && (
                          <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                            Dipilih
                          </span>
                        )}
                      </div>
                      <h3 className="mt-3 text-base font-semibold text-foreground">
                        {cat.label}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {cat.description}
                      </p>
                    </div>
                    <p className="mt-3 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground">
                      {cat.hint}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Subcategory picker */}
            <div className="rounded-xl border border-border bg-background/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Spesialisasi {categoryDef.label}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {categoryDef.subcategories.map((sub) => {
                  const active = draft.serviceSubcategory === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => update("serviceSubcategory", sub)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-accent bg-accent text-accent-foreground"
                          : "border-border bg-card text-muted-foreground hover:border-accent/60 hover:text-foreground"
                      }`}
                    >
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 */}
        {draft.step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Informasi & Detail Proyek</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ceritakan gambaran proyek Anda. Field opsional boleh dikosongkan dan dibahas lebih
                lanjut di live chat.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="projectName" className="text-sm font-medium">
                  Nama Proyek <span className="text-rose-400">*</span>
                </label>
                <input
                  id="projectName"
                  type="text"
                  value={draft.projectName}
                  onChange={(e) => update("projectName", e.target.value)}
                  placeholder="Contoh: Aplikasi POS & Inventory Multi-Cabang"
                  className="input mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shortDescription" className="text-sm font-medium">
                  Deskripsi Singkat <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="shortDescription"
                  rows={2}
                  value={draft.shortDescription}
                  onChange={(e) => update("shortDescription", e.target.value)}
                  placeholder="Jelaskan secara singkat apa yang ingin dibangun atau diperbaiki..."
                  className="input mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="detailedRequirements" className="text-sm font-medium">
                  Detail Kebutuhan Proyek
                </label>
                <textarea
                  id="detailedRequirements"
                  rows={4}
                  value={draft.detailedRequirements}
                  onChange={(e) => update("detailedRequirements", e.target.value)}
                  placeholder="Alur bisnis, role pengguna, integrasi pihak ketiga, atau spesifikasi teknis yang diinginkan..."
                  className="input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="currentProblems" className="text-sm font-medium">
                  Masalah yang Sedang Dihadapi
                </label>
                <textarea
                  id="currentProblems"
                  rows={3}
                  value={draft.currentProblems}
                  onChange={(e) => update("currentProblems", e.target.value)}
                  placeholder="Kendala operasional atau teknis yang ingin diselesaikan..."
                  className="input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="targetUsers" className="text-sm font-medium">
                  Target Pengguna Aplikasi
                </label>
                <textarea
                  id="targetUsers"
                  rows={3}
                  value={draft.targetUsers}
                  onChange={(e) => update("targetUsers", e.target.value)}
                  placeholder="Contoh: UMKM kuliner, tim internal HR, pelanggan B2B..."
                  className="input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="currentTechStack" className="text-sm font-medium">
                  Teknologi yang Digunakan Saat Ini
                </label>
                <input
                  id="currentTechStack"
                  type="text"
                  value={draft.currentTechStack}
                  onChange={(e) => update("currentTechStack", e.target.value)}
                  placeholder="Contoh: Laravel 10, MySQL, VPS Ubuntu (jika ada)"
                  className="input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="desiredTechStack" className="text-sm font-medium">
                  Teknologi yang Diinginkan
                </label>
                <input
                  id="desiredTechStack"
                  type="text"
                  value={draft.desiredTechStack}
                  onChange={(e) => update("desiredTechStack", e.target.value)}
                  placeholder="Contoh: Next.js, PostgreSQL, Docker (opsional)"
                  className="input mt-1.5"
                />
              </div>

              <div className="sm:col-span-2">
                <p className="text-sm font-medium">Target Platform</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PLATFORM_OPTIONS.map((p) => {
                    const active = draft.platforms.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => togglePlatform(p)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-accent bg-accent-soft text-accent"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="keyFeatures" className="text-sm font-medium">
                  Fitur Utama yang Dibutuhkan
                </label>
                <textarea
                  id="keyFeatures"
                  rows={3}
                  value={draft.keyFeatures}
                  onChange={(e) => update("keyFeatures", e.target.value)}
                  placeholder="Daftar fitur inti, misal: Auth, Dashboard Analytics, Export PDF, Midtrans/DOKU..."
                  className="input mt-1.5"
                />
              </div>

              <div>
                <label htmlFor="expectedOutput" className="text-sm font-medium">
                  Output yang Diharapkan
                </label>
                <textarea
                  id="expectedOutput"
                  rows={3}
                  value={draft.expectedOutput}
                  onChange={(e) => update("expectedOutput", e.target.value)}
                  placeholder="Misal: Source code GitHub + deploy live di VPS + dokumentasi API..."
                  className="input mt-1.5"
                />
              </div>
            </div>

            {/* Fix Project Specific Section */}
            {draft.serviceCategory === "fix_project" && (
              <div className="space-y-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Diagnostik Khusus Fix / Perbaikan Proyek
                  </h3>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="problemUrl" className="text-xs font-medium">
                      URL Aplikasi yang Bermasalah
                    </label>
                    <input
                      id="problemUrl"
                      type="url"
                      value={draft.problemUrl}
                      onChange={(e) => update("problemUrl", e.target.value)}
                      placeholder="https://app.domainanda.com"
                      className="input mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="errorMessage" className="text-xs font-medium">
                      Error yang Muncul
                    </label>
                    <textarea
                      id="errorMessage"
                      rows={3}
                      value={draft.errorMessage}
                      onChange={(e) => update("errorMessage", e.target.value)}
                      placeholder="Paste pesan error, status HTTP (500/403), atau log ringkas..."
                      className="input mt-1 font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label htmlFor="reproductionSteps" className="text-xs font-medium">
                      Langkah Mereproduksi Masalah
                    </label>
                    <textarea
                      id="reproductionSteps"
                      rows={3}
                      value={draft.reproductionSteps}
                      onChange={(e) => update("reproductionSteps", e.target.value)}
                      placeholder="1. Login sebagai admin... 2. Klik tombol Export... 3. Halaman blank."
                      className="input mt-1 text-xs"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-medium">Apakah Aplikasi Sedang Production?</p>
                    <div className="mt-2 flex gap-2">
                      {[
                        { label: "Ya, Production", value: true },
                        { label: "Staging / Dev", value: false },
                      ].map((opt) => (
                        <button
                          key={String(opt.value)}
                          type="button"
                          onClick={() => update("isProduction", opt.value)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            draft.isProduction === opt.value
                              ? "border-accent bg-accent-soft text-accent"
                              : "border-border bg-card text-muted-foreground"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="operationalImpact" className="text-xs font-medium">
                      Dampak Masalah Terhadap Operasional
                    </label>
                    <input
                      id="operationalImpact"
                      type="text"
                      value={draft.operationalImpact}
                      onChange={(e) => update("operationalImpact", e.target.value)}
                      placeholder="Misal: Transaksi checkout terhenti total / hanya di halaman laporan"
                      className="input mt-1 text-xs"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Tip: Screenshot error dapat langsung Anda unggah pada Langkah 4 (Referensi & File).
                </p>
              </div>
            )}
          </div>
        )}

        {/* STEP 3 */}
        {draft.step === 3 && (
          <div className="space-y-7">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Budget, Deadline & Prioritas</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Tentukan alokasi anggaran dan target waktu Anda secara bebas.
              </p>
            </div>

            <BudgetInput
              value={draft.initialBudgetIdr}
              isFlexible={draft.isBudgetFlexible}
              onChange={(val, flex) =>
                setDraft((prev) => ({
                  ...prev,
                  initialBudgetIdr: val,
                  isBudgetFlexible: flex,
                }))
              }
            />

            <div className="border-t border-border pt-6">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <Calendar className="h-4 w-4 text-accent" />
                Deadline / Target Penyelesaian
              </label>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {DEADLINE_PRESETS.map((preset) => {
                  const active = draft.deadlinePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => update("deadlinePreset", preset.id)}
                      className={`rounded-xl border p-3 text-left transition-all ${
                        active
                          ? "border-accent bg-accent-soft/50"
                          : "border-border bg-card/70 hover:border-accent/50"
                      }`}
                    >
                      <p className="text-xs font-semibold text-foreground">{preset.label}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {preset.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {draft.deadlinePreset === "custom" && (
                <div className="mt-3 max-w-xs">
                  <label htmlFor="customDeadlineDate" className="text-xs font-medium">
                    Pilih Tanggal Target
                  </label>
                  <input
                    id="customDeadlineDate"
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={draft.deadlineDateStr}
                    onChange={(e) => update("deadlineDateStr", e.target.value)}
                    className="input mt-1 text-sm"
                  />
                </div>
              )}
            </div>

            <div className="border-t border-border pt-6">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <Flame className="h-4 w-4 text-accent" />
                Tingkat Prioritas
              </label>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {PRIORITY_LEVELS.map((p) => {
                  const active = draft.priority === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => update("priority", p.id)}
                      className={`rounded-xl border p-3.5 text-left transition-all ${
                        active
                          ? "border-accent bg-accent-soft/50"
                          : "border-border bg-card/70 hover:border-accent/50"
                      }`}
                    >
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${p.badgeClass}`}
                      >
                        {p.label}
                      </span>
                      <p className="mt-2 text-xs text-muted-foreground">{p.description}</p>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Catatan: Deadline dan prioritas akhir akan dikonfirmasi kembali bersama developer
                melalui diskusi agar target pengerjaan realistis dan berkualitas.
              </p>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {draft.step === 4 && (
          <div className="space-y-7">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Referensi & File Lampiran</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Sertakan dokumen requirement, screenshot error, mockup Figma, atau tautan repositori
                jika tersedia (opsional).
              </p>
            </div>

            <div>
              <h3 className="mb-3 text-sm font-semibold">Upload Dokumen & Screenshot</h3>
              <AttachmentUploader
                items={draft.stagedUploads}
                defaultCategory={
                  draft.serviceCategory === "fix_project" ? "screenshot" : "reference"
                }
                onChange={(next) => update("stagedUploads", next)}
              />
            </div>

            <div className="border-t border-border pt-6">
              <h3 className="mb-3 text-sm font-semibold">Tautan / Link Referensi</h3>
              <ReferenceLinksInput
                items={draft.links}
                onChange={(next) => update("links", next)}
              />
            </div>
          </div>
        )}

        {/* STEP 5 */}
        {draft.step === 5 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-bold tracking-tight">Kontak & Konfirmasi Order</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Periksa kembali ringkasan pengajuan Anda sebelum dikirim ke tim AktifKoding.
              </p>
            </div>

            {!signedInUser && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs">
                <p className="text-muted-foreground">
                  Sudah punya akun AktifKoding? Login sekarang untuk mengisi profil otomatis — draft
                  Anda tetap tersimpan.
                </p>
                <Link
                  href="/login?next=/order/new?step=5"
                  className="btn-secondary !px-3 !py-1.5 text-xs"
                >
                  Login / Verifikasi Akun
                </Link>
              </div>
            )}

            {/* Contact Form */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contactName" className="text-sm font-medium">
                  Nama Lengkap <span className="text-rose-400">*</span>
                </label>
                <input
                  id="contactName"
                  type="text"
                  value={draft.contactName}
                  onChange={(e) => update("contactName", e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="input mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="contactEmail" className="text-sm font-medium">
                  Email <span className="text-rose-400">*</span>
                </label>
                <input
                  id="contactEmail"
                  type="email"
                  value={draft.contactEmail}
                  disabled={Boolean(signedInUser)}
                  onChange={(e) => update("contactEmail", e.target.value)}
                  placeholder="nama@perusahaan.com"
                  className="input mt-1.5 disabled:opacity-70"
                />
              </div>
              <div>
                <label htmlFor="contactWhatsapp" className="text-sm font-medium">
                  Nomor WhatsApp
                </label>
                <input
                  id="contactWhatsapp"
                  type="tel"
                  value={draft.contactWhatsapp}
                  onChange={(e) => update("contactWhatsapp", e.target.value)}
                  placeholder="0812xxxxxxxx / +62812..."
                  className="input mt-1.5"
                />
              </div>
              <div>
                <label htmlFor="companyName" className="text-sm font-medium">
                  Nama Perusahaan / Instansi (Opsional)
                </label>
                <input
                  id="companyName"
                  type="text"
                  value={draft.companyName}
                  onChange={(e) => update("companyName", e.target.value)}
                  placeholder="PT / CV / Startup (opsional)"
                  className="input mt-1.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="preferredContact" className="text-sm font-medium">
                  Cara Komunikasi yang Diinginkan
                </label>
                <select
                  id="preferredContact"
                  value={draft.preferredContact}
                  onChange={(e) =>
                    update(
                      "preferredContact",
                      e.target.value as "chat" | "whatsapp" | "email",
                    )
                  }
                  className="input mt-1.5"
                >
                  {PREFERRED_CONTACT_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              {/* Anti-spam honeypot */}
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
                className="hidden"
                aria-hidden="true"
              />
            </div>

            {/* Order Summary */}
            <div className="rounded-xl border border-border bg-background/70 p-5">
              <div className="flex items-center gap-2 border-b border-border pb-3">
                <FileCheck2 className="h-4 w-4 text-accent" />
                <h3 className="text-sm font-semibold">Ringkasan Pengajuan Proyek</h3>
              </div>
              <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Jenis Layanan</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {categoryDef.label}
                    {draft.serviceSubcategory ? ` · ${draft.serviceSubcategory}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Nama Proyek</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{draft.projectName || "-"}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-muted-foreground">Deskripsi</dt>
                  <dd className="mt-0.5 text-foreground">{draft.shortDescription || "-"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Budget Awal</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-accent">
                    {draft.isBudgetFlexible
                      ? "Fleksibel / Belum Ditentukan"
                      : formatRupiah(draft.initialBudgetIdr ?? DEFAULT_BUDGET_IDR)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Deadline & Prioritas</dt>
                  <dd className="mt-0.5 font-medium text-foreground">
                    {draft.deadlinePreset === "custom" && draft.deadlineDateStr
                      ? draft.deadlineDateStr
                      : getDeadlinePresetLabel(draft.deadlinePreset)}{" "}
                    · {getPriorityMeta(draft.priority).label}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Referensi & Lampiran</dt>
                  <dd className="mt-0.5 text-foreground">
                    {draft.stagedUploads.length} file (
                    {formatBytes(
                      draft.stagedUploads.reduce((sum, f) => sum + f.sizeBytes, 0),
                    )}
                    ) · {draft.links.length} link
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Kontak</dt>
                  <dd className="mt-0.5 text-foreground">
                    {draft.contactName} ({draft.contactEmail})
                    {draft.contactWhatsapp ? ` · ${draft.contactWhatsapp}` : ""}
                  </dd>
                </div>
              </dl>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-card p-3.5 text-xs">
              <input
                type="checkbox"
                checked={draft.acceptedTerms}
                onChange={(e) => update("acceptedTerms", e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[var(--accent)]"
              />
              <span className="leading-relaxed text-muted-foreground">
                Saya menyatakan data yang dikirimkan akurat, tidak mengandung kredensial rahasia,
                dan menyetujui kebijakan layanan AktifKoding bahwa estimasi biaya serta timeline akan
                dikonfirmasi melalui penawaran resmi dan diskusi.
              </span>
            </label>
          </div>
        )}

        {stepError && (
          <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-300">
            {stepError}
          </div>
        )}

        {/* Footer Controls */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <button
            type="button"
            onClick={goBack}
            disabled={draft.step === 1 || submitting}
            className="btn-secondary disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Sebelumnya
          </button>

          {draft.step < 5 ? (
            <button type="button" onClick={goNext} className="btn-primary glow-accent">
              Lanjut ke Langkah {draft.step + 1}
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={submitting}
              className="btn-primary glow-accent !px-6"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim Pengajuan...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Ajukan Proyek Sekarang
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
