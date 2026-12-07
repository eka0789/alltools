import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(import.meta.dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

/**
 * Static guards for the responsive/mobile-navigation contract.
 *
 * These do not replace the browser viewport audit (390/768/1024/1440), but
 * they fail fast when a refactor removes the root-cause fixes:
 *  - component classes must stay layered so `hidden` can override them;
 *  - the mobile sheet must keep its scroll lock, Escape handling and
 *    aria-controls wiring;
 *  - compact CTAs must keep a ≥44px mobile hit area.
 */
describe("responsive layout contract", () => {
  it("keeps component classes inside @layer components so utilities win", () => {
    const css = read("src/app/globals.css");
    const layerStart = css.indexOf("@layer components {");
    expect(layerStart).toBeGreaterThan(-1);
    for (const cls of [".card {", ".btn-primary {", ".btn-secondary {", ".chip {"]) {
      const index = css.indexOf(cls);
      expect(index, `${cls} should be declared inside @layer components`).toBeGreaterThan(
        layerStart,
      );
    }
    // The layer must close before the touch-target rules start.
    expect(css.indexOf("@media (max-width: 1023px)")).toBeGreaterThan(css.indexOf(".tag-badge {"));
  });

  it("gives chips and footer links a ≥24px touch target on touch layouts", () => {
    const css = read("src/app/globals.css");
    const mobile = css.slice(css.indexOf("@media (max-width: 1023px)"));
    expect(mobile).toContain(".chip {");
    expect(mobile).toContain("min-height: 2.25rem");
    expect(mobile).toContain("footer ul a {");
  });

  it("wires the mobile sheet for keyboard, screen readers and scroll lock", () => {
    const navbar = read("src/components/navbar.tsx");
    expect(navbar).toContain('aria-controls="mobile-menu"');
    expect(navbar).toContain('id="mobile-menu"');
    expect(navbar).toContain('role="dialog"');
    expect(navbar).toContain('aria-modal="true"');
    expect(navbar).toContain('document.body.style.overflow = "hidden"');
    expect(navbar).toContain('e.key === "Escape"');
    expect(navbar).toContain("previousOverflow");
  });

  it("keeps the header controls from overflowing narrow viewports", () => {
    const navbar = read("src/components/navbar.tsx");
    // Desktop navigation only appears where it fits; the sheet covers below.
    expect(navbar).toContain("hidden items-center gap-0.5 xl:flex");
    expect(navbar).toContain("xl:hidden");
    expect(navbar).toContain("h-11 w-11");
  });

  it("keeps the compact pricing CTA at 44px on mobile", () => {
    expect(read("src/app/page.tsx")).toContain("min-h-11");
  });
});
