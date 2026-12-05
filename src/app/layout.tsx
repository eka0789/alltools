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
import { LanguageProvider } from "@/lib/i18n";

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

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AktifKoding — Developer Tools Pro",
    template: "%s | AktifKoding",
  },
  description:
    "Search hundreds of curated developer tools, resources, services, documentation and AI tools. One search for every developer need.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  keywords: [
    "developer tools",
    "dev tools directory",
    "API testing tools",
    "JSON formatter",
    "regex tester",
    "AI coding tools",
    "developer resources",
  ],
  openGraph: {
    type: "website",
    siteName: "AktifKoding",
    title: "AktifKoding — Developer Tools Pro",
    description:
      "Everything developers need, in one place. Search hundreds of curated tools, resources and AI services.",
    url: siteUrl,
  },
  // No twitter.title/description here: X cards fall back to the per-page
  // og:title/og:description, so tool/category/glossary cards get specific
  // copy instead of this root default everywhere.
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

const themeScript = `
(function() {
  try {
    var t = localStorage.getItem('alltools-theme');
    if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${fontSans.variable} ${fontMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Native form controls, scrollbars and autofill follow in dark mode */}
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0a0a0c" />
      </head>
      <body className="min-h-screen flex flex-col">
        <LanguageProvider>
          <AnnouncementBanner />
          <HideOnAdmin>
            <Navbar />
          </HideOnAdmin>
          <main className="flex-1">{children}</main>
          <HideOnAdmin>
            <Footer />
            <CompareTray />
            <ChatWidget />
            <AccountSync />
            <ReferralTracker />
            <SiteVisitTracker />
            <SmoothScroll />
          </HideOnAdmin>
          <ServiceWorkerRegistration />
          <Analytics />
        </LanguageProvider>
      </body>
    </html>
  );
}
