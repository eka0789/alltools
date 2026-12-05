"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let registered = false;

type HeadingTag = "h1" | "h2" | "h3" | "p" | "span";

export function ScrollWordReveal({
  text,
  as = "h2",
  className = "",
  stagger = 0.045,
  duration = 0.55,
  delay = 0,
  start = "top 88%",
}: {
  text: string;
  as?: HeadingTag;
  className?: string;
  stagger?: number;
  duration?: number;
  delay?: number;
  start?: string;
}) {
  const containerRef = useRef<HTMLElement | null>(null);
  const words = text.trim().split(/\s+/).filter(Boolean);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) return;

    if (!registered) {
      gsap.registerPlugin(ScrollTrigger);
      registered = true;
    }

    const ctx = gsap.context(() => {
      const targets = el.querySelectorAll<HTMLElement>("[data-scroll-word]");
      if (targets.length === 0) return;

      gsap.fromTo(
        targets,
        { yPercent: 105, opacity: 0 },
        {
          yPercent: 0,
          opacity: 1,
          duration,
          delay,
          stagger,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: el,
            start,
            once: true,
          },
        },
      );
    }, el);

    return () => ctx.revert();
  }, [text, stagger, duration, delay, start]);

  const Tag = as;

  return (
    <Tag
      ref={containerRef as React.RefObject<never>}
      aria-label={text}
      className={className}
    >
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block overflow-hidden align-top"
          aria-hidden="true"
        >
          <span
            data-scroll-word=""
            className="inline-block will-change-transform"
          >
            {word}
            {index < words.length - 1 ? "\u00A0" : ""}
          </span>
        </span>
      ))}
    </Tag>
  );
}
