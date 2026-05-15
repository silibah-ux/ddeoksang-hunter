"use client";

import { useEffect, useMemo, useState } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { VideoGrid } from "@/components/video/video-grid";
import { VideoDetailModal } from "@/components/video/video-detail-modal";
import type { Video, SortOption } from "@/types";
import { SORT_OPTIONS, ITEMS_PER_PAGE } from "@/lib/constants";

interface CuratedResponse {
  videos: Video[];
  totalCount: number;
  hasMore: boolean;
  source?: string;
  error?: string;
  detail?: string;
}

export default function CuratedPage() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [sort, setSort] = useState<SortOption>("outlier");
  const [minScore, setMinScore] = useState(30);
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_PAGE);

  useEffect(() => {
    setLoading(true);
    setError(null);
    fetch(`/api/videos/curated?minScore=${minScore}&limit=100`)
      .then(async (res) => {
        const data = (await res.json()) as CuratedResponse;
        if (!res.ok) throw new Error(data.error || "조회 실패");
        return data;
      })
      .then((data) => {
        setVideos(data.videos);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : String(err));
        setLoading(false);
      });
  }, [minScore]);

  const sortedVideos = useMemo(() => {
    const arr = [...videos];
    switch (sort) {
      case "outlier":
        arr.sort((a, b) => b.outlierScore - a.outlierScore);
        break;
      case "views":
        arr.sort((a, b) => b.viewCount - a.viewCount);
        break;
      case "engagement":
        arr.sort((a, b) => b.engagementRate - a.engagementRate);
        break;
      case "recent":
        arr.sort(
          (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
        );
        break;
    }
    return arr;
  }, [videos, sort]);

  const displayed = sortedVideos.slice(0, displayCount);
  const hasMore = displayCount < sortedVideos.length;

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Hero */}
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            오늘의 떡상 🔥
          </h1>
          <p className="mt-1.5 text-sm text-[rgba(255,255,255,0.35)]">
            매일 자동 수집되는 고품질 떡상 영상 모음
          </p>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3">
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
          <select
            value={minScore}
            onChange={(e) => setMinScore(Number(e.target.value))}
            className="rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-accent-red"
          >
            <option value="30" className="bg-[#0a0a0e] text-white">점수 30+</option>
            <option value="50" className="bg-[#0a0a0e] text-white">점수 50+ (HIGH)</option>
            <option value="100" className="bg-[#0a0a0e] text-white">점수 100+ (MEGA)</option>
          </select>
          {!loading && !error && (
            <span className="ml-auto text-xs text-[rgba(255,255,255,0.25)]">
              {sortedVideos.length}개 수집됨
            </span>
          )}
        </div>

        {/* Error state */}
        {error && (
          <div className="rounded-xl border border-accent-red/30 bg-accent-red/10 p-6 text-center">
            <p className="text-2xl">⏳</p>
            <p className="mt-2 text-sm font-medium text-accent-red">{error}</p>
            <p className="mt-2 text-xs text-[rgba(255,255,255,0.4)]">
              큐레이션 데이터는 매일 자정(UTC 18:00 = KST 03:00)에 자동 수집됩니다.
              <br />
              첫 수집이 완료되지 않았다면 빈 상태로 보일 수 있어요.
            </p>
          </div>
        )}

        {/* Grid */}
        {!error && (
          <>
            <VideoGrid
              videos={displayed}
              loading={loading}
              onVideoClick={setSelectedVideo}
            />

            {hasMore && !loading && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={() => setDisplayCount((n) => n + ITEMS_PER_PAGE)}
                  className="rounded-xl border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-8 py-3 text-sm font-medium text-[rgba(255,255,255,0.6)] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-white"
                >
                  더 보기
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <VideoDetailModal
        video={selectedVideo}
        open={!!selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    </MainLayout>
  );
}
