-- 떡상헌터 사전 수집: Supabase Cron 등록
--
-- Vercel Hobby 크론은 하루 1회만 돌 수 있어서, 하루보다 자주 도는 작업
-- (track 10분, popular 1시간)은 Supabase Cron이 Vercel 엔드포인트를 호출한다.
-- 하루 1회 작업(discover, channels, cleanup)은 vercel.json 크론이 맡는다.
--
-- 적용: Supabase 대시보드 → SQL Editor에서 이 파일을 순서대로 실행.
-- 1번의 <CRON_SECRET>은 Vercel 환경변수 CRON_SECRET과 같은 값으로 바꾼다.
-- 이 파일 자체에는 비밀값을 넣지 말 것 (저장소가 공개 상태).

-- 0. 확장 (대시보드 Database → Extensions에서 켜도 된다)
create extension if not exists pg_cron;
create extension if not exists pg_net;

-- 1. 비밀값을 Vault에 저장 (한 번만)
select vault.create_secret('https://ddeoksang-hunter.vercel.app', 'ddeoksang_app_url');
select vault.create_secret('<CRON_SECRET>', 'ddeoksang_cron_secret');

-- 2. Vercel 크론 엔드포인트를 부르는 함수
create or replace function public.ddeoksang_call_cron(job text)
returns bigint
language sql
set search_path = ''
as $$
  select net.http_get(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'ddeoksang_app_url')
           || '/api/cron/' || job,
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'ddeoksang_cron_secret')
    ),
    -- 작업은 최대 약 4분 돈다 (Vercel 함수 최대 300초)
    timeout_milliseconds := 290000
  );
$$;

-- PostgREST(anon/authenticated)에서 부를 수 없게 막는다
revoke all on function public.ddeoksang_call_cron(text) from public, anon, authenticated;

-- 3. 일정 등록 (같은 이름으로 다시 실행하면 일정이 바뀐다)
select cron.schedule('ddeoksang-track', '*/10 * * * *', $$ select public.ddeoksang_call_cron('track') $$);
select cron.schedule('ddeoksang-popular', '5 * * * *', $$ select public.ddeoksang_call_cron('popular') $$);

-- 확인용 쿼리 -------------------------------------------------------------
-- 등록된 일정:          select jobname, schedule, active from cron.job;
-- 크론 실행 기록:       select * from cron.job_run_details order by start_time desc limit 20;
-- HTTP 응답 (6시간 보관): select id, status_code, left(content, 300), error_msg, created
--                        from net._http_response order by created desc limit 20;
-- 수집 작업 결과:       select job, "startedAt", "unitsUsed", stats, errors
--                        from "CollectionRun" order by id desc limit 20;
-- 오늘 작업별 쿼터:      select job, sum("unitsUsed") from "CollectionRun"
--                        where "startedAt" > now() - interval '1 day' group by job;
--
-- 멈추기:               select cron.unschedule('ddeoksang-track');
--                       select cron.unschedule('ddeoksang-popular');
