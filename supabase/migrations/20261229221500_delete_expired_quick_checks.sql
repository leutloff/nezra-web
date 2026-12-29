-- Limits how long visitor data is kept. Runs in the database, because the web app
-- would need a secret key and a scheduler for it.
create extension if not exists pg_cron with schema pg_catalog;

create function private.delete_expired_quick_checks()
returns void
language plpgsql
set search_path = ''
as $$
begin
  delete from public.quick_checks
    where updated_at < now() - interval '12 months';

  -- Checks reference their owner, so these locks make a visitor who saves right
  -- now wait. The delete below then sees every check saved before the locks.
  -- Without them, it could remove an identity together with a brand-new check.
  perform 1 from auth.users
    where is_anonymous
      and created_at < now() - interval '30 days'
      and not exists (
        select 1 from public.quick_checks where owner_id = users.id
      )
    for update;

  delete from auth.users
    where is_anonymous
      and created_at < now() - interval '30 days'
      and not exists (
        select 1 from public.quick_checks where owner_id = users.id
      );
end;
$$;
revoke execute on function private.delete_expired_quick_checks() from public;

select cron.schedule(
  'delete-expired-quick-checks',
  '17 3 * * *',
  'select private.delete_expired_quick_checks()'
);
