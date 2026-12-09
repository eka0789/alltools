import Script from "next/script";

// Analytics loader:
// - Google Tag Manager (`GTM-K32S4K8K`) + Google Analytics 4 (`G-DC9FEQRS32`)
//   enabled by default for production measurement (can be overridden or set to
//   "off" via NEXT_PUBLIC_GA_MEASUREMENT_ID / NEXT_PUBLIC_GTM_ID).
// - Privacy-friendly Plausible & Umami remain opt-in via env vars.

const DEFAULT_GA_MEASUREMENT_ID = "G-DC9FEQRS32";
const DEFAULT_GTM_ID = "GTM-K32S4K8K";

function readTagId(raw: string | undefined, fallback: string): string | null {
  if (raw === undefined) return fallback;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === "off" || trimmed.toLowerCase() === "false") {
    return null;
  }
  return /^[A-Z0-9-]+$/i.test(trimmed) ? trimmed : fallback;
}

export function Analytics() {
  const gaMeasurementId = readTagId(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
    DEFAULT_GA_MEASUREMENT_ID,
  );
  const gtmId = readTagId(process.env.NEXT_PUBLIC_GTM_ID, DEFAULT_GTM_ID);
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN?.trim();
  const umamiSrc = process.env.NEXT_PUBLIC_UMAMI_SCRIPT_URL?.trim();
  const umamiWebsiteId = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim();

  const gaInitLines = [
    "window.dataLayer = window.dataLayer || [];",
    "function gtag(){dataLayer.push(arguments);}",
    "gtag('js', new Date());",
    ...(gaMeasurementId ? [`gtag('config', ${JSON.stringify(gaMeasurementId)});`] : []),
  ].join("\n");

  return (
    <>
      {gtmId ? (
        <Script
          id="gtm-loader"
          src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`}
          strategy="afterInteractive"
        />
      ) : null}
      {gaMeasurementId ? (
        <Script
          id="ga4-gtag"
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
          strategy="afterInteractive"
        />
      ) : null}
      {gtmId || gaMeasurementId ? (
        <Script
          id="google-analytics-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: gaInitLines }}
        />
      ) : null}
      {plausibleDomain ? (
        <Script
          defer
          data-domain={plausibleDomain}
          src="https://plausible.io/js/script.js"
          strategy="afterInteractive"
        />
      ) : null}
      {umamiSrc && umamiWebsiteId ? (
        <Script
          defer
          src={umamiSrc}
          data-website-id={umamiWebsiteId}
          strategy="afterInteractive"
        />
      ) : null}
    </>
  );
}
