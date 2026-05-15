"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/context";

export function Footer() {
  const { t } = useLocale();
  return (
    <footer className="mt-auto border-t border-[rgba(255,255,255,0.06)] py-6">
      <div className="mx-auto max-w-7xl space-y-3 px-4">
        <div className="flex flex-col items-center gap-2 text-center text-[11px] text-[rgba(255,255,255,0.25)] sm:flex-row sm:justify-between sm:gap-3 sm:text-left">
          <p>{t.footer.copyright}</p>
          <p>{t.footer.retentionNote}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] sm:justify-end">
          <Link
            href="/privacy"
            className="text-[rgba(255,255,255,0.4)] transition-colors hover:text-white"
          >
            {t.footer.privacy}
          </Link>
          <span className="text-[rgba(255,255,255,0.15)]">·</span>
          <Link
            href="/terms"
            className="text-[rgba(255,255,255,0.4)] transition-colors hover:text-white"
          >
            {t.footer.terms}
          </Link>
          <span className="text-[rgba(255,255,255,0.15)]">·</span>
          <a
            href="mailto:silibah@gmail.com"
            className="text-[rgba(255,255,255,0.4)] transition-colors hover:text-white"
          >
            {t.footer.contact}
          </a>
          <span className="text-[rgba(255,255,255,0.15)]">·</span>
          <a
            href="https://github.com/silibah-ux/ddeoksang-hunter"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[rgba(255,255,255,0.4)] transition-colors hover:text-white"
          >
            GitHub
          </a>
        </div>
      </div>
    </footer>
  );
}
