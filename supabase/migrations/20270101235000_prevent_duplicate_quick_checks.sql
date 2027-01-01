-- The browser chooses one key per form and sends it each time it creates the
-- check. If an answer is lost, the next attempt changes the check that exists
-- instead of adding a second one.
alter table public.quick_checks
  -- Null for checks from before this column. Nulls never conflict.
  add column creation_key uuid,
  -- Per owner, so that a key reveals nothing about the checks of others.
  add constraint creation_key_is_unique_per_owner
    unique (owner_id, creation_key),

  -- The form accepts at most two decimals, so it could not restore more.
  add constraint km_per_day_has_at_most_2_decimals
    check (round(km_per_day::numeric, 2)::double precision = km_per_day),
  add constraint consumption_has_at_most_2_decimals check (
    round(consumption_kwh_per_100_km::numeric, 2)::double precision
      = consumption_kwh_per_100_km
  );

-- An insert that meets an existing check also sets its key again.
grant insert (creation_key), update (creation_key)
  on public.quick_checks to authenticated;
