export const DEFAULT_BUDGET_IDR = 50_000;
export const BUDGET_PRESETS = [50_000, 100_000, 500_000, 1_000_000] as const;

export type ServiceCategoryId =
  | "new_project"
  | "fix_project"
  | "add_feature"
  | "consultation"
  | "other";

export interface ServiceCategoryDef {
  id: ServiceCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  hint: string;
  icon: "Rocket" | "Wrench" | "PlusCircle" | "Compass" | "Sparkles";
  subcategories: string[];
}

export const SERVICE_CATEGORIES: ServiceCategoryDef[] = [
  {
    id: "new_project",
    label: "Proyek Baru",
    shortLabel: "Proyek Baru",
    description:
      "Bangun produk digital dari nol hingga siap produksi dengan arsitektur modern dan terukur.",
    hint: "Cocok untuk website, aplikasi web/mobile, SaaS, ERP, API, hingga solusi AI & otomasi.",
    icon: "Rocket",
    subcategories: [
      "Website development",
      "Web application",
      "Mobile application",
      "SaaS platform",
      "Enterprise system / ERP",
      "API & backend development",
      "AI / Machine Learning",
      "Data Science",
      "Automation & Integration",
    ],
  },
  {
    id: "fix_project",
    label: "Fix / Perbaikan Proyek",
    shortLabel: "Fix Proyek",
    description:
      "Perbaiki bug kritis, error production, bottleneck performa, celah keamanan, atau kendala deployment.",
    hint: "Cocok untuk aplikasi yang sudah berjalan namun mengalami gangguan atau butuh optimalisasi.",
    icon: "Wrench",
    subcategories: [
      "Bug fixing",
      "Error troubleshooting",
      "Performance optimization",
      "Security improvement",
      "Database issue",
      "Deployment issue",
      "UI/UX improvement",
      "Refactoring",
    ],
  },
  {
    id: "add_feature",
    label: "Penambahan Fitur",
    shortLabel: "Tambah Fitur",
    description:
      "Kembangkan kapabilitas baru pada aplikasi yang sudah ada tanpa mengganggu fitur eksisting.",
    hint: "Cocok untuk modul baru, integrasi payment gateway, autentikasi, dashboard, atau AI.",
    icon: "PlusCircle",
    subcategories: [
      "New feature",
      "API integration",
      "Payment gateway",
      "Authentication",
      "Dashboard & reporting",
      "AI integration",
    ],
  },
  {
    id: "consultation",
    label: "Konsultasi Teknologi",
    shortLabel: "Konsultasi",
    description:
      "Diskusi strategis dan teknis bersama engineer berpengalaman untuk keputusan arsitektur yang tepat.",
    hint: "Cocok untuk review kode, desain database, arsitektur sistem, atau strategi DevOps.",
    icon: "Compass",
    subcategories: [
      "System architecture",
      "Technical consultation",
      "Code review",
      "Database design",
      "DevOps & deployment",
    ],
  },
  {
    id: "other",
    label: "Lainnya",
    shortLabel: "Lainnya",
    description:
      "Kebutuhan teknologi khusus yang belum tercakup dalam kategori di atas.",
    hint: "Fleksibel untuk migrasi sistem, scraping legal, integrasi hardware, atau kebutuhan unik lainnya.",
    icon: "Sparkles",
    subcategories: ["Custom technical requirements"],
  },
];

export function getServiceCategory(id: string): ServiceCategoryDef | undefined {
  return SERVICE_CATEGORIES.find((c) => c.id === id);
}

export const PLATFORM_OPTIONS = [
  "Web",
  "Android",
  "iOS",
  "Desktop",
  "API",
  "Lainnya",
] as const;

export type DeadlinePresetId =
  | "today_tomorrow"
  | "2_3_days"
  | "this_week"
  | "1_2_weeks"
  | "1_month"
  | "flexible"
  | "custom";

export interface DeadlinePresetDef {
  id: DeadlinePresetId;
  label: string;
  description: string;
}

export const DEADLINE_PRESETS: DeadlinePresetDef[] = [
  { id: "today_tomorrow", label: "Hari ini / besok", description: "Eksekusi sangat cepat" },
  { id: "2_3_days", label: "2–3 hari", description: "Target jangka pendek" },
  { id: "this_week", label: "Minggu ini", description: "Selesai dalam pekan ini" },
  { id: "1_2_weeks", label: "1–2 minggu", description: "Sprint standar" },
  { id: "1_month", label: "1 bulan", description: "Pengembangan bertahap" },
  { id: "flexible", label: "Fleksibel", description: "Mengikuti kompleksitas scope" },
  { id: "custom", label: "Custom date", description: "Pilih tanggal target spesifik" },
];

export function getDeadlinePresetLabel(id: string): string {
  return DEADLINE_PRESETS.find((d) => d.id === id)?.label ?? id;
}

export type PriorityId = "normal" | "urgent" | "critical";

export const PRIORITY_LEVELS: {
  id: PriorityId;
  label: string;
  description: string;
  badgeClass: string;
}[] = [
  {
    id: "normal",
    label: "Normal",
    description: "Antrean standar dengan timeline pengerjaan terencana.",
    badgeClass: "border-border bg-muted text-muted-foreground",
  },
  {
    id: "urgent",
    label: "Urgent",
    description: "Butuh penanganan lebih cepat untuk target bisnis dekat.",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  },
  {
    id: "critical",
    label: "Critical",
    description: "Gangguan produksi atau blocker operasional mendesak.",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-400",
  },
];

export function getPriorityMeta(id: string) {
  return PRIORITY_LEVELS.find((p) => p.id === id) ?? PRIORITY_LEVELS[0];
}

export type ProjectOrderStatusId =
  | "pending"
  | "under_review"
  | "need_information"
  | "quoted"
  | "awaiting_approval"
  | "approved"
  | "in_progress"
  | "review"
  | "revision"
  | "completed"
  | "cancelled";

export interface OrderStatusMeta {
  id: ProjectOrderStatusId;
  label: string;
  description: string;
  badgeClass: string;
  progress: number;
  stepOrder: number;
}

export const ORDER_STATUSES: OrderStatusMeta[] = [
  {
    id: "pending",
    label: "Pending",
    description: "Order diterima dan menunggu peninjauan awal tim AktifKoding.",
    badgeClass: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
    progress: 10,
    stepOrder: 1,
  },
  {
    id: "under_review",
    label: "Under Review",
    description: "Tim sedang mempelajari kebutuhan teknis dan ruang lingkup proyek.",
    badgeClass: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
    progress: 20,
    stepOrder: 2,
  },
  {
    id: "need_information",
    label: "Need Information",
    description: "Developer membutuhkan detail tambahan untuk melanjutkan proses.",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    progress: 25,
    stepOrder: 3,
  },
  {
    id: "quoted",
    label: "Quoted",
    description: "Estimasi biaya dan penawaran resmi telah dikirimkan.",
    badgeClass: "border-violet-500/30 bg-violet-500/10 text-violet-300",
    progress: 35,
    stepOrder: 4,
  },
  {
    id: "awaiting_approval",
    label: "Awaiting Approval",
    description: "Menunggu persetujuan penawaran atau konfirmasi dari klien.",
    badgeClass: "border-purple-500/30 bg-purple-500/10 text-purple-300",
    progress: 42,
    stepOrder: 5,
  },
  {
    id: "approved",
    label: "Approved",
    description: "Penawaran disetujui dan siap masuk tahap eksekusi.",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    progress: 55,
    stepOrder: 6,
  },
  {
    id: "in_progress",
    label: "In Progress",
    description: "Developer sedang aktif mengerjakan implementasi proyek.",
    badgeClass: "border-sky-500/30 bg-sky-500/10 text-sky-300",
    progress: 72,
    stepOrder: 7,
  },
  {
    id: "review",
    label: "Review",
    description: "Hasil pengerjaan siap ditinjau dan diuji oleh klien.",
    badgeClass: "border-cyan-500/30 bg-cyan-500/10 text-cyan-300",
    progress: 86,
    stepOrder: 8,
  },
  {
    id: "revision",
    label: "Revision",
    description: "Penyesuaian dan revisi sedang dikerjakan sesuai masukan klien.",
    badgeClass: "border-orange-500/30 bg-orange-500/10 text-orange-300",
    progress: 80,
    stepOrder: 9,
  },
  {
    id: "completed",
    label: "Completed",
    description: "Proyek selesai dan seluruh deliverable telah diserahkan.",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
    progress: 100,
    stepOrder: 10,
  },
  {
    id: "cancelled",
    label: "Cancelled",
    description: "Pengajuan proyek dibatalkan.",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
    progress: 0,
    stepOrder: 11,
  },
];

export function getOrderStatusMeta(id: string): OrderStatusMeta {
  return ORDER_STATUSES.find((s) => s.id === id) ?? ORDER_STATUSES[0];
}

export type QuotationStatusId =
  | "draft"
  | "sent"
  | "approved"
  | "revision_requested"
  | "rejected"
  | "superseded";

export const QUOTATION_STATUS_LABELS: Record<
  QuotationStatusId,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: "Draft",
    badgeClass: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  },
  sent: {
    label: "Menunggu Respons",
    badgeClass: "border-violet-500/30 bg-violet-500/10 text-violet-300",
  },
  approved: {
    label: "Disetujui",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  revision_requested: {
    label: "Minta Perubahan",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  rejected: {
    label: "Ditolak",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
  superseded: {
    label: "Diganti Versi Baru",
    badgeClass: "border-zinc-500/30 bg-zinc-500/10 text-zinc-400",
  },
};

export type PaymentStatusId =
  | "unpaid"
  | "dp_paid"
  | "paid"
  | "refunded"
  | "waived";

export const PAYMENT_STATUS_LABELS: Record<
  PaymentStatusId,
  { label: string; badgeClass: string }
> = {
  unpaid: {
    label: "Belum Dibayar",
    badgeClass: "border-zinc-500/30 bg-zinc-500/10 text-zinc-300",
  },
  dp_paid: {
    label: "DP Diterima",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  },
  paid: {
    label: "Lunas",
    badgeClass: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  },
  refunded: {
    label: "Dikembalikan",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  },
  waived: {
    label: "Gratis / Konsultasi",
    badgeClass: "border-indigo-500/30 bg-indigo-500/10 text-indigo-300",
  },
};

export type LinkTypeId =
  | "github"
  | "figma"
  | "drive"
  | "reference"
  | "api_docs"
  | "other";

export const LINK_TYPES: { id: LinkTypeId; label: string; placeholder: string }[] = [
  { id: "github", label: "GitHub / GitLab", placeholder: "https://github.com/username/repo" },
  { id: "figma", label: "Figma", placeholder: "https://www.figma.com/file/..." },
  { id: "drive", label: "Google Drive", placeholder: "https://drive.google.com/..." },
  { id: "reference", label: "Website Referensi", placeholder: "https://contoh-referensi.com" },
  { id: "api_docs", label: "API Documentation", placeholder: "https://docs.example.com/api" },
  { id: "other", label: "Link Lainnya", placeholder: "https://..." },
];

export const PREFERRED_CONTACT_OPTIONS = [
  { id: "chat", label: "Live Chat AktifKoding (Direkomendasikan)" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "email", label: "Email" },
] as const;

export const ALLOWED_UPLOAD_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".zip",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".mp4",
  ".webm",
] as const;

export const ALLOWED_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"] as const;
export const ALLOWED_VIDEO_EXTENSIONS = [".mp4", ".webm"] as const;

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_VIDEO_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_ORDER_ATTACHMENTS = 10;
export const MAX_MESSAGE_ATTACHMENTS = 5;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${Math.max(0, Math.round(bytes))} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatRelativeTimeId(ts: number, now = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - ts) / 1000));
  if (diffSec < 45) return "Baru saja";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
