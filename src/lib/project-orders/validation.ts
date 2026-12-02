import { z } from "zod";
import {
  DEADLINE_PRESETS,
  DEFAULT_BUDGET_IDR,
  LINK_TYPES,
  MAX_ORDER_ATTACHMENTS,
  ORDER_STATUSES,
  PLATFORM_OPTIONS,
  PRIORITY_LEVELS,
  SERVICE_CATEGORIES,
} from "./constants";

const categoryIds = SERVICE_CATEGORIES.map((c) => c.id) as [
  "new_project",
  "fix_project",
  "add_feature",
  "consultation",
  "other",
];
const deadlinePresetIds = DEADLINE_PRESETS.map((d) => d.id) as [
  "today_tomorrow",
  "2_3_days",
  "this_week",
  "1_2_weeks",
  "1_month",
  "flexible",
  "custom",
];
const priorityIds = PRIORITY_LEVELS.map((p) => p.id) as ["normal", "urgent", "critical"];
const statusIds = ORDER_STATUSES.map((s) => s.id) as [
  "pending",
  "under_review",
  "need_information",
  "quoted",
  "awaiting_approval",
  "approved",
  "in_progress",
  "review",
  "revision",
  "completed",
  "cancelled",
];
const linkTypeIds = LINK_TYPES.map((l) => l.id) as [
  "github",
  "figma",
  "drive",
  "reference",
  "api_docs",
  "other",
];

export const MAX_BUDGET_IDR = 10_000_000_000;

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return `Rp${safe.toLocaleString("id-ID")}`;
}

export function parseRupiahInput(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return null;
  const parsed = Number.parseInt(digits, 10);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > MAX_BUDGET_IDR) {
    return null;
  }
  return parsed;
}

export function validateSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2000) return false;
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) return false;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export function sanitizePlainText(value: string, maxLen = 4000): string {
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, maxLen);
}

const optionalUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || validateSafeHttpUrl(v), {
    message: "URL harus menggunakan format http:// atau https:// yang valid.",
  });

export const linkItemSchema = z.object({
  linkType: z.enum(linkTypeIds),
  label: z.string().trim().max(120).optional().default(""),
  url: z
    .string()
    .trim()
    .min(1, "URL wajib diisi.")
    .max(2000)
    .refine(validateSafeHttpUrl, {
      message: "URL referensi tidak valid. Gunakan awalan https:// atau http://.",
    }),
});

export const stagedUploadRefSchema = z.object({
  id: z.string().trim().min(1).max(100),
  uploadToken: z.string().trim().min(10).max(200),
});

export const createProjectOrderSchema = z
  .object({
    serviceCategory: z.enum(categoryIds, {
      message: "Pilih jenis kebutuhan proyek.",
    }),
    serviceSubcategory: z.string().trim().max(120).optional().default(""),
    projectName: z
      .string()
      .trim()
      .min(3, "Nama proyek minimal 3 karakter.")
      .max(160, "Nama proyek maksimal 160 karakter."),
    shortDescription: z
      .string()
      .trim()
      .min(10, "Deskripsi singkat minimal 10 karakter.")
      .max(500, "Deskripsi singkat maksimal 500 karakter."),
    detailedRequirements: z.string().trim().max(10_000).optional().default(""),
    currentProblems: z.string().trim().max(5_000).optional().default(""),
    targetUsers: z.string().trim().max(1_000).optional().default(""),
    currentTechStack: z.string().trim().max(1_000).optional().default(""),
    desiredTechStack: z.string().trim().max(1_000).optional().default(""),
    platforms: z
      .array(z.enum(PLATFORM_OPTIONS))
      .max(PLATFORM_OPTIONS.length)
      .optional()
      .default([]),
    keyFeatures: z.string().trim().max(5_000).optional().default(""),
    expectedOutput: z.string().trim().max(3_000).optional().default(""),
    // Fix Project diagnostics
    problemUrl: optionalUrlSchema.optional().default(""),
    errorMessage: z.string().trim().max(5_000).optional().default(""),
    reproductionSteps: z.string().trim().max(5_000).optional().default(""),
    isProduction: z.boolean().nullable().optional().default(null),
    operationalImpact: z.string().trim().max(2_000).optional().default(""),
    // Budget & Deadline
    initialBudgetIdr: z
      .number()
      .int("Nominal budget harus berupa bilangan bulat Rupiah.")
      .min(0, "Nominal budget tidak boleh negatif.")
      .max(MAX_BUDGET_IDR, "Nominal budget melebihi batas maksimum.")
      .nullable()
      .optional()
      .default(DEFAULT_BUDGET_IDR),
    isBudgetFlexible: z.boolean().optional().default(false),
    deadlinePreset: z.enum(deadlinePresetIds).default("flexible"),
    deadlineDate: z.number().int().positive().nullable().optional().default(null),
    priority: z.enum(priorityIds).default("normal"),
    // Attachments & Links
    stagedUploads: z.array(stagedUploadRefSchema).max(MAX_ORDER_ATTACHMENTS).optional().default([]),
    links: z.array(linkItemSchema).max(20).optional().default([]),
    // Contact
    contactName: z
      .string()
      .trim()
      .min(2, "Nama lengkap minimal 2 karakter.")
      .max(120),
    contactEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("Format email tidak valid.")
      .max(200),
    contactWhatsapp: z
      .string()
      .trim()
      .max(40)
      .refine((v) => v === "" || /^[+\d\s\-()]{7,30}$/.test(v), {
        message: "Nomor WhatsApp tidak valid.",
      })
      .optional()
      .default(""),
    companyName: z.string().trim().max(120).optional().default(""),
    preferredContact: z.enum(["chat", "whatsapp", "email"]).default("chat"),
    acceptedTerms: z.literal(true, {
      message: "Anda harus menyetujui kebijakan layanan sebelum mengajukan order.",
    }),
    // Anti-spam honeypot (must stay empty)
    website: z.string().max(200).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (!data.isBudgetFlexible) {
      if (data.initialBudgetIdr === null || data.initialBudgetIdr < 1_000) {
        ctx.addIssue({
          code: "custom",
          path: ["initialBudgetIdr"],
          message: "Masukkan nominal budget minimal Rp1.000 atau pilih opsi budget fleksibel.",
        });
      }
    }
    if (data.deadlinePreset === "custom" && !data.deadlineDate) {
      ctx.addIssue({
        code: "custom",
        path: ["deadlineDate"],
        message: "Pilih tanggal target jika menggunakan deadline custom.",
      });
    }
  });

export type CreateProjectOrderInput = z.infer<typeof createProjectOrderSchema>;

export const sendMessageSchema = z
  .object({
    body: z.string().trim().max(5000).optional().default(""),
    replyToMessageId: z.string().trim().max(100).nullable().optional().default(null),
    stagedUploads: z.array(stagedUploadRefSchema).max(5).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (!data.body && data.stagedUploads.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message: "Pesan teks atau lampiran tidak boleh kosong.",
      });
    }
  });

export const quotationItemSchema = z.object({
  title: z.string().trim().min(2, "Judul item wajib diisi.").max(160),
  description: z.string().trim().max(1000).optional().default(""),
  amountIdr: z.number().int().min(0).max(MAX_BUDGET_IDR),
});

export const createQuotationSchema = z.object({
  items: z.array(quotationItemSchema).min(1, "Minimal 1 rincian biaya.").max(30),
  estimatedDuration: z.string().trim().min(2, "Estimasi durasi wajib diisi.").max(120),
  scopeOfWork: z.string().trim().min(10, "Scope pekerjaan minimal 10 karakter.").max(10_000),
  deliverables: z.string().trim().min(5, "Deliverables minimal 5 karakter.").max(5_000),
  revisionCount: z.number().int().min(0).max(50).default(2),
  paymentTerms: z.string().trim().min(3, "Ketentuan pembayaran wajib diisi.").max(2_000),
  additionalNotes: z.string().trim().max(3_000).optional().default(""),
});

export const respondQuotationSchema = z.object({
  action: z.enum(["approve", "request_revision", "reject"]),
  note: z.string().trim().max(2000).optional().default(""),
});

export const updateStatusSchema = z.object({
  status: z.enum(statusIds),
  notes: z.string().trim().max(2000).optional().default(""),
});

export const updateDeadlineSchema = z.object({
  deadlineDate: z.number().int().positive().nullable(),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const updateInternalNotesSchema = z.object({
  internalNotes: z.string().trim().max(10_000),
});

export const assignDeveloperSchema = z.object({
  developerName: z.string().trim().min(1, "Nama developer wajib diisi.").max(80),
  developerRole: z.string().trim().max(60).optional().default("developer"),
  notes: z.string().trim().max(500).optional().default(""),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().max(120).default(""),
  whatsapp: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v === "" || /^[+\d\s\-()]{7,30}$/.test(v), {
      message: "Nomor WhatsApp tidak valid.",
    })
    .default(""),
  companyName: z.string().trim().max(120).default(""),
  preferredContact: z.enum(["chat", "whatsapp", "email"]).default("chat"),
  inAppEnabled: z.boolean().optional().default(true),
  emailEnabled: z.boolean().optional().default(true),
  whatsappEnabled: z.boolean().optional().default(false),
  webPushEnabled: z.boolean().optional().default(false),
});
