"use client";

import { useEffect, useRef } from "react";
import type { AnimationItem } from "lottie-web";

export function LottieFeature({
  animationData,
  speed = 0.45,
  loop = true,
  className = "",
  ariaLabel = "Toolkit animation",
}: {
  animationData: object;
  speed?: number;
  loop?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let anim: AnimationItem | null = null;
    let io: IntersectionObserver | null = null;
    let cancelled = false;

    (async () => {
      const lottieMod = await import("lottie-web");
      if (cancelled || !containerRef.current) return;
      const lottie = lottieMod.default ?? lottieMod;

      anim = lottie.loadAnimation({
        container: containerRef.current,
        renderer: "svg",
        loop,
        autoplay: !prefersReducedMotion,
        animationData,
      });
      anim.setSpeed(speed);

      if (prefersReducedMotion) {
        anim.goToAndStop(0, true);
        return;
      }

      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry || !anim) return;
          if (entry.isIntersecting) {
            anim.play();
          } else {
            anim.pause();
          }
        },
        { threshold: 0.1 },
      );
      io.observe(containerRef.current);
    })();

    return () => {
      cancelled = true;
      io?.disconnect();
      anim?.destroy();
    };
  }, [animationData, loop, speed]);

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label={ariaLabel}
      className={className}
    />
  );
}
