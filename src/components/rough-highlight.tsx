"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { annotate } from "rough-notation";

type RoughAnnotation = ReturnType<typeof annotate>;
type RoughAnnotationType = Parameters<typeof annotate>[1]["type"];

export function RoughHighlight({
  children,
  type = "highlight",
  color,
  strokeWidth = 2.2,
  padding = [2, 6],
  animationDuration = 750,
  delayMs = 150,
  multiline = true,
  className = "",
}: {
  children: ReactNode;
  type?: RoughAnnotationType;
  color?: string;
  strokeWidth?: number;
  padding?: number | [number, number];
  animationDuration?: number;
  delayMs?: number;
  multiline?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const htmlEl = document.documentElement;
    const syncTheme = () => setIsDark(htmlEl.classList.contains("dark"));
    syncTheme();

    const themeObserver = new MutationObserver(syncTheme);
    themeObserver.observe(htmlEl, { attributes: true, attributeFilter: ["class"] });

    return () => themeObserver.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            io.disconnect();
            break;
          }
        }
      },
      { threshold: 0.35 },
    );

    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || !visible) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resolvedColor =
      color ??
      (type === "highlight"
        ? isDark
          ? "rgba(99, 102, 241, 0.32)"
          : "rgba(99, 102, 241, 0.16)"
        : isDark
          ? "#818cf8"
          : "#4f46e5");

    let annotation: RoughAnnotation | null = null;
    const timer = window.setTimeout(
      () => {
        if (!ref.current) return;
        annotation = annotate(ref.current, {
          type,
          color: resolvedColor,
          strokeWidth,
          padding,
          multiline,
          iterations: 2,
          animate: !prefersReducedMotion,
          animationDuration: prefersReducedMotion ? 0 : animationDuration,
        });
        annotation.show();
      },
      prefersReducedMotion ? 0 : delayMs,
    );

    return () => {
      window.clearTimeout(timer);
      annotation?.remove();
    };
  }, [
    visible,
    isDark,
    type,
    color,
    strokeWidth,
    padding,
    animationDuration,
    delayMs,
    multiline,
  ]);

  return (
    <span ref={ref} className={`relative inline-block ${className}`}>
      {children}
    </span>
  );
}
