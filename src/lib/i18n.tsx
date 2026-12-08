"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";

export type Lang = "id" | "en";

const STORAGE_KEY = "aktifkoding_lang";
const LANG_EVENT = "aktifkoding-lang-change";

const DICTIONARY: Record<string, { id: string; en: string }> = {
  "nav.categories": { id: "Kategori", en: "Categories" },
  "nav.templates": { id: "Template", en: "Templates" },
  "nav.generators": { id: "Generator", en: "Generators" },
  "nav.ai_review": { id: "AI Review", en: "AI Review" },
  "nav.order": { id: "Order Proyek", en: "Order Project" },
  "nav.pricing": { id: "Harga", en: "Pricing" },
  "nav.explore": { id: "Jelajahi", en: "Explore" },
  "nav.submit": { id: "Kirim Tool", en: "Submit Tool" },
  "nav.search": { id: "Cari…", en: "Search…" },
  "more.collections": { id: "Koleksi", en: "Collections" },
  "more.collections_desc": { id: "Paket pilihan terkurasi", en: "Curated starter packs" },
  "more.stacks": { id: "Stack Explorer", en: "Stack Explorer" },
  "more.stacks_desc": { id: "Toolbox per tech stack", en: "Toolbox by tech stack" },
  "more.glossary": { id: "Glosarium", en: "Glossary" },
  "more.glossary_desc": { id: "Istilah developer praktis", en: "Developer terms explained" },
  "more.guides": { id: "Panduan Teknis", en: "Technical Guides" },
  "more.guides_desc": { id: "Artikel & arsitektur web", en: "Engineering & architecture guides" },
  "more.snippets": { id: "Code Snippets & AI Rules", en: "Code Snippets & AI Rules" },
  "more.snippets_desc": { id: "Snippet & .cursorrules siap salin", en: "Verified snippets & AI rules" },
  "more.portfolio": { id: "Portofolio", en: "Portfolio" },
  "more.portfolio_desc": { id: "Studi kasus & testimoni", en: "Case studies & client reviews" },
  "more.affiliates": { id: "Affiliate", en: "Affiliates" },
  "more.affiliates_desc": { id: "Komisi 20% per referral", en: "Earn 20% referral commission" },
  "more.whats_new": { id: "Terbaru", en: "What's New" },
  "more.whats_new_desc": { id: "Penambahan katalog terbaru", en: "Newest catalog additions" },
  "more.developers": { id: "API & CLI", en: "API, MCP & CLI" },
  "more.developers_desc": { id: "JSON API, IDE MCP & CLI", en: "JSON API, IDE MCP & CLI" },
  "more.about": { id: "Tentang", en: "About" },
  "more.about_desc": { id: "Tentang & kebijakan data", en: "About & data policy" },
  "more.contact": { id: "Kontak & Support", en: "Contact & Support" },
  "more.contact_desc": { id: "Form kontak, email & call", en: "Contact form, email & call" },
  "home.cta_explore": { id: "Jelajahi Direktori Tools", en: "Explore Tools Directory" },
  "home.cta_review": { id: "Coba AI Code Review", en: "Try AI Code Review" },
  "home.cta_order": { id: "Order Proyek Kustom", en: "Order Custom Project" },
  "home.trust_eyebrow": { id: "Dibangun untuk Alur Kerja Nyata", en: "Built for Real Engineering Workflows" },
  "home.trust_title": { id: "Mengapa developer memilih AktifKoding", en: "Why developers choose AktifKoding" },
  "home.ready_title": { id: "Siap membangun lebih cepat bersama AktifKoding?", en: "Ready to build faster with AktifKoding?" },
  "footer.directory": { id: "Direktori", en: "Directory" },
  "footer.platform": { id: "Platform & Tools", en: "Platform & Tools" },
  "footer.company": { id: "Perusahaan & Legal", en: "Company & Legal" },
  "footer.contact": { id: "Kontak & Support", en: "Contact & Support" },
  "footer.privacy": { id: "Kebijakan Privasi", en: "Privacy Policy" },
  "footer.terms": { id: "Syarat & Ketentuan", en: "Terms of Service" },
};

function readLangSnapshot(): Lang {
  if (typeof window === "undefined") return "id";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "en" || stored === "id") return stored;
    const cookieMatch = document.cookie.match(/(?:^|;\s*)ak_lang=(id|en)/);
    if (cookieMatch) return cookieMatch[1] as Lang;
  } catch {
    // ignore
  }
  return "id";
}

function subscribeLang(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(LANG_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(LANG_EVENT, cb);
  };
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  t: (key: string, fallback?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: "id",
  setLang: () => undefined,
  t: (key, fallback) => DICTIONARY[key]?.id ?? fallback ?? key,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, readLangSnapshot, () => "id" as Lang);

  const setLang = useCallback((next: Lang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.cookie = `ak_lang=${next}; Path=/; Max-Age=${365 * 24 * 3600}; SameSite=Lax`;
      document.documentElement.lang = next;
      window.dispatchEvent(new Event(LANG_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key: string, fallback?: string) => {
      const entry = DICTIONARY[key];
      if (!entry) return fallback ?? key;
      return entry[lang];
    },
    [lang],
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
