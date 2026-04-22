import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "오늘의 떡상",
  description:
    "매일 자동 수집되는 고품질 떡상 영상 모음. 채널 규모 대비 폭발한 유튜브 영상을 API 소모 없이 탐색하세요.",
  alternates: {
    canonical: "/curated",
  },
};

export default function CuratedLayout({ children }: { children: React.ReactNode }) {
  return children;
}
