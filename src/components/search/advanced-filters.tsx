"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n/context";
import {
  DEFAULT_ADVANCED,
  countActiveAdvanced,
  type AdvancedFilters as AdvancedFilterValues,
} from "@/lib/filters";

interface AdvancedFiltersProps {
  value: AdvancedFilterValues;
  onChange: (next: AdvancedFilterValues) => void;
}

type NumericKey = Exclude<keyof AdvancedFilterValues, "dateFrom" | "dateTo">;

const inputClass =
  "h-9 w-full rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-2.5 text-sm text-white outline-none placeholder:text-[rgba(255,255,255,0.2)] focus:border-accent-red/40 [color-scheme:dark]";

const formatValue = (n: number) => (n === 0 ? "" : String(n));

/**
 * Number box that keeps what the user is typing ("1." or "0.5") while only
 * reporting finished numbers upward. 0 / empty means "no limit".
 */
function NumberField({
  id,
  label,
  value,
  max,
  decimal,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  max: number;
  decimal?: boolean;
  onChange: (n: number) => void;
}) {
  const [text, setText] = useState(formatValue(value));
  const [lastValue, setLastValue] = useState(value);

  // If the parent changes the value (e.g. reset), show it — unless the text
  // already represents that same number.
  if (value !== lastValue) {
    setLastValue(value);
    if ((text === "" || text === "." ? 0 : Number(text)) !== value) setText(formatValue(value));
  }

  return (
    <label htmlFor={id} className="flex flex-col gap-1">
      <span className="text-[11px] text-[rgba(255,255,255,0.4)]">{label}</span>
      <input
        id={id}
        type="text"
        inputMode={decimal ? "decimal" : "numeric"}
        autoComplete="off"
        value={text}
        placeholder="0"
        onChange={(e) => {
          const raw = e.target.value.replace(/,/g, "");
          if (!(decimal ? /^\d*\.?\d*$/ : /^\d*$/).test(raw)) return;
          setText(raw);
          const n = raw === "" || raw === "." ? 0 : Math.min(Number(raw), max);
          setLastValue(n);
          onChange(n);
        }}
        className={inputClass}
      />
    </label>
  );
}

export function AdvancedFilters({ value, onChange }: AdvancedFiltersProps) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const active = countActiveAdvanced(value);

  const setNum = (key: NumericKey) => (n: number) => onChange({ ...value, [key]: n });
  const setDate = (key: "dateFrom" | "dateTo") => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...value, [key]: e.target.value });

  return (
    <div className="text-xs" data-testid="advanced-filters">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex items-center gap-1.5 text-[rgba(255,255,255,0.45)] transition-colors hover:text-white"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          <span className={active > 0 ? "font-semibold text-accent-red" : ""}>
            {active > 0 ? t.filter.advancedActive(active) : t.filter.advanced}
          </span>
          <svg
            width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            className={`transition-transform ${open ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>
        {active > 0 && (
          <button
            type="button"
            onClick={() => onChange(DEFAULT_ADVANCED)}
            className="rounded px-2 py-0.5 text-[11px] text-[rgba(255,255,255,0.35)] transition-colors hover:bg-[rgba(255,255,255,0.05)] hover:text-white"
          >
            {t.filter.clearAdvanced}
          </button>
        )}
      </div>

      {open && (
        <div className="mt-3 rounded-lg bg-[rgba(255,255,255,0.03)] p-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <NumberField id="af-min-views" label={t.filter.minViews} value={value.minViews} max={1e12} onChange={setNum("minViews")} />
            <NumberField id="af-max-views" label={t.filter.maxViews} value={value.maxViews} max={1e12} onChange={setNum("maxViews")} />
            <NumberField id="af-min-likes" label={t.filter.minLikes} value={value.minLikes} max={1e12} onChange={setNum("minLikes")} />
            <NumberField id="af-min-comments" label={t.filter.minComments} value={value.minComments} max={1e12} onChange={setNum("minComments")} />
            <NumberField id="af-min-engagement" label={t.filter.minEngagement} value={value.minEngagement} max={100} decimal onChange={setNum("minEngagement")} />
            <NumberField id="af-min-velocity" label={t.filter.minVelocity} value={value.minVelocity} max={1e10} decimal onChange={setNum("minVelocity")} />
            <NumberField id="af-min-subratio" label={t.filter.minSubRatio} value={value.minSubRatio} max={1e7} decimal onChange={setNum("minSubRatio")} />
            <div className="hidden lg:block" aria-hidden />
            <NumberField id="af-min-duration" label={t.filter.minDuration} value={value.minDurationMin} max={1440} decimal onChange={setNum("minDurationMin")} />
            <NumberField id="af-max-duration" label={t.filter.maxDuration} value={value.maxDurationMin} max={1440} decimal onChange={setNum("maxDurationMin")} />
            <label htmlFor="af-date-from" className="flex flex-col gap-1">
              <span className="text-[11px] text-[rgba(255,255,255,0.4)]">{t.filter.dateFrom}</span>
              <input id="af-date-from" type="date" value={value.dateFrom} onChange={setDate("dateFrom")} className={inputClass} />
            </label>
            <label htmlFor="af-date-to" className="flex flex-col gap-1">
              <span className="text-[11px] text-[rgba(255,255,255,0.4)]">{t.filter.dateTo}</span>
              <input id="af-date-to" type="date" value={value.dateTo} onChange={setDate("dateTo")} className={inputClass} />
            </label>
          </div>
          <p className="mt-3 text-[11px] text-[rgba(255,255,255,0.3)]">{t.filter.dateNote}</p>
        </div>
      )}
    </div>
  );
}
