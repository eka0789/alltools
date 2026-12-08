import { ImageResponse } from "next/og";
import { getGuideBySlug } from "@/data/guides";
import { OgCard } from "@/components/og-card";

export const alt = "AktifKoding — Engineering Guide";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function GuideOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);

  const chips: string[] = [];
  if (guide) {
    chips.push(guide.category);
    chips.push(`${guide.readingMinutes} min read`);
    chips.push(guide.publishedAt);
  }

  return new ImageResponse(
    (
      <OgCard
        brandTagline="AktifKoding — Engineering Guides"
        title={guide?.title ?? "Panduan Teknis AktifKoding"}
        subtitle="Developer Guide & Architecture Notes"
        chips={chips}
        description={
          guide?.summary ??
          "Panduan teknis arsitektur web, integrasi pembayaran, database, dan praktik production."
        }
      />
    ),
    { ...size },
  );
}
