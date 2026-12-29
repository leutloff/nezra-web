# Proposal

## Why

The Quick Check promises a GO or NO-GO, but nothing in the app calculates it
yet. [NZR-17](https://linear.app/christian-brandt/issue/NZR-17) builds this
core, which the storage
([NZR-19](https://linear.app/christian-brandt/issue/NZR-19)) and the input form
([NZR-20](https://linear.app/christian-brandt/issue/NZR-20)) wait for.

## What Changes

- Decide GO or NO-GO from tours, fleet and grid limit, and name every rule that
  failed.
- Calculate charging window, energy and charging time per vehicle, total power
  and weekly energy.
- Accept one or two tours per day, because the care service of
  [NZR-18](../../store-industry-presets/proposal.md) drives in the morning and
  in the evening.
- Check all inputs. Invalid input gives errors that name the field, never a
  result.
- Keep the constants and the four vehicle classes in one versioned file, each
  value with its source and each class with a German and an English name.
- Add to the [MVP scope](../../../../docs/mvp-scope.md) what counts as charging
  window, that load management is always used, and that battery capacity plays
  no role.

### Settled questions

The product owner decided on 2026-12-29:

- **Two tours:** Both breaks count as charging window. For the care service that
  is 6 + 10 = 16 hours. This assumes that the vehicles are at the depot during
  both breaks.
- **Consumption values:** The values of `nezra-proto` stay: 16, 22, 26 and
  30 kWh/100 km. They are assumptions, supported by published tests as far as
  they exist. The product owner accepted the sources for now. For the
  refrigerated van no measurement was found.
- **Load management:** It is always used, without exception. The proto spec lists
  `peakPowerWithoutLoadManagementKw` and `loadManagementRequired` without
  defining them. Both are dropped, because they describe a case that does not
  exist.
- **Battery capacity:** It plays no role in the decision for now.

### Differences from the issue

NZR-17 asks for TC1 to TC8 of the
[business logic spec](https://github.com/leutloff/nezra-proto/blob/main/docs/business-logic-spec.md).
TC1 to TC6 are covered, except for the two dropped load management values in TC1
and TC2. TC7 and TC8 also test industries, which the MVP scope has since moved
to the database. These parts are not covered here:

- An unknown industry is rejected when a check is saved (NZR-19).
- Reading and checking industry presets belongs to NZR-18.
- Filling the inputs from an industry and noticing edited values belong to
  NZR-20.

Out of scope: any visible change, texts for reasons and errors (NZR-20 and
NZR-22), the list of assumptions on the screen (NZR-23), storage, yearly energy,
and battery capacity.

## Capabilities

### New Capabilities

- `quick-check-calculation`: checking the inputs of a Quick Check, calculating
  charging window, power and energy, and deciding GO or NO-GO, with the
  constants and vehicle classes behind it.

### Modified Capabilities

None.

## Impact

- New folder `lib/quick-check/` with its tests. No existing code changes, and
  visitors see no difference.
- `docs/mvp-scope.md` gets the new rules.
- No new dependency, no database and no network access. The change does not
  depend on NZR-16 or NZR-18.
- [`add-quick-check-storage`](../../add-quick-check-storage/design.md) (NZR-19)
  plans one tour per check. It needs a second tour before it is applied. Its
  task 1.1 already compares the plan with this change.
