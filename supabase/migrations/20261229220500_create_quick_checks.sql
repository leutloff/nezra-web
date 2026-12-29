-- The quick checks of anonymous visitors: all inputs plus the result that the
-- server calculated from them. Visitors access the table with their own session,
-- so the policies, privileges and constraints below are the only protection
-- against requests that bypass the app.

-- Holds functions that the API must not expose.
create schema private;

create table public.quick_checks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid(),
  -- Null once the industry was deleted. All its values were copied.
  industry_id bigint,
  tour_start time not null,
  tour_end time not null,
  second_tour_start time,
  second_tour_end time,
  km_per_day double precision not null,
  -- ISO days: 1 is Monday, 7 is Sunday.
  work_days smallint[] not null,
  vehicle_count smallint not null,
  vehicle_class public.vehicle_class not null,
  consumption_kwh_per_100_km double precision not null,
  decision text not null,
  reasons text[] not null,
  total_power_kw double precision not null,
  constants_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- The app tells the two foreign keys apart by their names.
  constraint quick_checks_owner_id_fkey
    foreign key (owner_id) references auth.users (id) on delete cascade,
  constraint quick_checks_industry_id_fkey
    foreign key (industry_id) references public.industries (id)
    on delete set null,

  -- The rules for tours and work days are the same as in public.industries.
  constraint tour_times_in_5_minute_steps_before_24_00 check (
    extract(epoch from tour_start) % 300 = 0 and tour_start < '24:00'
    and extract(epoch from tour_end) % 300 = 0 and tour_end < '24:00'
  ),
  constraint second_tour_times_in_5_minute_steps_before_24_00 check (
    extract(epoch from second_tour_start) % 300 = 0
    and second_tour_start < '24:00'
    and extract(epoch from second_tour_end) % 300 = 0
    and second_tour_end < '24:00'
  ),
  constraint tour_start_differs_from_end check (tour_start <> tour_end),
  constraint second_tour_has_start_and_end
    check ((second_tour_start is null) = (second_tour_end is null)),
  -- Seconds after the first tour's start: first end < second start < second end.
  constraint second_tour_leaves_breaks_around_first_tour check (
    (extract(epoch from tour_end - tour_start) + 86400) % 86400
      < (extract(epoch from second_tour_start - tour_start) + 86400) % 86400
    and (extract(epoch from second_tour_start - tour_start) + 86400) % 86400
      < (extract(epoch from second_tour_end - tour_start) + 86400) % 86400
  ),

  constraint km_per_day_from_1_to_1000 check (km_per_day between 1 and 1000),
  constraint work_days_from_1_to_7_without_duplicates check (
    array_position(work_days, null) is null
    and cardinality(work_days) between 1 and 7
    and cardinality(work_days) =
      (1 = any (work_days))::int + (2 = any (work_days))::int
      + (3 = any (work_days))::int + (4 = any (work_days))::int
      + (5 = any (work_days))::int + (6 = any (work_days))::int
      + (7 = any (work_days))::int
  ),
  constraint vehicle_count_from_1_to_50 check (vehicle_count between 1 and 50),
  constraint consumption_from_1_to_200
    check (consumption_kwh_per_100_km between 1 and 200),

  constraint decision_is_go_or_no_go check (decision in ('GO', 'NO_GO')),
  constraint decision_is_go_exactly_without_reasons
    check ((decision = 'GO') = (cardinality(reasons) = 0))
);

-- For the latest check of a visitor, and for the cleanup of expired checks.
create index quick_checks_owner_id_updated_at_idx
  on public.quick_checks (owner_id, updated_at desc);
create index quick_checks_updated_at_idx on public.quick_checks (updated_at);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function private.set_updated_at() from public;

-- Lists every input and result column except industry_id: deleting an industry
-- sets it to null, which must not count as a change by the visitor.
create trigger set_updated_at
  before update of
    tour_start, tour_end, second_tour_start, second_tour_end, km_per_day,
    work_days, vehicle_count, vehicle_class, consumption_kwh_per_100_km,
    decision, reasons, total_power_kw, constants_version
  on public.quick_checks
  for each row execute function private.set_updated_at();

-- Visitors must not set id, owner_id, created_at and updated_at: that would let
-- them give a check to someone else or extend the retention period.
alter table public.quick_checks enable row level security;
revoke all on public.quick_checks from anon, authenticated;
grant select, delete on public.quick_checks to authenticated;
grant
  insert (
    industry_id, tour_start, tour_end, second_tour_start, second_tour_end,
    km_per_day, work_days, vehicle_count, vehicle_class,
    consumption_kwh_per_100_km, decision, reasons, total_power_kw,
    constants_version
  ),
  update (
    industry_id, tour_start, tour_end, second_tour_start, second_tour_end,
    km_per_day, work_days, vehicle_count, vehicle_class,
    consumption_kwh_per_100_km, decision, reasons, total_power_kw,
    constants_version
  )
  on public.quick_checks to authenticated;

create policy "Visitors read their own checks" on public.quick_checks
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "Visitors create their own checks" on public.quick_checks
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "Visitors update their own checks" on public.quick_checks
  for update to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "Visitors delete their own checks" on public.quick_checks
  for delete to authenticated using ((select auth.uid()) = owner_id);
