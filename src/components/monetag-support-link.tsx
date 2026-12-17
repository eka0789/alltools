import { ExternalLink } from "lucide-react";
import { LocalizedText } from "@/components/localized-text";

const DEFAULT_DIRECT_LINKS = {
  footer: "https://uplcm.com/4/12509989",
  generator: "https://uplcm.com/4/12509992",
} as const;

export type SponsorSlot = keyof typeof DEFAULT_DIRECT_LINKS;

export function resolveDirectLinkUrl(
  slot: SponsorSlot,
  override?: string,
): string | null {
  if (override === undefined) return DEFAULT_DIRECT_LINKS[slot];
  const trimmed = override.trim();
  const lower = trimmed.toLowerCase();
  if (!trimmed || lower === "off" || lower === "false") return null;
  return trimmed.startsWith("https://") ? trimmed : DEFAULT_DIRECT_LINKS[slot];
}

export function MonetagSupportLink({ slot }: { slot: SponsorSlot }) {
  const override =
    slot === "footer"
      ? process.env.NEXT_PUBLIC_MONETAG_DIRECT_LINK_FOOTER
      : process.env.NEXT_PUBLIC_MONETAG_DIRECT_LINK_GENERATOR;

  const href = resolveDirectLinkUrl(slot, override);
  if (!href) return null;

  if (slot === "footer") {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer sponsored"
        className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
      >
        <LocalizedText id="Dukung AktifKoding (Sponsor)" en="Support AktifKoding (Sponsor)" />
        <ExternalLink className="h-3 w-3" aria-hidden />
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className="btn-secondary text-xs"
    >
      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
      <LocalizedText id="Dukung (Sponsor)" en="Support (Sponsor)" />
    </a>
  );
}
