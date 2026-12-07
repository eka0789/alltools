"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, FolderKanban, Heart, Plus, Search, Sparkles, UserRound, X } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";
import { CommandPalette } from "./command-palette";
import { NotificationBell } from "./project-orders/notification-bell";
import { useFavorites } from "@/lib/client-store";
import { useLanguage } from "@/lib/i18n";

const PRIMARY_LINKS = [
  { href: "/categories", labelKey: "nav.categories" },
  { href: "/templates", labelKey: "nav.templates" },
  { href: "/generators", labelKey: "nav.generators" },
  { href: "/ai-review", labelKey: "nav.ai_review" },
  { href: "/order", labelKey: "nav.order" },
  { href: "/pricing", labelKey: "nav.pricing", proBadge: true },
];

const MORE_LINKS = [
  { href: "/guides", labelKey: "more.guides", descKey: "more.guides_desc" },
  { href: "/snippets", labelKey: "more.snippets", descKey: "more.snippets_desc" },
  { href: "/portfolio", labelKey: "more.portfolio", descKey: "more.portfolio_desc" },
  { href: "/collections", labelKey: "more.collections", descKey: "more.collections_desc" },
  { href: "/stacks", labelKey: "more.stacks", descKey: "more.stacks_desc" },
  { href: "/glossary", labelKey: "more.glossary", descKey: "more.glossary_desc" },
  { href: "/affiliates", labelKey: "more.affiliates", descKey: "more.affiliates_desc" },
  { href: "/whats-new", labelKey: "more.whats_new", descKey: "more.whats_new_desc" },
  { href: "/developers", labelKey: "more.developers", descKey: "more.developers_desc" },
  { href: "/about", labelKey: "more.about", descKey: "more.about_desc" },
  { href: "/contact", labelKey: "more.contact", descKey: "more.contact_desc" },
];

// Shared hit area for compact header controls: 44×44 on mobile, 32×32 from
// md up. Keeping the icon visually small while the target stays tappable.
const HEADER_ICON =
  "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-accent hover:text-accent md:h-8 md:w-8";

function Wordmark() {
  return (
    <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5">
      <Image
        src="/logo.png"
        alt="AktifKoding Logo"
        width={28}
        height={28}
        fetchPriority="high"
        loading="eager"
        className="h-7 w-7 shrink-0 rounded-lg object-cover"
      />
      <span className="truncate text-[15px] font-semibold tracking-tight">
        AktifKoding
      </span>
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  // Reset open layers during render when the route changes (supported React
  // pattern) so browser back/forward also closes them without an effect.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
    setMoreOpen(false);
  }
  const [signedIn, setSignedIn] = useState(false);
  const [favorites] = useFavorites();
  const moreRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkHint = () =>
      setSignedIn(
        typeof document !== "undefined" &&
          document.cookie.split(";").some((c) => c.trim().startsWith("at_logged_in=1")),
      );
    checkHint();
  }, [pathname]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Mobile sheet: Escape closes, background scroll locks and is restored,
  // and focus moves to the visible close button while it is open.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      // Keep Tab cycling inside the modal sheet.
      if (e.key !== "Tab" || !sheetRef.current) return;
      const focusable = sheetRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Escape also closes the desktop "Explore" dropdown.
  useEffect(() => {
    if (!moreOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMoreOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  if (pathname?.startsWith("/admin")) {
    return <CommandPalette />;
  }

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));
  const moreIsActive = MORE_LINKS.some((l) => isActive(l.href));

  return (
    <>
      <CommandPalette />
      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4">
          <Wordmark />
          <nav className="hidden items-center gap-0.5 xl:flex" aria-label="Main navigation">
            {PRIMARY_LINKS.map((l) => {
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-sm transition-colors xl:px-2.5 ${
                    active
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {t(l.labelKey)}
                  {l.proBadge && (
                    <span className="rounded-full bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-accent">
                      Pro
                    </span>
                  )}
                </Link>
              );
            })}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen(!moreOpen)}
                aria-expanded={moreOpen}
                aria-haspopup="true"
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-sm transition-colors xl:px-2.5 ${
                  moreIsActive || moreOpen
                    ? "bg-accent-soft font-medium text-accent"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {t("nav.explore")}
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
              </button>
              {moreOpen && (
                <div className="card absolute left-0 top-full z-50 mt-2 w-60 p-1.5 shadow-xl">
                  {MORE_LINKS.map((m) => (
                    <Link
                      key={m.href}
                      href={m.href}
                      onClick={() => setMoreOpen(false)}
                      className={`block rounded-lg px-3 py-2 transition-colors ${
                        isActive(m.href) ? "bg-accent-soft text-accent" : "hover:bg-muted"
                      }`}
                    >
                      <span className="block text-sm font-medium">{t(m.labelKey)}</span>
                      <span className="block text-xs text-muted-foreground">{t(m.descKey)}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event("alltools:open-palette"))}
              aria-label="Search (Ctrl/Cmd+K)"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-border px-0 text-xs text-muted-foreground transition-colors hover:border-accent hover:text-foreground md:h-8 md:w-auto md:px-2.5"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">{t("nav.search")}</span>
              <kbd className="hidden rounded border border-border bg-muted px-1 font-mono text-[10px] xl:inline">
                ⌘K
              </kbd>
            </button>
            <Link
              href="/favorites"
              aria-label={`Your shortlist (${favorites.length} saved tools)`}
              className={`${HEADER_ICON} relative !hidden md:!inline-flex`}
            >
              <Heart className={`h-3.5 w-3.5 ${favorites.length > 0 ? "fill-accent text-accent" : ""}`} />
              {favorites.length > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[9px] font-bold text-accent-foreground">
                  {favorites.length > 9 ? "9+" : favorites.length}
                </span>
              )}
            </Link>
            <div className="hidden md:block">
              <NotificationBell signedIn={signedIn} />
            </div>
            {signedIn && (
              <Link
                href="/dashboard"
                aria-label="Dashboard Proyek"
                title="Dashboard Proyek & Live Chat"
                className={`${HEADER_ICON} relative !hidden md:!inline-flex ${
                  isActive("/dashboard") ? "!border-accent !bg-accent-soft !text-accent" : ""
                }`}
              >
                <FolderKanban className="h-3.5 w-3.5" />
              </Link>
            )}
            <Link
              href={signedIn ? "/account" : "/login"}
              aria-label={signedIn ? "My Account" : "Sign in to sync your shortlist"}
              title={signedIn ? "My Account & Pro" : "Sign in"}
              className={`${HEADER_ICON} relative !hidden md:!inline-flex ${
                isActive("/account") || isActive("/login")
                  ? "!border-accent !bg-accent-soft !text-accent"
                  : ""
              }`}
            >
              <UserRound className="h-3.5 w-3.5" />
            </Link>
            <div className="hidden md:block">
              <LanguageToggle />
            </div>
            <ThemeToggle />
            <Link
              href="/submit"
              className="btn-primary hidden h-8 shrink-0 whitespace-nowrap !px-3 !py-0 !text-xs xl:inline-flex"
            >
              <Plus className="h-3.5 w-3.5" />
              {t("nav.submit")}
            </Link>
            <button
              type="button"
              aria-label={open ? "Close menu" : "Toggle menu"}
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen(!open)}
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-accent hover:text-foreground xl:hidden"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                {open ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
              </svg>
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div
          className="fixed inset-0 z-[60] xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-menu-title"
        >
          <button
            type="button"
            aria-label="Close menu"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/50 backdrop-blur-sm"
          />
          <div
            ref={sheetRef}
            className="absolute inset-x-0 top-0 max-h-[100dvh] overflow-y-auto border-b border-border bg-background shadow-2xl"
          >
            <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-3 sm:px-4">
              <p id="mobile-menu-title" className="text-sm font-semibold">
                Menu
              </p>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-accent hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav
              id="mobile-menu"
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-6xl flex-col gap-0.5 px-3 pb-8 sm:px-4"
            >
              {PRIMARY_LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-11 items-center justify-between rounded-lg px-3 py-2 text-sm ${
                    isActive(l.href)
                      ? "bg-accent-soft font-medium text-accent"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span>{t(l.labelKey)}</span>
                  {l.proBadge && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-semibold text-accent">
                      <Sparkles className="h-2.5 w-2.5" /> Pro
                    </span>
                  )}
                </Link>
              ))}
              <div className="my-2 border-t border-border" />
              <div className="grid grid-cols-1 gap-x-2 sm:grid-cols-2">
                {MORE_LINKS.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm ${
                      isActive(l.href)
                        ? "bg-accent-soft font-medium text-accent"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    {t(l.labelKey)}
                  </Link>
                ))}
              </div>
              <div className="my-2 border-t border-border" />
              <Link
                href={signedIn ? "/account" : "/login"}
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                {signedIn ? "My Account & Pro" : "Sign in"}
              </Link>
              <Link
                href="/dashboard"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Dashboard Proyek
              </Link>
              {signedIn && (
                <Link
                  href="/dashboard/notifications"
                  onClick={() => setOpen(false)}
                  className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Notifikasi
                </Link>
              )}
              <Link
                href="/favorites"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Your shortlist{favorites.length > 0 ? ` (${favorites.length})` : ""}
              </Link>
              <Link
                href="/compare"
                onClick={() => setOpen(false)}
                className="flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                Compare tools
              </Link>
              <div className="mt-1 flex min-h-11 items-center justify-between rounded-lg px-3">
                <span className="text-sm text-muted-foreground">Bahasa / Language</span>
                <LanguageToggle />
              </div>
              <Link
                href="/submit"
                onClick={() => setOpen(false)}
                className="btn-primary mt-2 min-h-11 w-full"
              >
                Submit Tool
              </Link>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
