-- Called by GET /api/health: proves that the API reaches the database and that
-- migrations were applied.
create function public.health_check()
returns text
language sql
stable
security invoker
set search_path = ''
as $$ select 'ok'::text $$;

revoke execute on function public.health_check() from public;
grant execute on function public.health_check() to anon, authenticated;
