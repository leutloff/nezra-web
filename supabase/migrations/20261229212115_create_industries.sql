-- Typical values per industry that fill the Quick Check. An admin edits the rows
-- in the dashboard, where no app code checks them, so the constraints hold every
-- rule and are named after it.
create type public.vehicle_class as enum (
  'small-car',
  'compact-van',
  'large-van',
  'refrigerated-van'
);

create table public.industries (
  id bigint generated always as identity primary key,
  name_de text not null,
  name_en text not null,
  tour_start time not null,
  tour_end time not null,
  second_tour_start time,
  second_tour_end time,
  km_per_day integer not null,
  -- ISO days: 1 is Monday, 7 is Sunday.
  work_days smallint[] not null,
  vehicle_count integer not null,
  vehicle_class public.vehicle_class not null,
  source text not null,

  constraint name_de_has_1_to_100_characters_without_surrounding_spaces
    check (char_length(name_de) between 1 and 100 and name_de !~ '^\s|\s$'),
  constraint name_en_has_1_to_100_characters_without_surrounding_spaces
    check (char_length(name_en) between 1 and 100 and name_en !~ '^\s|\s$'),

  -- The type also accepts 24:00, which is the same time of day as 00:00.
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
  -- Tours may cross midnight, so compare seconds after the first tour's start:
  -- first end < second start < second end. A second end at the first start
  -- gives 0 and is rejected too.
  constraint second_tour_leaves_breaks_around_first_tour check (
    (extract(epoch from tour_end - tour_start) + 86400) % 86400
      < (extract(epoch from second_tour_start - tour_start) + 86400) % 86400
    and (extract(epoch from second_tour_start - tour_start) + 86400) % 86400
      < (extract(epoch from second_tour_end - tour_start) + 86400) % 86400
  ),

  constraint km_per_day_from_1_to_1000 check (km_per_day between 1 and 1000),
  -- The number of entries equals the number of days they contain, so no day
  -- appears twice and no entry is outside 1 to 7.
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
  constraint source_is_not_empty check (source ~ '\S')
);

create unique index industries_name_de_is_unique
  on public.industries (lower(name_de));
create unique index industries_name_en_is_unique
  on public.industries (lower(name_en));

-- Visitors only read. Without the privileges, a write fails with an error; row
-- level security alone would silently change nothing and not cover TRUNCATE.
alter table public.industries enable row level security;
revoke all on public.industries from anon, authenticated;
grant select on public.industries to anon, authenticated;
create policy "Everyone reads industries" on public.industries
  for select to anon, authenticated using (true);

insert into public.industries (
  name_de, name_en, tour_start, tour_end, second_tour_start, second_tour_end,
  km_per_day, work_days, vehicle_count, vehicle_class, source
) values
  (
    'Pflegedienst', 'Care service', '06:00', '10:00', '16:00', '20:00',
    80, '{1,2,3,4,5,6,7}', 5, 'small-car',
    'Tour times and work days: product owner, 2026-12-29. Other values: nezra-proto industry-presets.json 0.1.0'
  ),
  (
    'Bäckerei', 'Bakery', '04:00', '12:00', null, null,
    120, '{1,2,3,4,5,6}', 3, 'compact-van',
    'nezra-proto industry-presets.json 0.1.0'
  ),
  (
    'Metzgerei', 'Butcher', '06:00', '14:00', null, null,
    100, '{1,2,3,4,5,6}', 2, 'refrigerated-van',
    'nezra-proto industry-presets.json 0.1.0'
  ),
  (
    'Handwerk', 'Craft trades', '07:00', '17:00', null, null,
    60, '{1,2,3,4,5}', 6, 'large-van',
    'nezra-proto industry-presets.json 0.1.0'
  );
