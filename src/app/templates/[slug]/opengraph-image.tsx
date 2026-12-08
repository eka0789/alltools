import { ImageResponse } from "next/og";
import { getTemplate } from "@/data/templates";
import { formatIdr } from "@/lib/products";
import { OgCard } from "@/components/og-card";

export const alt = "AktifKoding — Project Template";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function TemplateOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const tpl = getTemplate(slug);

  const chips: string[] = [];
  if (tpl) {
    chips.push(tpl.priceIdr === 0 ? "Free" : formatIdr(tpl.priceIdr));
    if (tpl.version) chips.push(`v${tpl.version}`);
    chips.push(...tpl.tags.slice(0, 2));
  }

  return new ImageResponse(
    (
      <OgCard
        brandTagline="AktifKoding — Production Templates"
        title={tpl?.name ?? "AktifKoding Template"}
        subtitle="Ready-to-ship Starter Pack"
        chips={chips}
        description={
          tpl?.tagline ??
          "Template proyek siap produksi untuk Next.js, TypeScript, Drizzle ORM, dan pembayaran lokal."
        }
      />
    ),
    { ...size },
  );
}
