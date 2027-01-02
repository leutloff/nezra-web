-- Stores the values of the constants with each check, so that a loaded result
-- stays valid after the constants have changed.

-- The defaults fill the rows that exist now: these are the only values the
-- constants ever had. Adding columns does not fire the trigger, so the time of
-- the last change, and with it the retention period, stays the same.
alter table public.quick_checks
  add column grid_limit_kw double precision not null default 44,
  add column max_charging_power_per_vehicle_kw double precision not null
    default 11,
  add column base_load_kw double precision not null default 4,
  add column charging_efficiency double precision not null default 0.9,

  -- NaN is greater than every other number, so the upper limits reject it too.
  add constraint grid_limit_is_positive
    check (grid_limit_kw > 0 and grid_limit_kw < 'Infinity'),
  add constraint max_charging_power_is_positive check (
    max_charging_power_per_vehicle_kw > 0
    and max_charging_power_per_vehicle_kw < 'Infinity'
  ),
  add constraint base_load_is_not_negative
    check (base_load_kw >= 0 and base_load_kw < 'Infinity'),
  add constraint charging_efficiency_is_at_most_1
    check (charging_efficiency > 0 and charging_efficiency <= 1);

-- From now on, every request must name the values it calculated with.
alter table public.quick_checks
  alter column grid_limit_kw drop default,
  alter column max_charging_power_per_vehicle_kw drop default,
  alter column base_load_kw drop default,
  alter column charging_efficiency drop default;

-- Lists every input and result column except industry_id: deleting an industry
-- sets it to null, which must not count as a change by the visitor.
create or replace trigger set_updated_at
  before update of
    tour_start, tour_end, second_tour_start, second_tour_end, km_per_day,
    work_days, vehicle_count, vehicle_class, consumption_kwh_per_100_km,
    decision, reasons, total_power_kw, constants_version, grid_limit_kw,
    max_charging_power_per_vehicle_kw, base_load_kw, charging_efficiency
  on public.quick_checks
  for each row execute function private.set_updated_at();

grant
  insert (
    grid_limit_kw, max_charging_power_per_vehicle_kw, base_load_kw,
    charging_efficiency
  ),
  update (
    grid_limit_kw, max_charging_power_per_vehicle_kw, base_load_kw,
    charging_efficiency
  )
  on public.quick_checks to authenticated;
