export function formatNumber(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString();
}

export function formatCompactNumber(n: number): string {
  if (n >= 1_000_000) return `${Math.floor(n / 100_000) / 10}M`;
  if (n >= 1_000) return `${Math.floor(n / 100) / 10}K`;
  return n.toString();
}

export function parseDuration(iso: string | undefined | null): number {
  if (!iso) return 0;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || "0");
  const minutes = parseInt(match[2] || "0");
  const seconds = parseInt(match[3] || "0");
  return hours * 3600 + minutes * 60 + seconds;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;

  if (h > 0) {
    return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m}:${s.toString().padStart(2, "0")}`;
}

interface RelativeTimeMessages {
  justNow: string;
  minutesAgo: (n: number) => string;
  hoursAgo: (n: number) => string;
  daysAgo: (n: number) => string;
  monthsAgo: (n: number) => string;
  yearsAgo: (n: number) => string;
}

// Default = Korean. SSR/server-only callers can use without locale; client code
// passes the locale-appropriate messages object via useLocale().t.relativeTime.
const DEFAULT_RELATIVE: RelativeTimeMessages = {
  justNow: "방금 전",
  minutesAgo: (n) => `${n}분 전`,
  hoursAgo: (n) => `${n}시간 전`,
  daysAgo: (n) => `${n}일 전`,
  monthsAgo: (n) => `${n}개월 전`,
  yearsAgo: (n) => `${n}년 전`,
};

export function formatRelativeTime(
  dateStr: string,
  msgs: RelativeTimeMessages = DEFAULT_RELATIVE
): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  if (isNaN(then)) return "";
  const diff = Math.max(0, now - then); // Guard against future dates

  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);

  if (years > 0) return msgs.yearsAgo(years);
  if (months > 0) return msgs.monthsAgo(months);
  if (days > 0) return msgs.daysAgo(days);
  if (hours > 0) return msgs.hoursAgo(hours);
  if (minutes > 0) return msgs.minutesAgo(minutes);
  return msgs.justNow;
}

export function formatSubscribers(n: number): string {
  return `구독자 ${formatCompactNumber(n)}명`;
}
