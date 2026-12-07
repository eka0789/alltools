"use client";

import { useEffect, useRef, useState } from "react";

interface VantaEffect {
  destroy?: () => void;
  resize?: () => void;
}

type VantaGlobeFactory = (opts: Record<string, unknown>) => VantaEffect;

export function HeroVantaGlobe() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isDark, setIsDark] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const htmlEl = document.documentElement;
    const syncTheme = () => setIsDark(htmlEl.classList.contains("dark"));
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(htmlEl, { attributes: true, attributeFilter: ["class"] });

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(media.matches);
    syncMotion();
    media.addEventListener("change", syncMotion);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || reducedMotion) return;

    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (nav.connection?.saveData) return;

    let cancelled = false;
    let effect: VantaEffect | null = null;
    let idleId: number | null = null;
    let timerId: number | null = null;

    const initVanta = async () => {
      try {
        const [THREE, vantaMod] = await Promise.all([
          import("three"),
          import("vanta/dist/vanta.globe.min"),
        ]);
        if (cancelled || !containerRef.current) return;

        // Vanta expects window.THREE in some helper code paths.
        (window as unknown as { THREE?: typeof THREE }).THREE = THREE;

        const factoryCandidate =
          (vantaMod as { default?: unknown }).default ?? vantaMod;
        if (typeof factoryCandidate !== "function") return;
        const globe = factoryCandidate as VantaGlobeFactory;

        effect = globe({
          el: containerRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          scale: 1,
          scaleMobile: 1,
          // AktifKoding brand palette (--background, --accent, --accent-hover)
          backgroundColor: isDark ? 0x0a0a0c : 0xffffff,
          color: isDark ? 0x6366f1 : 0x4f46e5,
          color2: isDark ? 0x818cf8 : 0x6366f1,
          size: 1.05,
        });
      } catch {
        // Fallback silently to CSS .hero-grid when WebGL is unavailable.
      }
    };

    if (typeof window.requestIdleCallback === "function") {
      idleId = window.requestIdleCallback(() => void initVanta(), { timeout: 600 });
    } else {
      timerId = window.setTimeout(() => void initVanta(), 120);
    }

    return () => {
      cancelled = true;
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
      try {
        effect?.destroy?.();
      } catch {
        // Ignore teardown errors if WebGL context already lost.
      }
    };
  }, [isDark, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        ref={containerRef}
        className="h-full w-full opacity-40 transition-opacity duration-500 dark:opacity-55"
      />
      {/* Soft center radial fade so headline & search stay crisp over the 3D globe */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_75%_65%_at_50%_45%,color-mix(in_oklab,var(--background)_76%,transparent)_0%,transparent_100%)]" />
    </div>
  );
}
