# 📋 월요일 아침 보고 — OutlierScope Phase 2

> 주말 동안 자체 검증 + Phase 2 A안 구현 완료. 이 문서는 출근 후 확인해야 할 사항 정리입니다.

---

## ✅ 주말에 완료된 것

### 1. 자체 검증 + 버그 수정
| 항목 | 결과 |
|---|---|
| 프로덕션 빌드 | ✅ Pass (에러 0, 경고 0) |
| TypeScript 타입 체크 | ✅ Pass |
| 코드 전수 리뷰 | ✅ 완료 |

**수정된 버그 3건:**
- `formatRelativeTime`: 미래 날짜 (음수 diff) 가드 추가 → "방금 전" 잘못 표시 방지
- `page.tsx`: fetch 실패 시 UI에 에러 배너 + 재시도 버튼 (기존엔 console.error만 찍고 로딩 상태 유지)
- 429 (Rate limit) / 403 (Quota 초과) 에러 별로 한글 메시지 분기

### 2. Phase 2 A안 구현 완료
| 단계 | 상태 |
|---|---|
| Prisma 클라이언트 생성 | ✅ |
| Prisma 7 브레이킹 체인지 대응 (schema/config 분리) | ✅ |
| 시드 키워드 10개 정의 | ✅ |
| `/api/cron/collect` 엔드포인트 + CRON_SECRET 인증 | ✅ |
| `/api/videos/curated` DB 조회 엔드포인트 | ✅ |
| `/curated` 페이지 UI | ✅ |
| 헤더에 "큐레이션" 탭 추가 | ✅ |
| `vercel.json` crons 설정 (UTC 18:00 = KST 03:00) | ✅ |
| GitHub push | ✅ |

### 3. 수집 로직 요약
```
매일 KST 03:00 (트래픽 없는 시간)
  → 시드 키워드 10개 순회 (먹방/코딩/여행/K-POP/게임/뷰티/운동/브이로그/주식/요리)
  → YouTube API 검색 (각 ~100 quota, 총 ~1,000/day)
  → Outlier Score ≥ 30 + 광고 제외 필터
  → Supabase DB에 Channel + Video upsert (중복 방지)
```

일일 quota 사용량: **약 1,000 units** (일 10,000 한도의 10%)

---

## ⚠️ 사용자가 직접 해야 할 것 (오늘 출근 직후)

### 작업 1: Supabase DB에 스키마 push (필수, 5분)

로컬에서 실행 (사용자의 네트워크는 Supabase 도달 가능):

```bash
cd /Users/michael/Desktop/auto_youtube/outlierscope
npx prisma db push
```

예상 결과:
```
Your database is now in sync with your Prisma schema. Done in XXXms.
```

**⚠️ 에러 발생 시:**
- `P1001: Can't reach database server` → Supabase 프로젝트가 1주일 이상 비활성화되면 일시 중지됨.
  https://supabase.com/dashboard 접속 → 프로젝트 → "Restore" 클릭.
- 또는 DATABASE_URL을 **Transaction pooler** 주소로 바꿔야 할 수 있음 (IPv6 제약).
  Supabase → Project Settings → Database → Connection string → **"Transaction"** 탭의 URL 복사.

### 작업 2: Vercel 환경변수에 CRON_SECRET 추가 (필수, 2분)

1. 랜덤 시크릿 생성:
   ```bash
   openssl rand -hex 32
   ```
2. 출력된 64자 문자열 복사
3. https://vercel.com/silibah-ux/outlierscope/settings/environment-variables 접속
4. **"Add New"** → Name: `CRON_SECRET`, Value: (복사한 값), Environment: All → **Save**
5. **Redeploy** 필요 (환경변수는 재배포 시 적용):
   Deployments 탭 → 최신 커밋 → "⋯" → **Redeploy**

### 작업 3: Cron 수동 테스트 (선택, 5분)

Vercel Cron은 하루 1번만 자동 실행. 즉시 테스트하려면 직접 호출:

```bash
# 1) .env.local에도 CRON_SECRET 추가 (작업 2에서 생성한 동일 값)
echo "CRON_SECRET=여기에_복사한값" >> .env.local

# 2) 수동 호출 (배포 완료 후)
curl -H "Authorization: Bearer $(grep CRON_SECRET .env.local | cut -d= -f2)" \
  https://outlierscope.vercel.app/api/cron/collect
```

예상 응답:
```json
{
  "ok": true,
  "report": {
    "keywordsProcessed": 10,
    "totalVideosFound": 500,
    "videosSavedCount": 40,
    "channelsSavedCount": 25,
    "durationMs": 45000,
    "perKeyword": [...]
  }
}
```

### 작업 4: 배포 확인 (1분)

https://outlierscope.vercel.app/curated 접속 →
- 처음엔 "큐레이션 데이터는 매일 자정에 수집됩니다" 안내 표시 (정상)
- 작업 3을 완료한 후엔 수집된 영상들이 표시됨

---

## 🗓️ Cron 자동 실행 스케줄

Vercel이 **매일 UTC 18:00 (한국 시간 03:00)** 에 자동 호출.

첫 자동 실행: 작업 2의 redeploy 완료 후 **다음 03:00 AM KST**

Vercel Hobby plan 무료 범위 내에서 동작 (cron 하루 1회 한도).

---

## 📊 완료된 코드 변경 요약

신규 파일 5개:
- `src/lib/cron/seed-keywords.ts` (시드 키워드 설정)
- `src/lib/cron/collector.ts` (수집 로직 + getCuratedVideos 쿼리)
- `src/app/api/cron/collect/route.ts` (Cron 엔드포인트)
- `src/app/api/videos/curated/route.ts` (DB 조회 API)
- `src/app/curated/page.tsx` (큐레이션 UI)

수정 파일 8개:
- `prisma/schema.prisma` (Prisma 7 대응)
- `prisma.config.ts` (.env.local 로드)
- `src/lib/prisma.ts` (싱글톤 + datasourceUrl)
- `src/app/page.tsx` (에러 UI)
- `src/lib/format.ts` (미래 날짜 가드)
- `src/components/layout/header.tsx` (큐레이션 탭)
- `vercel.json` (crons 설정)
- `.env.example` (CRON_SECRET 추가)

**총 커밋:** `7ae0e53` (main 브랜치)

---

## 🎯 다음 단계 후보

작업 1~4 완료 후 다음 중 선택:

### Option A: Phase 2 계속 확장
- 시드 키워드 20개로 확대
- 수집 결과 분석 대시보드 (일별 수집 추이, 점수 분포)
- 홈 페이지에서 "최근 수집된 MEGA 아웃라이어" 자동 표시

### Option B: Phase 3 AI 인사이트
- Claude API로 큐레이션 영상 제목/썸네일 패턴 분석
- "이번주 아웃라이어 트렌드 요약" 주간 리포트

### Option C: 수익화 준비
- Supabase Auth 로그인
- Free/Pro 플랜 분리
- Toss Payments 연동

어느 방향이 좋을지 결정되면 알려주세요.

---

**주말 동안 수고하셨고, 문제없이 Phase 2까지 완료했습니다. 🎉**
