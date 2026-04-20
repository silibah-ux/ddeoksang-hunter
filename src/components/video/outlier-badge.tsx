"use client";

import type { OutlierBadge as OutlierBadgeType } from "@/types";
import { OUTLIER_BADGES } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface OutlierBadgeProps {
  score: number;
  badge: OutlierBadgeType;
  size?: "sm" | "md";
}

export function OutlierBadge({ score, badge, size = "sm" }: OutlierBadgeProps) {
  const config = OUTLIER_BADGES[badge];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-bold text-white",
        config.bgClass,
        badge === "MEGA" && "animate-pulse-glow",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-3 py-1 text-xs"
      )}
    >
      <span>{Math.round(score)}x</span>
      <span className="opacity-70">{config.label}</span>
    </span>
  );
}
