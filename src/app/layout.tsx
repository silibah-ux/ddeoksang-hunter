import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "OutlierScope — YouTube Outlier Video Discovery",
  description:
    "구독자 대비 비정상적으로 높은 성과를 기록한 유튜브 아웃라이어 영상을 발견하세요. 데이터 기반 콘텐츠 인사이트.",
  keywords: [
    "유튜브",
    "아웃라이어",
    "바이럴",
    "콘텐츠 분석",
    "YouTube analytics",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={cn("font-sans", geist.variable)}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
