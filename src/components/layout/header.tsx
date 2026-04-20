"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useFavorites } from "@/hooks/use-favorites";
import { Logo } from "./logo";

export function Header() {
  const pathname = usePathname();
  const { count, hydrated } = useFavorites();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[rgba(255,255,255,0.06)] bg-[#0a0a0e]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center px-4">
        <Link href="/" className="flex items-center gap-2">
          <Logo size={28} />
          <span className="text-xl font-extrabold tracking-tight text-white">
            떡상<span className="text-accent-red">헌터</span>
          </span>
          <span className="ml-1.5 rounded-full bg-accent-red/15 px-2 py-0.5 text-[10px] font-bold text-accent-red">
            BETA
          </span>
        </Link>

        <nav className="ml-auto flex items-center gap-1">
          <Link
            href="/"
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
              pathname === "/"
                ? "bg-[rgba(255,255,255,0.06)] text-white"
                : "text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.04)] hover:text-white"
            }`}
          >
            탐색
          </Link>
          <Link
            href="/curated"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
              pathname === "/curated"
                ? "bg-[rgba(255,255,255,0.06)] text-white"
                : "text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.04)] hover:text-white"
            }`}
          >
            <SparkleIcon />
            큐레이션
          </Link>
          <Link
            href="/favorites"
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
              pathname === "/favorites"
                ? "bg-[rgba(255,255,255,0.06)] text-white"
                : "text-[rgba(255,255,255,0.5)] hover:bg-[rgba(255,255,255,0.04)] hover:text-white"
            }`}
          >
            <HeartIcon />
            즐겨찾기
            {hydrated && count > 0 && (
              <span className="ml-0.5 rounded-full bg-accent-red/20 px-1.5 text-[10px] font-semibold text-accent-red">
                {count}
              </span>
            )}
          </Link>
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
