import { getCatalog, type ToolWithMeta } from "./data";
import { TASKS } from "@/data/tasks";

export interface SeoModifier {
  slug: string;
  label: string;
  adjective: string;
  descriptionSnippet: string;
  kind?: "attribute" | "task";
  filter: (t: ToolWithMeta) => boolean;
}

const ATTRIBUTE_MODIFIERS: SeoModifier[] = [
  {
    slug: "free",
    label: "Free",
    adjective: "free",
    descriptionSnippet: "Free-to-use, no credit card or subscription required",
    kind: "attribute",
    filter: (t) => t.pricing === "free",
  },
  {
    slug: "open-source",
    label: "Open Source",
    adjective: "open-source",
    descriptionSnippet: "Community-driven, transparent source code with permissive licenses",
    kind: "attribute",
    filter: (t) => Boolean(t.openSource),
  },
  {
    slug: "self-hosted",
    label: "Self-Hosted",
    adjective: "self-hosted",
    descriptionSnippet: "Host on your own servers, keeping data private and under your control",
    kind: "attribute",
    filter: (t) => Boolean(t.selfHosted),
  },
  {
    slug: "cli",
    label: "CLI",
    adjective: "command-line",
    descriptionSnippet: "Terminal-first tools built for scriptability and developer workflows",
    kind: "attribute",
    filter: (t) => t.platforms.includes("cli"),
  },
  {
    slug: "desktop",
    label: "Desktop",
    adjective: "desktop",
    descriptionSnippet: "Native desktop applications for focused, distraction-free work",
    kind: "attribute",
    filter: (t) => t.platforms.includes("desktop"),
  },
  {
    slug: "web",
    label: "Web-Based",
    adjective: "browser-based",
    descriptionSnippet: "Run directly in any modern browser without local installation",
    kind: "attribute",
    filter: (t) => t.platforms.includes("web"),
  },
];

const TASK_MODIFIERS: SeoModifier[] = TASKS.map((task) => ({
  slug: task.slug,
  label: task.shortLabel,
  adjective: task.shortLabel.toLowerCase(),
  descriptionSnippet: task.description,
  kind: "task",
  filter: (t) => t.tasks.includes(task.slug),
}));

export const SEO_MODIFIERS: SeoModifier[] = [
  ...ATTRIBUTE_MODIFIERS,
  ...TASK_MODIFIERS,
];

export interface SeoLandingPage {
  categorySlug: string;
  categoryName: string;
  modifierSlug: string;
  modifierLabel: string;
  title: string;
  metaDescription: string;
  url: string;
  tools: ToolWithMeta[];
  total: number;
}

const MIN_TOOLS_THRESHOLD = 3;

function buildLandingPage(
  cat: { slug: string; name: string },
  mod: SeoModifier,
  matched: ToolWithMeta[],
): SeoLandingPage {
  const isTask = mod.kind === "task";
  const title = isTask
    ? `Best ${cat.name} Tools for ${mod.label} (${matched.length} Curated)`
    : `Best ${mod.label} ${cat.name} Tools (${matched.length} Curated)`;
  const metaDescription = isTask
    ? `Discover the ${matched.length} best ${cat.name.toLowerCase()} tools for ${mod.adjective}. ${mod.descriptionSnippet} Curated, compared, and updated for developers.`
    : `Discover the ${matched.length} best ${mod.adjective} tools for ${cat.name.toLowerCase()}. ${mod.descriptionSnippet}. Curated, compared, and updated for developers.`;
  return {
    categorySlug: cat.slug,
    categoryName: cat.name,
    modifierSlug: mod.slug,
    modifierLabel: mod.label,
    title,
    metaDescription,
    url: `/best/${cat.slug}/${mod.slug}`,
    tools: matched,
    total: matched.length,
  };
}

export function getSeoLandingPages(): SeoLandingPage[] {
  const { tools, categories } = getCatalog();
  const activeTools = tools.filter((t) => t.status !== "deprecated");
  const pages: SeoLandingPage[] = [];

  for (const cat of categories) {
    const catTools = activeTools.filter((t) => t.categorySlug === cat.slug);
    for (const mod of SEO_MODIFIERS) {
      const matched = catTools.filter(mod.filter);
      if (matched.length >= MIN_TOOLS_THRESHOLD) {
        pages.push(buildLandingPage(cat, mod, matched));
      }
    }
  }

  return pages;
}

export function getSeoLandingPage(
  categorySlug: string,
  modifierSlug: string,
): SeoLandingPage | null {
  const { tools, categories } = getCatalog();
  const cat = categories.find((c) => c.slug === categorySlug);
  const mod = SEO_MODIFIERS.find((m) => m.slug === modifierSlug);
  if (!cat || !mod) return null;

  const activeTools = tools.filter((t) => t.status !== "deprecated");
  const matched = activeTools.filter(
    (t) => t.categorySlug === cat.slug && mod.filter(t),
  );

  if (matched.length < MIN_TOOLS_THRESHOLD) return null;

  return buildLandingPage(cat, mod, matched);
}
