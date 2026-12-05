"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

export function MotionCard({
  children,
  index = 0,
  className = "",
  hoverY = -4,
}: {
  children: ReactNode;
  index?: number;
  className?: string;
  hoverY?: number;
}) {
  const prefersReduced = useReducedMotion();
  const delay = Math.min(Math.max(index, 0) * 0.045, 0.28);

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 18, scale: 0.985 }}
      whileInView={prefersReduced ? undefined : { opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={
        prefersReduced
          ? undefined
          : {
              duration: 0.36,
              delay,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      whileHover={
        prefersReduced
          ? undefined
          : {
              y: hoverY,
              transition: { duration: 0.18, ease: "easeOut" },
            }
      }
      whileTap={prefersReduced ? undefined : { scale: 0.99 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
