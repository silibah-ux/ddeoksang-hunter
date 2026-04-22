"use client";

import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[rgba(255,255,255,0.06)] py-6">
      <div className="mx-auto max-w-7xl space-y-3 px-4">
        <div className="flex flex-col items-center gap-2 text-center text-[11px] text-[rgba(255,255,255,0.25)] sm:flex-row sm:justify-between sm:gap-3 sm:text-left">
          <p>
            © 2026 떡상헌터 · YouTube 공식 파트너 아님 · 모든 영상은 YouTube 소유
          </p>
          <p>
            데이터 보관: 90일 미갱신 영상 자동 삭제 · 새로고침: 24시간
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] sm:justify-end">
          <Link
            href="/privacy"
            className="text-[rgba(255,255,255,0.4)] transition-colors hover:text-white"
          >
            개인정보처리방침
          </Link>
          <span className="text-[rgba(255,255,255,0.15)]">·</span>
          <Link
            href="/terms"
            className="text-[rgba(255,255,255,0.4)] transition-colors hover:text-white"
          >
            이용약관
          </Link>
          <span className="text-[rgba(255,255,255,0.15)]">·</span>
          <a
            href="mailto:silibah@gmail.com"
            className="text-[rgba(255,255,255,0.4)] transition-colors hover:text-white"
          >
            문의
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
