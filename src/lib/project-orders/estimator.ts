import type { DeadlinePresetId, PriorityId, ServiceCategoryId } from "./constants";

export interface EstimatorProjectType {
  id: string;
  label: string;
  category: ServiceCategoryId;
  subcategory: string;
  basePriceIdr: number;
  baseDays: number;
  platforms: string[];
}

export interface EstimatorModule {
  id: string;
  label: string;
  priceIdr: number;
  days: number;
}

export interface EstimatorTimeline {
  id: DeadlinePresetId;
  label: string;
  multiplier: number;
  priority: PriorityId;
}

export const ESTIMATOR_PROJECT_TYPES: EstimatorProjectType[] = [
  {
    id: "landing_company",
    label: "Landing Page / Company Profile",
    category: "new_project",
    subcategory: "Website development",
    basePriceIdr: 500_000,
    baseDays: 3,
    platforms: ["Web"],
  },
  {
    id: "web_app",
    label: "Web App / Dashboard Bisnis",
    category: "new_project",
    subcategory: "Web application",
    basePriceIdr: 1_500_000,
    baseDays: 7,
    platforms: ["Web"],
  },
  {
    id: "saas",
    label: "Platform SaaS Multi-User",
    category: "new_project",
    subcategory: "SaaS platform",
    basePriceIdr: 3_500_000,
    baseDays: 14,
    platforms: ["Web", "API"],
  },
  {
    id: "mobile_app",
    label: "Aplikasi Mobile (Android / iOS)",
    category: "new_project",
    subcategory: "Mobile application",
    basePriceIdr: 3_000_000,
    baseDays: 14,
    platforms: ["Android", "iOS"],
  },
  {
    id: "fix_bug",
    label: "Perbaikan Bug / Error Production",
    category: "fix_project",
    subcategory: "Bug fixing",
    basePriceIdr: 150_000,
    baseDays: 1,
    platforms: ["Web"],
  },
  {
    id: "add_feature",
    label: "Penambahan Fitur / Integrasi API",
    category: "add_feature",
    subcategory: "New feature",
    basePriceIdr: 400_000,
    baseDays: 3,
    platforms: ["Web", "API"],
  },
];

export const ESTIMATOR_MODULES: EstimatorModule[] = [
  { id: "auth", label: "Autentikasi & Role User", priceIdr: 300_000, days: 2 },
  { id: "payment", label: "Payment Gateway (DOKU / Midtrans / QRIS)", priceIdr: 500_000, days: 2 },
  { id: "dashboard", label: "Admin Dashboard & Analytics", priceIdr: 600_000, days: 3 },
  { id: "ai", label: "Integrasi AI / LLM / Chatbot", priceIdr: 700_000, days: 3 },
  { id: "realtime", label: "Live Chat / Notifikasi Real-Time", priceIdr: 550_000, days: 3 },
  { id: "deploy", label: "Deploy Production + SSL + CI/CD", priceIdr: 250_000, days: 1 },
];

export const ESTIMATOR_TIMELINES: EstimatorTimeline[] = [
  { id: "flexible", label: "Fleksibel (Harga Terbaik)", multiplier: 1.0, priority: "normal" },
  { id: "1_2_weeks", label: "1–2 Minggu", multiplier: 1.05, priority: "normal" },
  { id: "this_week", label: "Minggu Ini", multiplier: 1.2, priority: "urgent" },
  { id: "today_tomorrow", label: "Express (1–2 Hari)", multiplier: 1.4, priority: "critical" },
];

export interface EstimateInput {
  projectTypeId: string;
  moduleIds: string[];
  timelineId: DeadlinePresetId;
}

export interface EstimateResult {
  projectType: EstimatorProjectType;
  selectedModules: EstimatorModule[];
  timeline: EstimatorTimeline;
  minPriceIdr: number;
  maxPriceIdr: number;
  recommendedBudgetIdr: number;
  minDays: number;
  maxDays: number;
}

export function calculateProjectEstimate(input: EstimateInput): EstimateResult {
  const projectType =
    ESTIMATOR_PROJECT_TYPES.find((t) => t.id === input.projectTypeId) ?? ESTIMATOR_PROJECT_TYPES[0];
  const modSet = new Set(input.moduleIds);
  const selectedModules = ESTIMATOR_MODULES.filter((m) => modSet.has(m.id));
  const timeline =
    ESTIMATOR_TIMELINES.find((t) => t.id === input.timelineId) ?? ESTIMATOR_TIMELINES[0];

  const rawPrice =
    (projectType.basePriceIdr + selectedModules.reduce((acc, m) => acc + m.priceIdr, 0)) *
    timeline.multiplier;
  const rawDays =
    projectType.baseDays + selectedModules.reduce((acc, m) => acc + m.days, 0);

  const recommendedBudgetIdr = Math.round(rawPrice / 50_000) * 50_000;
  const minPriceIdr = Math.max(50_000, Math.round((recommendedBudgetIdr * 0.85) / 50_000) * 50_000);
  const maxPriceIdr = Math.round((recommendedBudgetIdr * 1.25) / 50_000) * 50_000;

  const divisor = timeline.id === "today_tomorrow" ? 2 : timeline.id === "this_week" ? 1.4 : 1;
  const minDays = Math.max(1, Math.round((rawDays * 0.8) / divisor));
  const maxDays = Math.max(minDays + 1, Math.round((rawDays * 1.3) / divisor));

  return {
    projectType,
    selectedModules,
    timeline,
    minPriceIdr,
    maxPriceIdr,
    recommendedBudgetIdr,
    minDays,
    maxDays,
  };
}
