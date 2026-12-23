import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar";
import { AnnouncementBanner } from "@/components/announcement-banner";
import { HideOnAdmin } from "@/components/hide-on-admin";
import { Footer } from "@/components/footer";
import { ChatWidget } from "@/components/chat/chat-widget";
import { CompareTray } from "@/components/compare-tray";
import { ServiceWorkerRegistration } from "@/components/sw-register";
import { AccountSync } from "@/components/account-sync";
import { Analytics } from "@/components/analytics";
import { SiteVisitTracker } from "@/components/site-visit-tracker";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ReferralTracker } from "@/components/referral-tracker";
import { MonetagTag } from "@/components/monetag-tag";
import { AdsenseTag } from "@/components/adsense-tag";
import { LanguageProvider } from "@/lib/i18n";
import { SITE_BRAND, getSiteUrl } from "@/lib/site";

const fontSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE_BRAND.name} — ${SITE_BRAND.category}`,
    template: `%s | ${SITE_BRAND.name}`,
  },
  description:
    "AktifKoding is your complete developer tools and AI productivity platform. Search 800+ curated dev tools, run browser-only code generators, download production templates, and ship safer code with AI Code Review.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  keywords: [
    "AktifKoding",
    "developer tools",
    "dev tools directory",
    "AI productivity platform",
    "boilerplate generator",
    "AI code review",
    "API testing tools",
    "project templates",
    "developer resources",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_BRAND.name,
    title: `${SITE_BRAND.name} — ${SITE_BRAND.category}`,
    description: SITE_BRAND.description,
    url: `${siteUrl}/`,
  },
  // No twitter.title/description here: X cards fall back to the per-page
  // og:title/og:description, so tool/category/glossary cards get specific
  // copy instead of this root default everywhere.
  twitter: { card: "summary_large_image" },
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/feed.xml",
    },
  },
};

const themeScript = `
(function() {
  try {
    var t = localStorage.getItem('alltools-theme');
    if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
    var l = localStorage.getItem('aktifkoding_lang');
    if (l === 'id' || l === 'en') {
      document.documentElement.lang = l;
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Native form controls, scrollbars and autofill follow in dark mode */}
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0c" />
        <meta name="google-adsense-account" content="ca-pub-4910251245800972" />
      </head>
      <body className="min-h-screen flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-accent-foreground focus:shadow-lg"
        >
          Skip to main content
        </a>
        <LanguageProvider>
          <AnnouncementBanner />
          <HideOnAdmin>
            <Navbar />
          </HideOnAdmin>
          <main id="main-content" className="flex-1">{children}</main>
          <HideOnAdmin>
            <Footer />
            <CompareTray />
            <ChatWidget />
            <AccountSync />
            <ReferralTracker />
            <SiteVisitTracker />
            <SmoothScroll />
            <Analytics />
            <AdsenseTag />
            <MonetagTag />
          </HideOnAdmin>
          <ServiceWorkerRegistration />
        </LanguageProvider>
      </body>
    </html>
  );
}
