"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useFavorites } from "@/hooks/use-favorites";
import { useLocale } from "@/lib/i18n/context";
import { Logo } from "./logo";

export function Header() {
  const pathname = usePathname();
  const { count, hydrated } = useFavorites();
  const { t, locale, toggle, hydrated: localeHydrated } = useLocale();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[rgba(255,255,255,0.06)] bg-[#0a0a0e]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-3 sm:px-4">
        <Link href="/" className="flex items-center gap-1.5 sm:gap-2">
          <Logo size={28} />
          <span className="text-lg font-extrabold tracking-tight text-white sm:text-xl">
            떡상<span className="text-accent-red">헌터</span>
          </span>
          <span className="hidden rounded-full bg-accent-red/15 px-2 py-0.5 text-[10px] font-bold text-accent-red sm:inline">
            BETA
          </span>
        </Link>

        <nav className="ml-auto flex items-center gap-0.5 sm:gap-1">
          <Link
            href="/"
            aria-label={t.nav.explore}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors sm:px-3 ${
              pathname === "/"
                ? "bg-[rgba(255,255,255,0.06)] text-white"
                : "text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.04)] hover:text-white"
            }`}
          >
            <SearchIcon />
            <span className="hidden sm:inline">{t.nav.explore}</span>
          </Link>
          <Link
            href="/curated"
            aria-label={t.nav.curated}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors sm:px-3 ${
              pathname === "/curated"
                ? "bg-[rgba(255,255,255,0.06)] text-white"
                : "text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.04)] hover:text-white"
            }`}
          >
            <SparkleIcon />
            <span className="hidden sm:inline">{t.nav.curated}</span>
          </Link>
          <Link
            href="/favorites"
            aria-label={t.nav.favorites}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors sm:px-3 ${
              pathname === "/favorites"
                ? "bg-[rgba(255,255,255,0.06)] text-white"
                : "text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.04)] hover:text-white"
            }`}
          >
            <HeartIcon />
            <span className="hidden sm:inline">{t.nav.favorites}</span>
            {hydrated && count > 0 && (
              <span className="ml-0.5 rounded-full bg-accent-red/20 px-1.5 text-[10px] font-semibold text-accent-red">
                {count}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={toggle}
            aria-label={t.nav.toggleLocale}
            title={t.nav.toggleLocale}
            className="ml-1 flex h-7 items-center gap-1 rounded-lg border border-[rgba(255,255,255,0.08)] bg-[rgba(255,255,255,0.03)] px-2 text-[11px] font-semibold uppercase text-[rgba(255,255,255,0.7)] transition-colors hover:bg-[rgba(255,255,255,0.08)] hover:text-white sm:ml-2"
          >
            <GlobeIcon />
            {/* 클릭 시 전환될 대상 언어를 표시 (target convention) */}
            <span>{localeHydrated && locale === "en" ? "KO" : "EN"}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}

function HeartIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" strokeWidth="0">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" strokeWidth="0">
      <path d="M12 2l2.4 7.4L22 12l-7.6 2.6L12 22l-2.4-7.4L2 12l7.6-2.6L12 2z" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
