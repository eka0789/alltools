"use client";

import { useLanguage } from "@/lib/i18n";

export function LocalizedText({
  id,
  en,
}: {
  id: string;
  en: string;
}) {
  const { lang } = useLanguage();
  return <>{lang === "id" ? id : en}</>;
}
