import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "내 사냥 노트",
  description: "저장한 떡상 영상 모음. 브라우저에 저장되어 언제든 다시 볼 수 있습니다.",
  alternates: {
    canonical: "/favorites",
  },
  // 개인 페이지이므로 검색엔진 인덱싱 제외
  robots: { index: false, follow: false },
};

export default function FavoritesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
