"use client";

import { Slider } from "@/components/ui/slider";
import {
  SORT_OPTIONS,
  PERIOD_OPTIONS,
  DURATION_OPTIONS,
  REGION_OPTIONS,
} from "@/lib/constants";
import type { SortOption, PeriodOption, DurationOption, RegionOption } from "@/types";
import { useLocale, useLabel } from "@/lib/i18n/context";
import { AdvancedFilters } from "./advanced-filters";
import type { AdvancedFilters as AdvancedFilterValues } from "@/lib/filters";

interface FilterBarProps {
  sort: SortOption;
  minScore: number;
  minSubs: number;
  maxSubs: number;
  period: PeriodOption;
  duration: DurationOption;
  region: RegionOption;
  advanced: AdvancedFilterValues;
  onAdvancedChange: (value: AdvancedFilterValues) => void;
  onSortChange: (value: SortOption) => void;
  onMinScoreChange: (value: number) => void;
  onMinSubsChange: (value: number) => void;
  onMaxSubsChange: (value: number) => void;
  onPeriodChange: (value: PeriodOption) => void;
  onDurationChange: (value: DurationOption) => void;
  onRegionChange: (value: RegionOption) => void;
  onReset: () => void;
}

const selectClass =
  "h-9 rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-2.5 text-sm text-white outline-none cursor-pointer appearance-none focus:border-accent-red/40";

// Native <option>의 OS 기본 배경은 흰색이라 selectClass의 text-white와 겹쳐 안 보임.
// 옵션 자체 배경/글자색을 다크로 명시. (Chrome/Safari/Firefox 모두 지원)
const optionClass = "bg-[#0a0a0e] text-white";

// Subscriber snap labels (index-based) — locale-aware
const SUB_LABELS_KO = ["0", "1K", "5K", "1만", "5만", "10만", "100만", "전체"];
const SUB_LABELS_EN = ["0", "1K", "5K", "10K", "50K", "100K", "1M", "All"];
const SUB_MAX_IDX = SUB_LABELS_KO.length - 1;

export function FilterBar({
  sort,
  minScore,
  minSubs,
  maxSubs,
  period,
  duration,
  region,
  advanced,
  onAdvancedChange,
  onSortChange,
  onMinScoreChange,
  onMinSubsChange,
  onMaxSubsChange,
  onPeriodChange,
  onDurationChange,
  onRegionChange,
  onReset,
}: FilterBarProps) {
  const { t, locale } = useLocale();
  const lbl = useLabel();
  const SUB_LABELS = locale === "en" ? SUB_LABELS_EN : SUB_LABELS_KO;

  return (
    <div className="flex flex-col gap-4">
      {/* Row 1: Dropdowns */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={region}
          onChange={(e) => onRegionChange(e.target.value as RegionOption)}
          className={selectClass}
        >
          {REGION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className={optionClass}>{opt.flag} {lbl(opt)}</option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className={selectClass}
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className={optionClass}>{lbl(opt)}</option>
          ))}
        </select>

        <select
          value={period}
          onChange={(e) => onPeriodChange(e.target.value as PeriodOption)}
          className={selectClass}
        >
          {PERIOD_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className={optionClass}>{lbl(opt)}</option>
          ))}
        </select>

        <select
          value={duration}
          onChange={(e) => onDurationChange(e.target.value as DurationOption)}
          className={selectClass}
        >
          {DURATION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value} className={optionClass}>{lbl(opt)}</option>
          ))}
        </select>

        <button
          onClick={onReset}
          className="h-9 rounded-lg px-3 text-xs text-[rgba(255,255,255,0.35)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-white"
        >
          {t.filter.reset}
        </button>
      </div>

      {/* Row 2: Sliders */}
      <div className="flex flex-wrap items-start gap-x-8 gap-y-3">
        {/* Min Outlier Score */}
        <div className="flex items-center gap-2.5">
          <span className="w-[70px] text-xs text-[rgba(255,255,255,0.4)]">{t.filter.minScore}</span>
          <Slider
            value={[minScore]}
            onValueChange={(val) => onMinScoreChange(Array.isArray(val) ? val[0] : val)}
            min={0}
            max={200}
            step={5}
            className="w-28"
          />
          <span className="w-[40px] text-right text-xs font-bold text-accent-red">
            {minScore}x
          </span>
        </div>

        {/* Min Subscribers */}
        <div className="flex items-center gap-2.5">
          <span className="w-[70px] text-xs text-[rgba(255,255,255,0.4)]">{t.filter.minSubs}</span>
          <Slider
            value={[minSubs]}
            onValueChange={(val) => {
              const v = Array.isArray(val) ? val[0] : val;
              onMinSubsChange(v);
            }}
            min={0}
            max={SUB_MAX_IDX}
            step={1}
            className="w-28"
          />
          <span className="w-[40px] text-right text-xs font-bold text-accent-orange">
            {SUB_LABELS[minSubs]}
          </span>
        </div>

        {/* Max Subscribers */}
        <div className="flex items-center gap-2.5">
          <span className="w-[70px] text-xs text-[rgba(255,255,255,0.4)]">{t.filter.maxSubs}</span>
          <Slider
            value={[maxSubs]}
            onValueChange={(val) => {
              const v = Array.isArray(val) ? val[0] : val;
              onMaxSubsChange(v);
            }}
            min={0}
            max={SUB_MAX_IDX}
            step={1}
            className="w-28"
          />
          <span className="w-[40px] text-right text-xs font-bold text-accent-orange">
            {SUB_LABELS[maxSubs]}
          </span>
        </div>
      </div>

      {/* Row 3: Advanced numeric / date filters */}
      <AdvancedFilters value={advanced} onChange={onAdvancedChange} />
    </div>
  );
}
