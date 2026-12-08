export interface OgInput {
  title: string;
  description: string;
  url: string;
  siteName: string;
  imageUrl: string;
  type: "website" | "article";
  twitterCard: "summary_large_image" | "summary";
}

export interface OgDiagnostics {
  titleLength: number;
  descriptionLength: number;
  warnings: string[];
}

export function analyzeOgInput(input: OgInput): OgDiagnostics {
  const titleLength = input.title.trim().length;
  const descriptionLength = input.description.trim().length;
  const warnings: string[] = [];

  if (titleLength === 0) warnings.push("Title masih kosong.");
  else if (titleLength > 60) warnings.push(`Title (${titleLength} karakter) melebihi batas ideal ~60 karakter.`);

  if (descriptionLength === 0) warnings.push("Meta description masih kosong.");
  else if (descriptionLength < 70) warnings.push(`Description (${descriptionLength} karakter) terlalu singkat; idealnya 120–160 karakter.`);
  else if (descriptionLength > 160) warnings.push(`Description (${descriptionLength} karakter) berisiko terpotong di SERP (>160 karakter).`);

  if (!input.url.trim().startsWith("https://")) {
    warnings.push("Canonical / og:url sebaiknya menggunakan URL absolut HTTPS.");
  }
  if (input.imageUrl.trim() && !input.imageUrl.trim().startsWith("https://")) {
    warnings.push("og:image sebaiknya memakai URL HTTPS absolut (ukuran ideal 1200×630 px).");
  }

  return { titleLength, descriptionLength, warnings };
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function generateHtmlMetaTags(input: OgInput): string {
  const title = escapeAttr(input.title.trim());
  const desc = escapeAttr(input.description.trim());
  const url = escapeAttr(input.url.trim());
  const siteName = escapeAttr(input.siteName.trim());
  const image = escapeAttr(input.imageUrl.trim());

  const lines = [
    `<title>${title}</title>`,
    `<meta name="description" content="${desc}" />`,
    url ? `<link rel="canonical" href="${url}" />` : "",
    `<meta property="og:type" content="${input.type}" />`,
    siteName ? `<meta property="og:site_name" content="${siteName}" />` : "",
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${desc}" />`,
    url ? `<meta property="og:url" content="${url}" />` : "",
    image ? `<meta property="og:image" content="${image}" />` : "",
    `<meta name="twitter:card" content="${input.twitterCard}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${desc}" />`,
    image ? `<meta name="twitter:image" content="${image}" />` : "",
  ].filter(Boolean);

  return lines.join("\n");
}

export function generateNextMetadataSnippet(input: OgInput): string {
  return `import type { Metadata } from "next";

export const metadata: Metadata = {
  title: ${JSON.stringify(input.title.trim())},
  description: ${JSON.stringify(input.description.trim())},
  alternates: { canonical: ${JSON.stringify(input.url.trim() || "/")} },
  openGraph: {
    type: ${JSON.stringify(input.type)},
    siteName: ${JSON.stringify(input.siteName.trim())},
    title: ${JSON.stringify(input.title.trim())},
    description: ${JSON.stringify(input.description.trim())},
    url: ${JSON.stringify(input.url.trim())},${
      input.imageUrl.trim()
        ? `\n    images: [{ url: ${JSON.stringify(input.imageUrl.trim())}, width: 1200, height: 630 }],`
        : ""
    }
  },
  twitter: {
    card: ${JSON.stringify(input.twitterCard)},
  },
};`;
}
