"use client";

import Image from "next/image";
import type { Video } from "@/types";
import { formatNumber, formatDuration, formatRelativeTime } from "@/lib/format";
import { OutlierBadge } from "./outlier-badge";
import { EngagementBadge } from "./engagement-badge";
import { useFavorites } from "@/hooks/use-favorites";
import { useLocale } from "@/lib/i18n/context";
import { getViewsPerDay } from "@/lib/metrics";

interface VideoCardProps {
  video: Video;
  onClick: (video: Video) => void;
}

type DurationKind = "shorts" | "longForm" | null;
function getDurationKind(seconds: number): DurationKind {
  if (seconds < 60) return "shorts";
  if (seconds >= 1200) return "longForm";
  return null;
}
const DURATION_COLOR: Record<NonNullable<DurationKind>, string> = {
  shorts: "bg-accent-purple",
  longForm: "bg-accent-blue",
};

export function VideoCard({ video, onClick }: VideoCardProps) {
  const durationKind = getDurationKind(video.durationSeconds);
  const { isFavorite, toggleFavorite, hydrated } = useFavorites();
  const favorited = hydrated && isFavorite(video.id);
  const { t } = useLocale();

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(video);
  };

  return (
    <div
      onClick={() => onClick(video)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick(video);
        }
      }}
      className="group w-full text-left rounded-card border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] transition-all duration-200 hover:scale-[1.02] hover:border-[rgba(255,255,255,0.12)] hover:bg-[rgba(255,255,255,0.06)] hover:shadow-[0_0_20px_rgba(255,45,85,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-red cursor-pointer"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video w-full overflow-hidden rounded-t-card">
        <Image
          src={video.thumbnailUrl}
          alt={video.title}
          fill
          sizes="(max-width: 480px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Duration badge */}
        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[11px] font-medium text-white">
          {formatDuration(video.durationSeconds)}
        </span>
        {/* Shorts / Long badge */}
        {durationKind && (
          <span className={`absolute top-2 left-2 rounded px-1.5 py-0.5 text-[10px] font-bold text-white ${DURATION_COLOR[durationKind]}`}>
            {durationKind === "shorts" ? t.card.shorts : t.card.longForm}
          </span>
        )}
        {/* Favorite button */}
        <button
          onClick={handleFavoriteClick}
          aria-label={favorited ? t.card.removeFavorite : t.card.addFavorite}
          className={`absolute top-2 right-2 flex size-8 items-center justify-center rounded-full backdrop-blur-sm transition-all ${
            favorited
              ? "bg-accent-red/90 text-white hover:bg-accent-red"
              : "bg-black/50 text-white/70 hover:bg-black/70 hover:text-white opacity-0 group-hover:opacity-100"
          }`}
        >
          <HeartIcon filled={favorited} />
        </button>
      </div>

      {/* Content */}
      <div className="p-3">
        {/* Title */}
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-white">
          {video.title}
        </h3>

        {/* Channel */}
        <p className="mt-1.5 text-xs text-[rgba(255,255,255,0.45)]">
          {video.channel.title}
          <span className="mx-1 text-[rgba(255,255,255,0.15)]">&middot;</span>
          {t.card.subscribers(formatNumber(video.channel.subscriberCount))}
        </p>

        {/* Stats row */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[rgba(255,255,255,0.35)]">
          <span className="flex items-center gap-1">
            <EyeIcon />
            {formatNumber(video.viewCount)}
          </span>
          <span className="flex items-center gap-1">
            <ThumbUpIcon />
            {formatNumber(video.likeCount)}
          </span>
          <span className="flex items-center gap-1">
            <ChatIcon />
            {formatNumber(video.commentCount)}
          </span>
          <span className="flex items-center gap-1" title={t.modal.viewsPerDay}>
            <TrendIcon />
            {t.card.perDay(formatNumber(Math.round(getViewsPerDay(video))))}
          </span>
        </div>

        {/* Badges row */}
        <div className="mt-2.5 flex items-center gap-2">
          <OutlierBadge score={video.outlierScore} badge={video.outlierBadge} />
          <EngagementBadge grade={video.engagementGrade} />
          <span className="ml-auto text-[10px] text-[rgba(255,255,255,0.25)]">
            {formatRelativeTime(video.publishedAt, t.relativeTime)}
          </span>
        </div>
      </div>
    </div>
  );
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function ThumbUpIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  );
}

function TrendIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m3 17 6-6 4 4 8-8" />
      <path d="M14 7h7v7" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
