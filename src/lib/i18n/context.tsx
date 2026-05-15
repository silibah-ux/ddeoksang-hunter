"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { messages, type Locale, type Messages } from "./messages";

const STORAGE_KEY = "outlierscope:locale:v1";
const DEFAULT_LOCALE: Locale = "ko";

interface LocaleContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  toggle: () => void;
  t: Messages;
  hydrated: boolean;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function readStored(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === "ko" || raw === "en" ? raw : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage after mount to avoid SSR mismatch
  useEffect(() => {
    setLocaleState(readStored());
    setHydrated(true);
  }, []);

  // Keep <html lang> in sync for accessibility / SEO
  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.lang = locale;
  }, [locale, hydrated]);

  // Cross-tab sync
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && (e.newValue === "ko" || e.newValue === "en")) {
        setLocaleState(e.newValue);
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // Quota / private mode — non-fatal
    }
  }, []);

  const toggle = useCallback(() => {
    setLocale(locale === "ko" ? "en" : "ko");
  }, [locale, setLocale]);

  const value: LocaleContextValue = {
    locale,
    setLocale,
    toggle,
    t: messages[locale],
    hydrated,
  };

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside <LocaleProvider>");
  return ctx;
}

/**
 * For static label objects (e.g., CATEGORIES, SORT_OPTIONS) that have both
 * `label` (ko) and optional `labelEn` (en). Returns the right one.
 */
export function useLabel() {
  const { locale } = useLocale();
  return <T extends { label: string; labelEn?: string }>(opt: T): string =>
    locale === "en" && opt.labelEn ? opt.labelEn : opt.label;
}
