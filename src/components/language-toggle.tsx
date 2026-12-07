"use client";

import { useLanguage } from "@/lib/i18n";

export function LanguageToggle() {
  const { lang, setLang } = useLanguage();
  const next = lang === "id" ? "en" : "id";

  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      aria-label={`Switch language to ${next.toUpperCase()}`}
      title={`Bahasa: ${lang.toUpperCase()} (klik untuk ganti)`}
      className="inline-flex h-11 min-w-11 items-center justify-center rounded-lg border border-border px-2 font-mono text-[11px] font-semibold uppercase text-muted-foreground transition-colors hover:border-accent hover:text-foreground md:h-8 md:min-w-8"
    >
      {lang}
    </button>
  );
}
