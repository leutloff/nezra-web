# Proposal

## Why

The Quick Check decides for a single work day. Days without tours give more time
to charge, but do not count today. The product owner decided on 2026-12-30: the
answer is GO whenever the 44 kW connection can deliver the energy that the fleet
needs in a whole week.

## What Changes

- **BREAKING** The power of the fleet becomes the energy of a week divided by
  all hours of the week outside the tours, including days without tours. The
  total power and the grid limit rule use this value.
- The number of weekdays now affects the total power and can change the
  decision. With tours on all 7 days, nothing changes.
- A vehicle that needs longer to charge than its charging window on a work day
  still leads to NO-GO, as the product owner confirmed.
- The version of the constants becomes `2.0.0`, so that stored checks of the
  previous calculation can be told apart. They keep their stored result until
  their next update.

Example: 10 vehicles, a tour from 07:00 to 17:00, 200 km per day,
26 kWh/100 km, Monday to Friday. The total power is 28.5 kW and the decision GO.
Today it is 45.3 kW and NO-GO.

This change comes before `add-quick-check-result` and
`add-quick-check-assumptions`, whose plans already use its values. It does not
depend on `add-quick-check-form`.

Out of scope: checking battery capacity, different tours per weekday, and any
visible change.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `quick-check-calculation`: total power and grid limit rule cover a whole week,
  and weekdays affect both
- `quick-check-storage`: one example has another total power

## Impact

- `lib/quick-check/run-quick-check.ts` and the version in
  `lib/quick-check/constants.ts`, with their tests.
- The database tests in `app/quick-check-actions.db.test.ts` that expect a
  total power.
- `docs/mvp-scope.md` states the old rule and changes with it.
- No migration, no new dependency, and no change to the inputs.
