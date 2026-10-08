-- Enable Row-Level Security on Prisma's own bookkeeping table.
-- 20260514095654_enable_rls_on_public_tables covered "Channel" and "Video" only;
-- "_prisma_migrations" lives in the public schema too and is flagged by Supabase
-- (rls_disabled_in_public) once `prisma migrate deploy` has run against the project.
-- No policies are defined: PostgREST roles (anon/authenticated) are blocked.
-- Prisma connects as the postgres role (BYPASSRLS), so migrations are unaffected.
-- ENABLE ROW LEVEL SECURITY is idempotent, so re-running is safe.

ALTER TABLE "public"."_prisma_migrations" ENABLE ROW LEVEL SECURITY;
