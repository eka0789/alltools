import { getCatalog } from "@/lib/data";
import { calculateProjectEstimate } from "@/lib/project-orders/estimator";
import type { DeadlinePresetId, ServiceCategoryId } from "@/lib/project-orders/constants";
import type { ChatToolRef } from "./types";

export interface ProjectBlueprint {
  projectName: string;
  shortDescription: string;
  category: ServiceCategoryId;
  subcategory: string;
  platforms: string[];
  recommendedStackLabels: string[];
  catalogTools: ChatToolRef[];
  modules: { id: string; label: string; reason: string }[];
  keyFeatures: string;
  architectureSummary: string;
  timelineId: DeadlinePresetId;
  timelineLabel: string;
  minPriceIdr: number;
  maxPriceIdr: number;
  recommendedBudgetIdr: number;
  minDays: number;
  maxDays: number;
  orderHref: string;
}

function pickTools(slugs: string[]): ChatToolRef[] {
  const catalog = getCatalog();
  const list: ChatToolRef[] = [];
  for (const slug of slugs) {
    const t = catalog.bySlug.get(slug);
    if (t) {
      list.push({
        slug: t.slug,
        name: t.name,
        description: t.description,
        categoryName: t.categoryName,
        categorySlug: t.categorySlug,
        pricing: t.pricing,
        url: t.url,
        openSource: t.openSource,
      });
    }
  }
  return list;
}

export function buildProjectBlueprint(rawIdea: string): ProjectBlueprint {
  const idea = rawIdea.trim();
  const lower = idea.toLowerCase();

  const isFix =
    /\b(fix|bug|error|lambat|slow|crash|timeout|perbaik|perbaiki|refactor|security|celah)\b/i.test(
      lower,
    );
  const isAddFeature =
    !isFix && /\b(tambah|integrasi|add feature|fitur baru|upgrade|migrasi)\b/i.test(lower);
  const isMobile = /\b(android|ios|flutter|react native|mobile|apk)\b/i.test(lower);
  const isSaas = /\b(saas|multi-tenant|subscription|langganan|platform|marketplace|booking|klinik|erp)\b/i.test(
    lower,
  );
  const isLanding = /\b(landing|company profile|portofolio|profil perusahaan|brosur)\b/i.test(lower);

  let projectTypeId = "web_app";
  if (isFix) projectTypeId = "fix_bug";
  else if (isAddFeature) projectTypeId = "add_feature";
  else if (isMobile) projectTypeId = "mobile_app";
  else if (isSaas) projectTypeId = "saas";
  else if (isLanding) projectTypeId = "landing_company";

  const moduleIds: string[] = [];
  const moduleDetails: { id: string; label: string; reason: string }[] = [];

  const pushModule = (id: string, label: string, reason: string) => {
    if (!moduleIds.includes(id)) {
      moduleIds.push(id);
      moduleDetails.push({ id, label, reason });
    }
  };

  if (/\b(login|auth|user|akun|pasien|member|role|admin|saas|booking|klinik|toko|erp)\b/i.test(lower)) {
    pushModule("auth", "Autentikasi & Role User", "Akses multi-role aman (Admin, Staf, Klien/User)");
  }
  if (/\b(bayar|payment|qris|doku|midtrans|checkout|invoice|transaksi|langganan|booking|toko)\b/i.test(lower)) {
    pushModule("payment", "Payment Gateway (DOKU / QRIS / VA)", "Otomasi pembayaran & status lunas real-time");
  }
  if (/\b(dashboard|laporan|report|analitik|admin|rekap|monitoring|erp|klinik|saas)\b/i.test(lower)) {
    pushModule("dashboard", "Admin Dashboard & Analytics", "Pantau operasional, metrik, dan manajemen data");
  }
  if (/\b(ai|llm|chatbot|gpt|gemini|otomatis|ocr|rag|rekomendasi|asisten)\b/i.test(lower)) {
    pushModule("ai", "Integrasi AI / LLM / Chatbot", "Otomasi cerdas dengan guard kuota & validasi output");
  }
  if (/\b(chat|realtime|real-time|notifikasi|whatsapp|wa|reminder|notif|live)\b/i.test(lower)) {
    pushModule("realtime", "Live Chat / Notifikasi (WA & Real-Time)", "Pengingat otomatis & komunikasi cepat");
  }
  if (/\b(deploy|docker|vps|production|ci\/cd|ssl|domain|cloud)\b/i.test(lower) || isSaas) {
    pushModule("deploy", "Deploy Production + SSL + CI/CD", "Siap rilis aman ke VPS/Cloud dengan rollback");
  }

  let timelineId: DeadlinePresetId = "1_2_weeks";
  if (/\b(cepat|besok|segera|urgent|mendesak|hari ini|express|darurat)\b/i.test(lower)) {
    timelineId = "today_tomorrow";
  } else if (/\b(minggu ini|pekan ini|3 hari|4 hari)\b/i.test(lower)) {
    timelineId = "this_week";
  } else if (/\b(fleksibel|santai|bertahap)\b/i.test(lower)) {
    timelineId = "flexible";
  }

  const estimate = calculateProjectEstimate({
    projectTypeId,
    moduleIds,
    timelineId,
  });

  const slugPool = new Set<string>(["typescript", "zod"]);
  const stackLabels: string[] = [];

  if (isMobile) {
    stackLabels.push("Flutter / React Native", "TypeScript REST API");
    slugPool.add("hono");
  } else {
    stackLabels.push("Next.js (App Router)", "TypeScript", "Tailwind CSS");
    slugPool.add("next-js");
  }

  if (projectTypeId === "saas" || moduleIds.includes("dashboard") || moduleIds.includes("auth")) {
    stackLabels.push("Drizzle ORM + PostgreSQL/SQLite");
    slugPool.add("drizzle-orm");
  }
  if (moduleIds.includes("payment")) {
    stackLabels.push("DOKU Checkout Webhook");
  }
  if (moduleIds.includes("realtime")) {
    stackLabels.push("Server-Sent Events (SSE) + WhatsApp API");
  }
  stackLabels.push("Vitest", "Docker + Sentry");
  slugPool.add("vitest");
  slugPool.add("docker");
  slugPool.add("sentry");

  const catalogTools = pickTools(Array.from(slugPool)).slice(0, 6);

  const words = idea.replace(/[^\p{L}\p{N}\s-]/gu, " ").trim().split(/\s+/).filter(Boolean);
  const derivedName =
    words.slice(0, 6).join(" ").slice(0, 70) ||
    `${estimate.projectType.label}`;

  const keyFeatures = [
    ...moduleDetails.map((m) => `- ${m.label}: ${m.reason}`),
    ...(moduleDetails.length === 0 ? [`- Implementasi utama: ${idea.slice(0, 180)}`] : []),
  ].join("\n");

  const architectureSummary = [
    `Untuk kebutuhan "${idea.slice(0, 140)}", arsitektur terbaik memakai ${stackLabels.slice(0, 3).join(" + ")} dengan validasi skema Zod di setiap endpoint.`,
    moduleDetails.length > 0
      ? `Komponen inti mencakup ${moduleDetails.map((m) => m.label).join(", ")} yang dirancang modular agar mudah dikembangkan bertahap.`
      : `Fokus pengerjaan diarahkan pada ${estimate.projectType.subcategory.toLowerCase()} yang stabil, terukur, dan terdokumentasi.`,
    `Estimasi pengerjaan ${estimate.minDays}–${estimate.maxDays} hari kerja dengan kisaran biaya ${estimate.minPriceIdr.toLocaleString("id-ID")}–${estimate.maxPriceIdr.toLocaleString("id-ID")} IDR.`,
  ].join(" ");

  const params = new URLSearchParams();
  params.set("category", estimate.projectType.category);
  params.set("subcategory", estimate.projectType.subcategory);
  params.set("projectName", derivedName);
  params.set("shortDescription", idea.slice(0, 450));
  params.set("techStack", stackLabels.join(", "));
  params.set("budget", String(estimate.recommendedBudgetIdr));
  params.set("deadline", estimate.timeline.id);
  params.set("priority", estimate.timeline.priority);
  if (estimate.projectType.platforms.length > 0) {
    params.set("platforms", estimate.projectType.platforms.join(","));
  }
  if (keyFeatures) {
    params.set("features", keyFeatures);
  }

  return {
    projectName: derivedName,
    shortDescription: idea,
    category: estimate.projectType.category,
    subcategory: estimate.projectType.subcategory,
    platforms: estimate.projectType.platforms,
    recommendedStackLabels: stackLabels,
    catalogTools,
    modules: moduleDetails,
    keyFeatures,
    architectureSummary,
    timelineId: estimate.timeline.id,
    timelineLabel: estimate.timeline.label,
    minPriceIdr: estimate.minPriceIdr,
    maxPriceIdr: estimate.maxPriceIdr,
    recommendedBudgetIdr: estimate.recommendedBudgetIdr,
    minDays: estimate.minDays,
    maxDays: estimate.maxDays,
    orderHref: `/order/new?${params.toString()}`,
  };
}
