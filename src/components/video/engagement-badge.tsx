"use client";

import type { EngagementGrade } from "@/types";
import { ENGAGEMENT_GRADES } from "@/lib/constants";

interface EngagementBadgeProps {
  grade: EngagementGrade;
  size?: "sm" | "md";
}

export function EngagementBadge({ grade, size = "sm" }: EngagementBadgeProps) {
  const config = ENGAGEMENT_GRADES[grade];
  const sizeClass =
    size === "sm"
      ? "h-5 w-5 text-[10px]"
      : "h-7 w-7 text-xs";

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-bold ${sizeClass}`}
      style={{
        backgroundColor: `${config.color}20`,
        color: config.color,
      }}
    >
      {config.label}
    </span>
  );
}
