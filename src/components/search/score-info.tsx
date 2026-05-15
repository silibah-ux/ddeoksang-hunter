"use client";

import { useState } from "react";
import { useLocale } from "@/lib/i18n/context";

export function ScoreInfo() {
  const [open, setOpen] = useState(false);
  const { t } = useLocale();

  return (
    <div className="text-xs">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 text-[rgba(255,255,255,0.3)] transition-colors hover:text-[rgba(255,255,255,0.6)]"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
        {t.scoreInfo.toggle}
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className={`transition-transform ${open ? "rotate-180" : ""}`}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="mt-3 grid gap-3 rounded-lg bg-[rgba(255,255,255,0.03)] p-4 text-[rgba(255,255,255,0.5)] sm:grid-cols-2">
          <div>
            <h4 className="mb-1 font-semibold text-white">{t.scoreInfo.outlierTitle}</h4>
            <p className="leading-relaxed">
              {t.scoreInfo.outlierBodyBefore}
              <span className="text-accent-red">{t.scoreInfo.outlierBodyHighlight}</span>
              {t.scoreInfo.outlierBodyAfter}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded bg-gradient-to-r from-[#FF2D55] to-[#FF9500] px-1.5 py-0.5 text-[10px] font-bold text-white">MEGA 100x+</span>
              <span className="rounded bg-[#FF9500] px-1.5 py-0.5 text-[10px] font-bold text-white">HIGH 50x+</span>
              <span className="rounded bg-[#34C759] px-1.5 py-0.5 text-[10px] font-bold text-white">GOOD 25x+</span>
              <span className="rounded bg-[#5856D6]/60 px-1.5 py-0.5 text-[10px] font-bold text-white">AVG &lt;25x</span>
            </div>
          </div>
          <div>
            <h4 className="mb-1 font-semibold text-white">{t.scoreInfo.engagementTitle}</h4>
            <p className="leading-relaxed">
              {t.scoreInfo.engagementBodyBefore}
              <span className="text-accent-red">{t.scoreInfo.engagementBodyHighlight}</span>
              {t.scoreInfo.engagementBodyAfter}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "#FFD70020", color: "#FFD700" }}>S 15%+</span>
              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "#34C75920", color: "#34C759" }}>A+ 10%+</span>
              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "#34C75920", color: "#34C759" }}>A 5%+</span>
              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "#007AFF20", color: "#007AFF" }}>B 2%+</span>
              <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.25)" }}>C &lt;2%</span>
            </div>
          </div>
          <div className="sm:col-span-2 border-t border-[rgba(255,255,255,0.06)] pt-2 text-[11px] text-[rgba(255,255,255,0.3)]">
            {t.scoreInfo.autoExclude}
          </div>
        </div>
      )}
    </div>
  );
}
