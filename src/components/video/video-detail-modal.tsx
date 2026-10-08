"use client";

import Image from "next/image";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Video } from "@/types";
import { formatNumber, formatDuration, formatRelativeTime } from "@/lib/format";
import { OutlierBadge } from "./outlier-badge";
import { EngagementBadge } from "./engagement-badge";
import { OUTLIER_BADGES } from "@/lib/constants";
import { useFavorites } from "@/hooks/use-favorites";
import { useLocale } from "@/lib/i18n/context";
import { calculateSubscriberRatio, getViewsPerDay } from "@/lib/metrics";

interface VideoDetailModalProps {
  video: Video | null;
  open: boolean;
  onClose: () => void;
}

export function VideoDetailModal({ video, open, onClose }: VideoDetailModalProps) {
  const { isFavorite, toggleFavorite, hydrated } = useFavorites();
  const { t } = useLocale();
  if (!video) return null;

  const favorited = hydrated && isFavorite(video.id);
  const avgViews =
    video.channel.videoCount > 0 ? video.channel.totalViews / video.channel.videoCount : 0;
  // Live search stores the exact baseline the score used; curated rows only have the channel average.
  const baselineViews = video.baselineViews ?? avgViews;
  const isMedianBaseline = video.baselineSource === "median";
  const vsBaseline = baselineViews > 0 ? (video.viewCount / baselineViews).toFixed(1) : "-";
  const viewSubRatio = (
    calculateSubscriberRatio(video.viewCount, video.channel.subscriberCount) * 100
  ).toFixed(1);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto border-[rgba(255,255,255,0.06)] bg-[#1a1a22] text-white">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold leading-snug pr-6">
            {video.title}
          </DialogTitle>
        </DialogHeader>

        {/* Thumbnail */}
        <div className="relative aspect-video w-full overflow-hidden rounded-lg">
          <Image
            src={video.thumbnailUrl}
            alt={video.title}
            fill
            sizes="640px"
            className="object-cover"
          />
          <span className="absolute bottom-2 right-2 rounded bg-black/80 px-2 py-1 text-sm font-medium text-white">
            {formatDuration(video.durationSeconds)}
          </span>
        </div>

        {/* Channel info */}
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-full bg-[rgba(255,255,255,0.1)]" />
          <div>
            <p className="font-semibold text-white">{video.channel.title}</p>
            <p className="text-xs text-[rgba(255,255,255,0.45)]">
              {t.card.subscribers(formatNumber(video.channel.subscriberCount))}
              <span className="mx-1">&middot;</span>
              {t.modal.videoCount(video.channel.videoCount)}
            </p>
          </div>
          <button
            onClick={() => toggleFavorite(video)}
            aria-label={favorited ? t.card.removeFavorite : t.card.addFavorite}
            className={`ml-auto flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
              favorited
                ? "border-accent-red/40 bg-accent-red/15 text-accent-red hover:bg-accent-red/25"
                : "border-[rgba(255,255,255,0.1)] bg-[rgba(255,255,255,0.03)] text-[rgba(255,255,255,0.5)] hover:text-accent-red hover:border-accent-red/30"
            }`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill={favorited ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
          <a
            href={`https://www.youtube.com/watch?v=${video.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg bg-accent-red px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent-red/80"
          >
            {t.card.watchOnYoutube}
          </a>
        </div>

        {/* Badges */}
        <div className="flex items-center gap-3">
          <OutlierBadge score={video.outlierScore} badge={video.outlierBadge} size="md" />
          <EngagementBadge grade={video.engagementGrade} size="md" />
          <span className="text-sm text-[rgba(255,255,255,0.35)]">
            {formatRelativeTime(video.publishedAt, t.relativeTime)}
          </span>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          <StatCard label={t.modal.views} value={formatNumber(video.viewCount)} />
          <StatCard label={t.modal.likes} value={formatNumber(video.likeCount)} />
          <StatCard label={t.modal.comments} value={formatNumber(video.commentCount)} />
        </div>

        {/* Outlier Analysis */}
        <div className="rounded-lg bg-[rgba(255,255,255,0.03)] p-4">
          <h4 className="mb-3 text-sm font-semibold text-[rgba(255,255,255,0.6)]">
            {t.modal.outlierAnalysis}
          </h4>
          <div className="space-y-2">
            <AnalysisRow
              label={
                isMedianBaseline
                  ? t.modal.baselineMedian(video.baselineSampleSize ?? 0)
                  : t.modal.baselineMean
              }
              value={formatNumber(Math.round(baselineViews))}
            />
            <AnalysisRow
              label={t.modal.vsBaseline}
              value={vsBaseline === "-" ? "-" : `${vsBaseline}x`}
              highlight
            />
            <AnalysisRow
              label={t.modal.viewsPerDay}
              value={formatNumber(Math.round(getViewsPerDay(video)))}
            />
            <AnalysisRow
              label={t.modal.viewsPerSubscriber}
              value={`${viewSubRatio}%`}
              highlight
            />
            <AnalysisRow
              label={t.modal.outlierScore}
              value={`${Math.round(video.outlierScore)}x`}
              highlight
            />
            <AnalysisRow
              label={t.modal.engagementRate}
              value={`${video.engagementRate.toFixed(2)}%`}
            />
          </div>

          {/* Score Bar */}
          <div className="mt-4">
            <div className="mb-1 flex justify-between text-[10px] text-[rgba(255,255,255,0.25)]">
              <span>0x</span>
              <span>25x</span>
              <span>50x</span>
              <span>100x+</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[rgba(255,255,255,0.06)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min((video.outlierScore / 100) * 100, 100)}%`,
                  background: `linear-gradient(90deg, ${OUTLIER_BADGES.AVG.color}, ${OUTLIER_BADGES.GOOD.color}, ${OUTLIER_BADGES.HIGH.color}, ${OUTLIER_BADGES.MEGA.color})`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Tags */}
        {video.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {video.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[rgba(255,255,255,0.05)] px-2.5 py-1 text-xs text-[rgba(255,255,255,0.4)]"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[rgba(255,255,255,0.03)] p-3 text-center">
      <p className="text-lg font-bold text-white">{value}</p>
      <p className="mt-0.5 text-[11px] text-[rgba(255,255,255,0.35)]">{label}</p>
    </div>
  );
}

function AnalysisRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-[rgba(255,255,255,0.45)]">{label}</span>
      <span
        className={`text-sm font-bold ${
          highlight ? "text-accent-red" : "text-white"
        }`}
      >
        {value}
      </span>
    </div>
  );
}
