"use client";

import { useEffect } from "react";

export function ReferralTracker() {
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get("ref")?.trim().toUpperCase();
      if (!ref || !/^[A-Z0-9_-]{3,32}$/.test(ref)) return;

      const maxAge = 30 * 24 * 3600;
      document.cookie = `ak_ref=${encodeURIComponent(ref)}; Path=/; Max-Age=${maxAge}; SameSite=Lax`;

      const sessionKey = `ak_ref_tracked_${ref}`;
      if (!sessionStorage.getItem(sessionKey)) {
        sessionStorage.setItem(sessionKey, "1");
        void fetch("/api/affiliates/click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: ref }),
        }).catch(() => undefined);
      }
    } catch {
      // ignore
    }
  }, []);

  return null;
}
