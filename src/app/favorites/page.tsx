"use client";

import { useState, useMemo } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { VideoGrid } from "@/components/video/video-grid";
import { VideoDetailModal } from "@/components/video/video-detail-modal";
import { useFavorites } from "@/hooks/use-favorites";
import type { Video, SortOption } from "@/types";
import { SORT_OPTIONS } from "@/lib/constants";

export default function FavoritesPage() {
  const { favorites, hydrated, clearAll, count } = useFavorites();
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [sort, setSort] = useState<SortOption>("outlier");

  const sortedVideos = useMemo(() => {
    const videos = favorites.map((f) => f.video);
    switch (sort) {
      case "outlier":
        return [...videos].sort((a, b) => b.outlierScore - a.outlierScore);
      case "views":
        return [...videos].sort((a, b) => b.viewCount - a.viewCount);
      case "engagement":
        return [...videos].sort((a, b) => b.engagementRate - a.engagementRate);
      case "recent":
        return [...videos].sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
      default:
        return videos;
    }
  }, [favorites, sort]);

  const handleClearAll = () => {
    if (confirm(`즐겨찾기 ${count}개를 모두 삭제할까요?`)) {
      clearAll();
    }
  };

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Header — SSR에서도 렌더링되도록 hydrated 체크 제거 */}
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            내 사냥 노트 📝
          </h1>
          <p className="mt-1.5 text-sm text-[rgba(255,255,255,0.35)]">
            {hydrated ? `저장한 떡상 영상 ${count}개` : "로딩 중..."}
          </p>
        </div>

        {!hydrated && (
          <div className="py-20 text-center text-[rgba(255,255,255,0.3)]">
            저장된 영상을 불러오는 중입니다...
          </div>
        )}
        {hydrated && (<>


        {/* Controls */}
        {count > 0 && (
          <div className="flex items-center justify-between gap-3">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortOption)}
              className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent-red"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#0a0a0e] text-white">
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              onClick={handleClearAll}
              className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-sm text-[rgba(255,255,255,0.5)] transition-colors hover:border-accent-red/30 hover:text-accent-red"
            >
              전체 삭제
            </button>
          </div>
        )}

        {/* Empty state */}
        {count === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="text-5xl">🎯</div>
            <p className="mt-4 text-lg font-medium text-[rgba(255,255,255,0.45)]">
              아직 잡은 떡상이 없어요
            </p>
            <p className="mt-2 text-sm text-[rgba(255,255,255,0.25)]">
              영상 카드의 하트 아이콘으로 사냥감을 저장해보세요
            </p>
            <a
              href="/"
              className="mt-6 rounded-xl border border-accent-red/30 bg-accent-red/5 px-6 py-2.5 text-sm font-medium text-accent-red transition-colors hover:bg-accent-red/10"
            >
              떡상 사냥 시작
            </a>
          </div>
        ) : (
          <VideoGrid
            videos={sortedVideos}
            loading={false}
            onVideoClick={setSelectedVideo}
          />
        )}
        </>)}
      </div>

      <VideoDetailModal
        video={selectedVideo}
        open={!!selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    </MainLayout>
  );
}
