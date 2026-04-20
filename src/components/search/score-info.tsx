"use client";

import { useState } from "react";

export function ScoreInfo() {
  const [open, setOpen] = useState(false);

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
        점수 계산 방식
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
            <h4 className="mb-1 font-semibold text-white">Outlier Score</h4>
            <p className="leading-relaxed">
              채널 평균 조회수 대비 해당 영상의 성과 배수.
              <span className="text-accent-red"> 좋아요와 댓글</span>이 높을수록 보정 점수가 올라감.
              댓글은 좋아요보다 2배 가중치.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="rounded bg-gradient-to-r from-[#FF2D55] to-[#FF9500] px-1.5 py-0.5 text-[10px] font-bold text-white">MEGA 100x+</span>
              <span className="rounded bg-[#FF9500] px-1.5 py-0.5 text-[10px] font-bold text-white">HIGH 50x+</span>
              <span className="rounded bg-[#34C759] px-1.5 py-0.5 text-[10px] font-bold text-white">GOOD 25x+</span>
              <span className="rounded bg-[#5856D6]/60 px-1.5 py-0.5 text-[10px] font-bold text-white">AVG &lt;25x</span>
            </div>
          </div>
          <div>
            <h4 className="mb-1 font-semibold text-white">Engagement Rate</h4>
            <p className="leading-relaxed">
              시청자 반응도. (좋아요 + 댓글×2) / 조회수.
              <span className="text-accent-red"> 광고 영상</span>은 조회수 대비 참여율이 0.3% 미만으로 자동 제외됨.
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
            자동 제외: 구독자 100명 미만 · 조회수 500 미만 · 참여율 0.3% 미만 (광고 의심)
          </div>
        </div>
      )}
    </div>
  );
}
