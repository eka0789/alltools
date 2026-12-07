import { SITE_BRAND, SITE_CONTACT, absoluteUrl, getSiteUrl } from "./site";

/**
 * Safely serializes JSON-LD so `<` characters cannot break out of `<script>`.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildOrganizationSchema() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}/#organization`,
    name: SITE_BRAND.name,
    url: `${siteUrl}/`,
    description: SITE_BRAND.description,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl(SITE_BRAND.logoPath),
      width: 512,
      height: 512,
    },
    email: SITE_CONTACT.email,
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: SITE_CONTACT.email,
        url: absoluteUrl("/contact"),
        availableLanguage: ["Indonesian", "English"],
      },
    ],
  };
}

export function buildWebSiteSchema() {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${siteUrl}/#website`,
    name: SITE_BRAND.name,
    alternateName: `${SITE_BRAND.name} — ${SITE_BRAND.category}`,
    url: `${siteUrl}/`,
    description: SITE_BRAND.description,
    inLanguage: ["en", "id"],
    publisher: {
      "@id": `${siteUrl}/#organization`,
    },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${siteUrl}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
