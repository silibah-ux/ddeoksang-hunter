import type { Metadata } from "next";
import "./globals.css";
import { LocaleProvider } from "@/lib/i18n/context";

const SITE_URL = "https://ddeoksang-hunter.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "떡상헌터 — 유튜브 떡상 영상 발굴기",
    template: "%s | 떡상헌터",
  },
  description:
    "구독자 대비 폭발한 유튜브 영상을 찾아드립니다. 소규모 채널의 숨은 떡상부터 대형 채널의 히트작까지, 떡상 점수 기반 데이터 분석.",
  alternates: { canonical: "/" },
  keywords: [
    "떡상",
    "떡상헌터",
    "유튜브",
    "바이럴",
    "아웃라이어",
    "콘텐츠 분석",
    "크리에이터 도구",
    "YouTube analytics",
  ],
  openGraph: {
    title: "떡상헌터",
    description: "구독자 대비 폭발한 유튜브 영상을 찾아드립니다",
    locale: "ko_KR",
    type: "website",
    siteName: "떡상헌터",
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: "떡상헌터",
    description: "구독자 대비 폭발한 유튜브 영상을 찾아드립니다",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0a0a0e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="antialiased">
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
