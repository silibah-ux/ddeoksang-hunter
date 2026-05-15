# REVIEW.md — QA Evaluation of OutlierScope (7차)

평가 일자: 2026-05-15
평가자 환경: macOS, Docker Postgres + 로컬 SRH+Redis, Playwright + 시스템 Chrome.
평가 방식: README 셋업 → curl smoke → SRH 환경에서 cache/quota 실증 → Playwright 5 뷰포트 + 모달 + 즐겨찾기 + i18n leak 재검증.

## 0. README 셋업
정상. **PASS**.

## 1. 체크리스트 항목별 판정

### [PASS] #1 키워드 검색 outlier 점수 그리드
`/api/videos/search?q=음식` → 45 videos, `score=100.9 MEGA`. UI 그리드에 12 썸네일 정상.

### [PASS] #2 카테고리·기간·outlier 임계값 필터
- 카테고리: `?category=10` → 모든 결과 categoryId=10
- 임계값: `?minScore=999` → 0건

### [PASS] #3 배지·등급 시각 구분
정상.

### [PASS] #4 카드 클릭 모달
dialog 0→1, Escape→0.

### [PASS] #5 YouTube 원본 링크
모달에 `youtube.com/watch?v=...` 1건, rel="noopener noreferrer" 보안 속성 포함.

### [PASS] #6 03:00 KST cron
`{path:"/api/cron/collect", schedule:"0 18 * * *"}`.

### [PASS] #7 /curated
페이지 200, API 17 videos.

### [PASS] #8 ♥ 즐겨찾기 토글
12 add 버튼, 클릭 → localStorage 2316 chars.

### [PASS] #9 /favorites localStorage 영속
reload → localStorage 유지 → /favorites 1 썸네일.

### [PASS] #10 Redis 캐시 hit
- 1st: 1169ms / 125,266 bytes
- 2nd: **19.8ms** / 125,266 bytes (diff 0)
- ~59× faster.

### [PASS] #11 쿼터 graceful 메시지
quota=9999 강제 → HTTP 403 in 8ms, `{"error":"QUOTA_EXCEEDED","message":"…"}`.

### [PASS] #12 모바일·데스크탑 반응형
5 뷰포트 (320/375/414/768/1280) 모두 header + body overflow=false.

### [PASS] #13 Privacy / Terms 노출
`/privacy` 200, `/terms` 200.

### [PASS] #14 90일 자동 삭제
`RETENTION_DAYS = 90`, Privacy/PLAN 모두 통일.

### [PASS] #15 RLS PostgREST 차단
`Channel=true Video=true` 확인.

---

## 2. 보너스 — i18n 누락 재검증 (이번 라운드 새 fix 검증)

6차에서 발견된 footer + relative time 누락이 해소됐는지 EN 토글 후 5개 페이지에서 leak 측정 (YouTube 비디오 콘텐츠와 브랜드 로고는 제외):

| 페이지 | h1 | leak 수 | footer 첫 줄 |
|--------|-----|---------|-------------|
| / | "Hunt down outlier videos 🎯" | **0** | "© 2026 OutlierScope · Not an official YouTube partner · All videos owned by YouTube" |
| /curated | "Today's outliers 🔥" | **0** | (동일 EN 푸터) |
| /favorites | "My hunt log 📝" | **0** | (동일 EN 푸터) |
| /privacy | "Privacy Policy" | **0** | (동일 EN 푸터) |
| /terms | "Terms of Service" | **0** | (동일 EN 푸터) |

6차 평가에서 보고된 두 leak 모두 해소:
- `footer.tsx` 5개 한글 → `t.footer.{copyright,retentionNote,privacy,terms,contact}` 로 전환
- `formatRelativeTime(dateStr, msgs)` 시그니처 확장으로 카드/모달의 시간 표시도 locale 반응 (검색 결과 카드 시간이 EN 모드에선 "3 years ago", "1 year ago" 등으로 표시되는 것을 직전 라운드에서 확인)

i18n 전 표면 적용 완료. 남은 KO-only 는 `layout.tsx` 메타데이터(SEO 정적, locale routing 미도입 한 정상).

---

## 3. 판정 집계

| 항목 | 7차 |
|------|-----|
| README 셋업 | PASS |
| #1 outlier 점수 그리드 | PASS |
| #2 필터 | PASS |
| #3 배지·등급 | PASS |
| #4 카드 클릭 모달 | PASS |
| #5 YouTube 원본 링크 | PASS |
| #6 03:00 KST cron | PASS |
| #7 /curated | PASS |
| #8 ♥ 즐겨찾기 토글 | PASS |
| #9 /favorites localStorage 영속 | PASS |
| #10 Redis 캐시 hit | PASS |
| #11 쿼터 graceful 메시지 | PASS |
| #12 모바일 반응형 | PASS |
| #13 Privacy / Terms | PASS |
| #14 90일 자동 삭제 | PASS |
| #15 RLS PostgREST 차단 | PASS |

- **PASS 16 / PARTIAL 0 / FAIL 0**

회차 흐름: 1차 9P/4Pt/3F → 2차 13P/3Pt/0F → 3~7차 16P/0Pt/0F (유지)

이번 라운드의 i18n footer/relativeTime 보강 작업도 회귀 0건. PLAN 체크리스트 16개 모두 PASS 유지, 보너스 i18n 표면도 5개 페이지에서 EN leak 0 (YouTube 콘텐츠 제외).

---

VERDICT: SHIP IT
