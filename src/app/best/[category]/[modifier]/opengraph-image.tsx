import { ImageResponse } from "next/og";
import { getSeoLandingPage } from "@/lib/programmatic-seo";
import { OgCard } from "@/components/og-card";

export const alt = "AktifKoding — Best Developer Tools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function BestCategoryOgImage({
  params,
}: {
  params: Promise<{ category: string; modifier: string }>;
}) {
  const { category, modifier } = await params;
  const page = getSeoLandingPage(category, modifier);

  const chips: string[] = [];
  if (page) {
    chips.push(page.categoryName);
    chips.push(page.modifierLabel);
    chips.push(`${page.total} curated tools`);
  }

  return new ImageResponse(
    (
      <OgCard
        brandTagline="AktifKoding — Curated Rankings"
        title={page?.title ?? "Best Developer Tools"}
        subtitle={page?.categoryName ?? "Curated Directory"}
        chips={chips}
        description={
          page?.metaDescription ??
          "Daftar terkurasi developer tools terbaik berdasarkan kategori, lisensi open source, dan self-hosting."
        }
      />
    ),
    { ...size },
  );
}
