"use client";

import { Skeleton } from "@/components/ui/skeleton";

export function VideoCardSkeleton() {
  return (
    <div className="rounded-card border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)]">
      {/* Thumbnail skeleton */}
      <Skeleton className="aspect-video w-full rounded-t-card rounded-b-none" />

      <div className="p-3">
        {/* Title */}
        <Skeleton className="h-4 w-full" />
        <Skeleton className="mt-1.5 h-4 w-3/4" />

        {/* Channel */}
        <Skeleton className="mt-2 h-3 w-1/2" />

        {/* Stats */}
        <div className="mt-2 flex gap-3">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-3 w-8" />
        </div>

        {/* Badges */}
        <div className="mt-2.5 flex gap-2">
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-5 w-5 rounded-md" />
        </div>
      </div>
    </div>
  );
}
