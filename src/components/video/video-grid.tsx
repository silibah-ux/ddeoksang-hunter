"use client";

import type { Video } from "@/types";
import { VideoCard } from "./video-card";
import { VideoCardSkeleton } from "./video-card-skeleton";

interface VideoGridProps {
  videos: Video[];
  loading: boolean;
  onVideoClick: (video: Video) => void;
}

export function VideoGrid({ videos, loading, onVideoClick }: VideoGridProps) {
  if (!loading && videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="text-4xl">🎯</div>
        <p className="mt-3 text-lg font-medium text-[rgba(255,255,255,0.45)]">
          사냥한 떡상 영상이 없습니다
        </p>
        <p className="mt-1 text-sm text-[rgba(255,255,255,0.25)]">
          필터를 완화하거나 다른 키워드로 시도해보세요
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {videos.map((video) => (
        <VideoCard key={video.id} video={video} onClick={onVideoClick} />
      ))}
      {loading &&
        Array.from({ length: 8 }).map((_, i) => (
          <VideoCardSkeleton key={`skeleton-${i}`} />
        ))}
    </div>
  );
}
