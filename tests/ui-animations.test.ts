import { describe, expect, it } from "vitest";
import toolkitLoop from "@/data/lottie/toolkit-loop.json";
import { HeroVantaGlobe } from "@/components/hero-vanta-globe";
import { RoughHighlight } from "@/components/rough-highlight";
import { LottieFeature } from "@/components/lottie-feature";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ScrollWordReveal } from "@/components/scroll-word-reveal";
import { MotionCard } from "@/components/motion-card";

describe("Homepage Visual Animations", () => {
  it("provides a valid Lottie JSON payload for the slow feature loop", () => {
    expect(toolkitLoop.v).toBe("5.9.0");
    expect(toolkitLoop.fr).toBeGreaterThan(0);
    expect(toolkitLoop.op).toBeGreaterThan(toolkitLoop.ip);
    expect(Array.isArray(toolkitLoop.layers)).toBe(true);
    expect(toolkitLoop.layers.length).toBeGreaterThanOrEqual(3);
  });

  it("exports client visual components cleanly", () => {
    expect(typeof HeroVantaGlobe).toBe("function");
    expect(typeof RoughHighlight).toBe("function");
    expect(typeof LottieFeature).toBe("function");
    expect(typeof SmoothScroll).toBe("function");
    expect(typeof ScrollWordReveal).toBe("function");
    expect(typeof MotionCard).toBe("function");
  });
});
