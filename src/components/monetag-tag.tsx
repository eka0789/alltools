"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const DEFAULT_MONETAG_TAG_URL = "https://5gvci.com/act/files/tag.min.js?z=12509789";

interface ZoneScriptConfig {
  id: string;
  src: string;
  zone: string;
  envOverride: string | undefined;
}

const EXCLUDED_PREFIXES = [
  "/admin",
  "/dashboard",
  "/account",
  "/login",
  "/checkout",
  "/order",
];

function isDisabled(raw: string | undefined): boolean {
  if (raw === undefined) return false;
  const trimmed = raw.trim().toLowerCase();
  return trimmed === "" || trimmed === "off" || trimmed === "false";
}

function resolveTagUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_MONETAG_TAG_URL;
  if (raw === undefined) return DEFAULT_MONETAG_TAG_URL;
  if (isDisabled(raw)) return null;
  const trimmed = raw.trim();
  return trimmed.startsWith("https://") ? trimmed : DEFAULT_MONETAG_TAG_URL;
}

export function MonetagTag() {
  const pathname = usePathname() ?? "";
  if (EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return null;
  }

  const tagUrl = resolveTagUrl();
  const zoneScripts: ZoneScriptConfig[] = [
    {
      id: "monetag-in-page-push",
      src: "https://nap5k.com/tag.min.js",
      zone: "12509794",
      envOverride: process.env.NEXT_PUBLIC_MONETAG_INPAGE_ZONE,
    },
    {
      id: "monetag-vignette-banner",
      src: "https://n6wxm.com/vignette.min.js",
      zone: "12509795",
      envOverride: process.env.NEXT_PUBLIC_MONETAG_VIGNETTE_ZONE,
    },
  ];

  const activeZones = zoneScripts.filter((item) => !isDisabled(item.envOverride));

  return (
    <>
      {tagUrl && (
        <Script
          id="monetag-tag"
          src={tagUrl}
          data-cfasync="false"
          strategy="afterInteractive"
        />
      )}
      {activeZones.map((item) => {
        const zone = item.envOverride?.trim() || item.zone;
        return (
          <Script
            key={item.id}
            id={item.id}
            src={item.src}
            data-zone={zone}
            data-cfasync="false"
            strategy="afterInteractive"
          />
        );
      })}
    </>
  );
}
