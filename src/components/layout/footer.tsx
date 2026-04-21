"use client";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[rgba(255,255,255,0.06)] py-6">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center gap-2 text-center text-[11px] text-[rgba(255,255,255,0.25)] sm:flex-row sm:justify-between sm:gap-3 sm:text-left">
          <p>
            © 2026 떡상헌터 · YouTube 공식 파트너 아님 · 모든 영상은 YouTube 소유
          </p>
          <p>
            데이터 보관 정책: 수집 후 90일 미갱신 영상 자동 삭제 · 새로고침 주기: 24시간
          </p>
        </div>
      </div>
    </footer>
  );
}
