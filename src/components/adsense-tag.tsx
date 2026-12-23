"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const EXCLUDED_PREFIXES = [
  "/admin",
  "/dashboard",
  "/account",
  "/login",
  "/checkout",
  "/order",
];

export function AdsenseTag() {
  const pathname = usePathname() ?? "";
  if (EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return null;
  }

  return (
    <Script
      id="google-adsense"
      src="https://pagead2.googlesyndication.com/pagead/js?client=ca-pub-4910251245800972"
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}
