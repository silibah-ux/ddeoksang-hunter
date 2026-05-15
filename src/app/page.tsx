"use client";

import { useReducer, useState, useRef, useCallback, useMemo } from "react";
import { MainLayout } from "@/components/layout/main-layout";
import { SearchBar } from "@/components/search/search-bar";
import { CategoryQuickSelect } from "@/components/search/category-quick-select";
import { FilterBar } from "@/components/search/filter-bar";
import { VideoGrid } from "@/components/video/video-grid";
import { VideoDetailModal } from "@/components/video/video-detail-modal";
import { ScoreInfo } from "@/components/search/score-info";
import { useLocale } from "@/lib/i18n/context";
import type {
  Video,
  SearchResult,
  SortOption,
  PeriodOption,
  DurationOption,
  RegionOption,
} from "@/types";
import { ITEMS_PER_PAGE, MIN_SUBSCRIBER_COUNT, MIN_VIEW_COUNT } from "@/lib/constants";

// --- State ---
interface FilterState {
  q: string;
  category: string;
  sort: SortOption;
  minScore: number;
  minSubs: number;  // subscriber step index
  maxSubs: number;  // subscriber step index
  period: PeriodOption;
  duration: DurationOption;
  region: RegionOption;
}

type FilterAction =
  | { type: "SET_QUERY"; payload: string }
  | { type: "SET_CATEGORY"; payload: string }
  | { type: "SET_SORT"; payload: SortOption }
  | { type: "SET_MIN_SCORE"; payload: number }
  | { type: "SET_MIN_SUBS"; payload: number }
  | { type: "SET_MAX_SUBS"; payload: number }
  | { type: "SET_PERIOD"; payload: PeriodOption }
  | { type: "SET_DURATION"; payload: DurationOption }
  | { type: "SET_REGION"; payload: RegionOption }
  | { type: "RESET" };

// Subscriber step values (actual numbers)
const SUB_STEPS = [0, 1000, 5000, 10000, 50000, 100000, 1000000, Infinity];

const initialFilters: FilterState = {
  q: "",
  category: "all",
  sort: "outlier",
  minScore: 0,
  minSubs: 1,  // index 1 = 1K
  maxSubs: 7,  // index 7 = 전체 (상한 없음)
  period: "all",
  duration: "no-shorts",
  region: "KR",
};

function filterReducer(state: FilterState, action: FilterAction): FilterState {
  switch (action.type) {
    case "SET_QUERY":
      return { ...state, q: action.payload };
    case "SET_CATEGORY":
      return { ...state, category: action.payload };
    case "SET_SORT":
      return { ...state, sort: action.payload };
    case "SET_MIN_SCORE":
      return { ...state, minScore: action.payload };
    case "SET_MIN_SUBS":
      return { ...state, minSubs: action.payload, maxSubs: Math.max(action.payload, state.maxSubs) };
    case "SET_MAX_SUBS":
      return { ...state, maxSubs: action.payload, minSubs: Math.min(action.payload, state.minSubs) };
    case "SET_PERIOD":
      return { ...state, period: action.payload };
    case "SET_DURATION":
      return { ...state, duration: action.payload };
    case "SET_REGION":
      return { ...state, region: action.payload };
    case "RESET":
      return { ...initialFilters, q: state.q };
    default:
      return state;
  }
}

// --- Client-side filters ---
function applyClientFilters(videos: Video[], filters: FilterState): Video[] {
  let result = [...videos];

  // Noise removal: exclude meaningless channels/videos
  result = result.filter(
    (v) => v.channel.subscriberCount >= MIN_SUBSCRIBER_COUNT && v.viewCount >= MIN_VIEW_COUNT
  );

  // Exclude suspected ad/promoted videos
  result = result.filter((v) => !v.isSuspectedAd);

  // Upload period filter (client-side for immediate response)
  if (filters.period !== "all") {
    const periodDays: Record<string, number> = {
      "7d": 7,
      "30d": 30,
      "90d": 90,
      "365d": 365,
    };
    const maxDays = periodDays[filters.period];
    if (maxDays) {
      const cutoff = Date.now() - maxDays * 86400000;
      result = result.filter((v) => new Date(v.publishedAt).getTime() >= cutoff);
    }
  }

  if (filters.minScore > 0) {
    result = result.filter((v) => v.outlierScore >= filters.minScore);
  }

  // Subscriber range (min ~ max using step indices)
  const minSubVal = SUB_STEPS[filters.minSubs] ?? 0;
  const maxSubVal = SUB_STEPS[filters.maxSubs] ?? Infinity;
  result = result.filter((v) => {
    const s = v.channel.subscriberCount;
    return s >= minSubVal && (maxSubVal === Infinity || s < maxSubVal);
  });

  if (filters.duration !== "any") {
    result = result.filter((v) => {
      const d = v.durationSeconds;
      switch (filters.duration) {
        case "no-shorts": return d >= 60;
        case "shorts": return d < 60;
        case "short": return d >= 60 && d < 480;
        case "medium": return d >= 480 && d < 1200;
        case "long": return d >= 1200;
        default: return true;
      }
    });
  }

  switch (filters.sort) {
    case "outlier":
      result.sort((a, b) => b.outlierScore - a.outlierScore);
      break;
    case "views":
      result.sort((a, b) => b.viewCount - a.viewCount);
      break;
    case "engagement":
      result.sort((a, b) => b.engagementRate - a.engagementRate);
      break;
    case "recent":
      result.sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
      break;
  }

  return result;
}

const MAX_API_PAGES = 3; // 최대 3페이지 (150개) 제한

function buildSearchUrl(q: string, category: string, region: string, pageToken?: string): string {
  const sp = new URLSearchParams();
  if (q) sp.set("q", q);
  if (category !== "all") sp.set("category", category);
  sp.set("region", region);
  sp.set("sort", "outlier");
  sp.set("page", "1");
  if (pageToken) sp.set("pageToken", pageToken);
  return `/api/videos/search?${sp}`;
}

// --- Trending keywords ---
// 클릭 시 검색 쿼리 + 표시 라벨을 locale 에 따라 다르게 노출
const TRENDING_KEYWORDS: { ko: string; en: string; emoji: string }[] = [
  { ko: "먹방", en: "Mukbang", emoji: "🍜" },
  { ko: "코딩", en: "Coding", emoji: "💻" },
  { ko: "여행", en: "Travel", emoji: "✈️" },
  { ko: "K-POP", en: "K-POP", emoji: "🎵" },
  { ko: "게임", en: "Gaming", emoji: "🎮" },
  { ko: "뷰티", en: "Beauty", emoji: "💄" },
  { ko: "운동", en: "Workout", emoji: "💪" },
  { ko: "브이로그", en: "Vlog", emoji: "📹" },
  { ko: "주식", en: "Stocks", emoji: "📈" },
  { ko: "요리", en: "Cooking", emoji: "🍳" },
];

// --- Page ---
export default function DiscoverPage() {
  const { t, locale } = useLocale();
  const [filters, dispatch] = useReducer(filterReducer, initialFilters);
  const [rawVideos, setRawVideos] = useState<Video[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [autoRetryPage, setAutoRetryPage] = useState(0); // 자동 재시도 중인 페이지 번호
  const [hasSearched, setHasSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_PAGE);
  const [nextPageToken, setNextPageToken] = useState<string | undefined>();
  const [apiPageCount, setApiPageCount] = useState(1);
  const abortRef = useRef<AbortController | null>(null);

  // Sync with initialFilters defaults
  const searchParamsRef = useRef({
    q: initialFilters.q,
    category: initialFilters.category,
    period: initialFilters.period,
    region: initialFilters.region,
  });

  // Keep latest filters in a ref so doSearch can evaluate client filters without re-creating itself
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  /**
   * 검색 실행 (자동 재시도 포함).
   * 1차 결과가 필터링 후 0개이면 다음 페이지를 자동으로 가져옴 (최대 MAX_API_PAGES까지).
   * 유저는 quota 소모 없이 1페이지로 끝나는 게 이상적이지만, 결과 공백 방지를 위해 자동 확장.
   */
  const doSearch = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setHasSearched(true);
    setError(null);
    setDisplayCount(ITEMS_PER_PAGE);
    setNextPageToken(undefined);
    setApiPageCount(0);
    setAutoRetryPage(0);

    const { q, category, region } = searchParamsRef.current;
    let pageToken: string | undefined;
    let accumulated: Video[] = [];
    let pageIdx = 0;

    try {
      while (pageIdx < MAX_API_PAGES) {
        setAutoRetryPage(pageIdx + 1);
        const url = buildSearchUrl(q, category, region, pageToken);
        const res = await fetch(url, { signal: controller.signal });

        if (!res.ok) {
          if (res.status === 429) throw new Error(t.errors.rateLimit);
          if (res.status === 403) throw new Error(t.errors.quotaExceeded);
          throw new Error(t.errors.searchFailed(res.status));
        }

        const data = (await res.json()) as SearchResult;
        if (controller.signal.aborted) return;

        // 병합 + 중복 제거
        const existingIds = new Set(accumulated.map((v) => v.id));
        accumulated = [...accumulated, ...data.videos.filter((v) => !existingIds.has(v.id))];
        pageIdx++;

        // 현재까지 누적한 영상을 필터링해서 결과 수 판단
        const filteredCount = applyClientFilters(accumulated, filtersRef.current).length;

        // 마지막 페이지였거나, 필터 후 결과가 있거나, 3페이지까지 도달한 경우 종료
        const reachedMax = pageIdx >= MAX_API_PAGES;
        const hasResults = filteredCount > 0;
        const noMorePages = !data.nextPageToken;

        if (reachedMax || hasResults || noMorePages) {
          setRawVideos(accumulated);
          setNextPageToken(data.nextPageToken);
          setApiPageCount(pageIdx);
          break;
        }

        // 다음 페이지로 자동 재시도 — UI는 중간 누적 상태 미표시 (깜빡임 방지)
        pageToken = data.nextPageToken;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      console.error("Search error:", err);
      setError(err instanceof Error ? err.message : t.errors.unknown);
      setRawVideos([]);
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
        setAutoRetryPage(0);
      }
    }
  }, []);

  // Fetch next page from YouTube API (merge with existing results)
  const doLoadMoreFromAPI = useCallback(() => {
    if (!nextPageToken || loadingMore || apiPageCount >= MAX_API_PAGES) return;

    const controller = new AbortController();
    setLoadingMore(true);

    const { q, category, region } = searchParamsRef.current;
    const url = buildSearchUrl(q, category, region, nextPageToken);

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error("Search failed");
        return res.json() as Promise<SearchResult>;
      })
      .then((data) => {
        // Merge & deduplicate by video ID
        setRawVideos((prev) => {
          const existingIds = new Set(prev.map((v) => v.id));
          const newVideos = data.videos.filter((v) => !existingIds.has(v.id));
          return [...prev, ...newVideos];
        });
        setNextPageToken(data.nextPageToken);
        setApiPageCount((n) => n + 1);
        setLoadingMore(false);
        // Show all results including new ones
        setDisplayCount((n) => n + ITEMS_PER_PAGE);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Fetch more error:", err);
        setLoadingMore(false);
      });
  }, [nextPageToken, loadingMore, apiPageCount]);

  const handleSearch = useCallback(
    (query: string) => {
      searchParamsRef.current.q = query;
      doSearch();
    },
    [doSearch]
  );

  const handleKeywordClick = useCallback(
    (keyword: string) => {
      dispatch({ type: "SET_QUERY", payload: keyword });
      searchParamsRef.current.q = keyword;
      doSearch();
    },
    [doSearch]
  );

  const handleCategoryChange = useCallback(
    (id: string) => {
      dispatch({ type: "SET_CATEGORY", payload: id });
      searchParamsRef.current.category = id;
      if (hasSearched) doSearch();
    },
    [doSearch, hasSearched]
  );

  // Region changes require re-search (different API params)
  const handleRegionChange = useCallback(
    (value: RegionOption) => {
      dispatch({ type: "SET_REGION", payload: value });
      searchParamsRef.current.region = value;
      if (hasSearched) doSearch();
    },
    [doSearch, hasSearched]
  );

  // Period is now client-side only — no API call needed
  const handlePeriodChange = useCallback(
    (value: PeriodOption) => {
      dispatch({ type: "SET_PERIOD", payload: value });
      searchParamsRef.current.period = value;
      setDisplayCount(ITEMS_PER_PAGE);
    },
    []
  );

  // Client-side filtered results
  const filteredVideos = useMemo(
    () => applyClientFilters(rawVideos, filters),
    [rawVideos, filters]
  );

  const displayedVideos = filteredVideos.slice(0, displayCount);
  const hasMore = displayCount < filteredVideos.length;

  return (
    <MainLayout>
      <div className="space-y-5">
        {/* Hero */}
        <div className="text-center">
          <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
            {t.home.heroTitle} 🎯
          </h1>
          <p className="mt-1.5 text-sm text-[rgba(255,255,255,0.35)]">
            {t.home.heroSubtitle}
          </p>
        </div>

        {/* Search */}
        <SearchBar
          value={filters.q}
          onChange={(v) => dispatch({ type: "SET_QUERY", payload: v })}
          onSearch={handleSearch}
        />

        {/* Categories */}
        <CategoryQuickSelect
          selected={filters.category}
          onSelect={handleCategoryChange}
        />

        {/* Filters */}
        <FilterBar
          sort={filters.sort}
          minScore={filters.minScore}
          minSubs={filters.minSubs}
          maxSubs={filters.maxSubs}
          period={filters.period}
          duration={filters.duration}
          region={filters.region}
          onSortChange={(v) => dispatch({ type: "SET_SORT", payload: v })}
          onMinScoreChange={(v) => dispatch({ type: "SET_MIN_SCORE", payload: v })}
          onMinSubsChange={(v) => dispatch({ type: "SET_MIN_SUBS", payload: v })}
          onMaxSubsChange={(v) => dispatch({ type: "SET_MAX_SUBS", payload: v })}
          onPeriodChange={handlePeriodChange}
          onDurationChange={(v) => dispatch({ type: "SET_DURATION", payload: v })}
          onRegionChange={handleRegionChange}
          onReset={() => dispatch({ type: "RESET" })}
        />

        {/* Score explanation */}
        <ScoreInfo />

        {/* Empty state: trending keywords */}
        {!hasSearched && !loading && (
          <div className="py-8 text-center">
            <p className="mb-5 text-sm text-[rgba(255,255,255,0.4)]">
              {t.home.popularKeywords}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {TRENDING_KEYWORDS.map((kw) => {
                const label = locale === "en" ? kw.en : kw.ko;
                return (
                  <button
                    key={kw.ko}
                    onClick={() => handleKeywordClick(label)}
                    className="rounded-xl border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-4 py-2.5 text-sm text-[rgba(255,255,255,0.6)] transition-all hover:scale-105 hover:border-accent-red/30 hover:bg-[rgba(255,255,255,0.06)] hover:text-white"
                  >
                    <span className="mr-1.5">{kw.emoji}</span>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Error banner */}
        {error && !loading && (
          <div className="rounded-xl border border-accent-red/30 bg-accent-red/10 p-4 text-sm text-accent-red">
            <div className="flex items-start gap-2">
              <span>⚠️</span>
              <div className="flex-1">
                <p className="font-medium">{error}</p>
                <button
                  onClick={() => { setError(null); doSearch(); }}
                  className="mt-2 text-xs underline hover:no-underline"
                >
                  {t.home.retry}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Search results */}
        {hasSearched && !error && (
          <>
            {/* Auto-retry status banner (검색 중 2페이지 이상 fetching 시) */}
            {loading && autoRetryPage > 1 && (
              <div className="flex items-center gap-2 rounded-lg border border-accent-red/20 bg-accent-red/5 px-3 py-2 text-xs text-accent-red">
                <span className="inline-block size-3 animate-spin rounded-full border-2 border-accent-red/30 border-t-accent-red" />
                {t.home.autoRetrying(autoRetryPage)}
              </div>
            )}

            {/* Result count */}
            {!loading && (
              <div className="text-xs text-[rgba(255,255,255,0.25)]">
                {t.home.outliersSpotted(filteredVideos.length)}
                {filteredVideos.length !== rawVideos.length && (
                  <span className="ml-1">
                    {t.home.filteredFrom(rawVideos.length)}
                  </span>
                )}
                {apiPageCount > 1 && (
                  <span className="ml-1 text-accent-red">
                    {t.home.pagesSearched(apiPageCount)}
                  </span>
                )}
              </div>
            )}

            {/* Video Grid */}
            <VideoGrid
              videos={displayedVideos}
              loading={loading}
              onVideoClick={setSelectedVideo}
            />

            {/* Load More (client-side pagination) */}
            {hasMore && !loading && (
              <div className="flex justify-center pt-4">
                <button
                  onClick={() => setDisplayCount((n) => n + ITEMS_PER_PAGE)}
                  className="rounded-xl border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.03)] px-8 py-3 text-sm font-medium text-[rgba(255,255,255,0.6)] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-white"
                >
                  {t.home.loadMore}
                </button>
              </div>
            )}

            {/* Fetch More from YouTube API */}
            {!hasMore && !loading && nextPageToken && apiPageCount < MAX_API_PAGES && (
              <div className="flex flex-col items-center gap-2 pt-6">
                <button
                  onClick={doLoadMoreFromAPI}
                  disabled={loadingMore}
                  className="rounded-xl border border-accent-red/20 bg-accent-red/5 px-8 py-3 text-sm font-medium text-accent-red transition-all hover:border-accent-red/40 hover:bg-accent-red/10 disabled:opacity-50"
                >
                  {loadingMore ? (
                    <span className="flex items-center gap-2">
                      <span className="inline-block size-4 animate-spin rounded-full border-2 border-accent-red/30 border-t-accent-red" />
                      {t.home.searching}
                    </span>
                  ) : (
                    t.home.fetchMore
                  )}
                </button>
                <span className="text-[10px] text-[rgba(255,255,255,0.2)]">
                  {t.home.usesQuota(apiPageCount, MAX_API_PAGES)}
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Detail Modal */}
      <VideoDetailModal
        video={selectedVideo}
        open={!!selectedVideo}
        onClose={() => setSelectedVideo(null)}
      />
    </MainLayout>
  );
}
