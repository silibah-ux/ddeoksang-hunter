/**
 * 떡상헌터 로고 — 과녁 + 상승 화살표
 * 과녁 = 아웃라이어 포착 / 화살표 = 떡상(급상승)
 */
export function Logo({ size = 24 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="떡상헌터 로고"
    >
      {/* 외곽 과녁 링 */}
      <circle cx="13" cy="19" r="11" fill="#ffffff" fillOpacity="0.08" />
      <circle cx="13" cy="19" r="8" fill="#ffffff" fillOpacity="0.06" />
      <circle cx="13" cy="19" r="5" fill="#FF2D55" />
      <circle cx="13" cy="19" r="1.8" fill="#ffffff" />

      {/* 상승 화살표 (우상향) */}
      <path
        d="M18 14 L28 4"
        stroke="#FF2D55"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M22 4 L28 4 L28 10"
        stroke="#FF2D55"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}
