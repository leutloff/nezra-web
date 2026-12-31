# Design

## Context

See the [proposal](proposal.md) for the motivation and the
[calculation spec](specs/quick-check-calculation/spec.md) for the requirements.
`calculate()` in `lib/quick-check/run-quick-check.ts` divides the energy of one
day by the charging window of one day. The Server Actions of NZR-19 use the same
function, so stored results follow without a change there.

The new formula was tried out in a scratch copy with 943,250 valid inputs. With
7 work days, every decision is the same as today.

## Goals / Non-Goals

**Goals:** One total power that explains the decision, for the result, the
explanation and the stored check.

**Non-Goals:** A simulation of single days or of the state of charge.

## Decisions

1. **The week has 168 hours minus the hours of all tours.** The result gets
   `weeklyChargingWindowHours`, calculated as 168 minus the work days times the
   tour hours of one day. Adding up work days and free days gives the same
   number, but reads wrongly for a tour that ends after midnight on a free day.
2. **`requiredFleetPowerKw` is `weeklyEnergyKwh` divided by this window.** The
   name and the rule for `GRID_LIMIT_EXCEEDED` stay, so reasons, storage and
   later screens need no new code. Comparing energy with energy (needed and
   possible kWh per week) decides the same, but gives no total power to show
   against 44 kW.
3. **The window of a vehicle stays the one of a work day.** `chargingWindowHours`
   and `VEHICLE_WINDOW_TOO_SHORT` do not change. The product owner chose this
   over dropping the rule.
4. **Raise the version to `2.0.0`, although no constant changes.** The version is
   the only mark on a stored check that tells how it was calculated. The comment
   in `constants.ts` then says that it also changes with the formula. A second
   version would need a migration.

## Risks / Trade-offs

- [Charging on free days for the days after needs batteries that hold more than
  one day] → Not checked, as battery capacity plays no role in the MVP. The
  explanation of NZR-23 says so.
- [The total power is an average over the week, so the load on a single work day
  can be higher or lower] → Accepted. Load management keeps the connection below
  its limit.
- [A visitor sees another result than the stored one] → No screen shows stored
  checks before NZR-24, which decides about earlier versions.
