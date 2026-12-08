import { ImageResponse } from "next/og";
import { parseComparePair } from "@/lib/compare-seo";
import { PRICING_LABEL, type Pricing } from "@/data/types";
import { OgCard } from "@/components/og-card";

export const alt = "AktifKoding — Tool Comparison";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CompareOgImage({
  params,
}: {
  params: Promise<{ pair: string }>;
}) {
  const { pair } = await params;
  const parsed = parseComparePair(pair);

  const chips: string[] = [];
  if (parsed) {
    chips.push(parsed.toolA.categoryName);
    chips.push(PRICING_LABEL[parsed.toolA.pricing as Pricing] ?? parsed.toolA.pricing);
    chips.push(PRICING_LABEL[parsed.toolB.pricing as Pricing] ?? parsed.toolB.pricing);
  }

  return new ImageResponse(
    (
      <OgCard
        brandTagline="AktifKoding — Side-by-Side Comparison"
        title={parsed ? `${parsed.toolA.name} vs ${parsed.toolB.name}` : "Compare Developer Tools"}
        subtitle="Pricing, Open Source & Trade-offs"
        chips={chips}
        description={
          parsed
            ? `Bandingkan ${parsed.toolA.name} dan ${parsed.toolB.name}: harga, lisensi open source, bintang GitHub, serta kelebihan masing-masing.`
            : "Bandingkan tools developer secara berdampingan di direktori AktifKoding."
        }
      />
    ),
    { ...size },
  );
}
