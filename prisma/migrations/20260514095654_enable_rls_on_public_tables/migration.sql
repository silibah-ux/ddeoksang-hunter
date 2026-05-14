-- Enable Row-Level Security on all public schema tables.
-- No policies are defined: PostgREST roles (anon/authenticated) are blocked from any access.
-- Prisma connects as the postgres role (BYPASSRLS), so application queries are unaffected.
-- See ~/.claude/projects/-Users-michael-Projects-outlierscope/memory/project_supabase_rls.md

ALTER TABLE "public"."Channel" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."Video" ENABLE ROW LEVEL SECURITY;
