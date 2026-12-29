# Design

## Context

See the [proposal](proposal.md) for the motivation and the settled questions,
and the [spec](specs/quick-check-calculation/spec.md) for the requirements. What
shapes the approach:

- `lib/` holds only the industry list and its SQLite storage. Nothing calculates
  yet, and the repository has no validation library.
- The formulas come from the
  [business logic spec](https://github.com/leutloff/nezra-proto/blob/main/docs/business-logic-spec.md).
  The [MVP scope](../../../docs/mvp-scope.md) takes precedence, for example for
  the limit of 1000 km.
- NZR-19 passes unknown data from the browser and stores decision, reason codes,
  total power and the version of the constants. NZR-20 runs the same code in the
  browser on every input.
- NZR-18 plans the same limits and the same tour rules as database constraints,
  and the same four vehicle class IDs as a Postgres enum.

## Goals / Non-Goals

**Goals:** One implementation for browser and server. NZR-19, NZR-20, NZR-22 and
NZR-23 can use it without changing it.

**Non-Goals:** A model of single vehicles, batteries or charging schedules, and
constants that can be edited without a new version of the app.

## Decisions

1. **Three small modules in `lib/quick-check/`.** `constants.ts` holds the data,
   `validate-input.ts` checks the input and `run-quick-check.ts` calculates.
   They import only from each other. That keeps React, the browser and Supabase
   out and lets them run on both sides.
2. **One entry point that takes unknown data.**
   `runQuickCheck(input: unknown, constants = quickCheckConstants)` returns
   `{ ok: true, input, result }` or `{ ok: false, errors }`, the pattern of
   `lib/industry.ts`. Nobody can calculate and forget the validation. The
   returned `input` is typed and holds only known fields, so NZR-19 can store
   it. The second parameter exists for tests such as TC5 with another base load.
3. **Input and result keep the names of the proto spec**, except for the tours:

   - `tours`: one or two entries of `{ start, end }`, both `HH:MM`
   - `kmPerDay`, `workDaysPerWeek`, `vehicleCount`, `vehicleClassId`
   - `consumptionKwhPer100Km`: the value of the input field, which the proto
     input does not have

   A list of tours keeps the calculation free of special cases: the window is
   24 hours minus the duration of every tour. `workDaysPerWeek` stays a number,
   as NZR-19 plans it, because the calculation does not need to know which days
   are selected. The industry is not an input, since it does not affect the
   result.
4. **The result** has `decision` (`GO` or `NO_GO`), `reasons`,
   `chargingWindowHours`, `energyPerVehicleKwh`, `gridEnergyPerVehicleKwh`,
   `chargingHoursPerVehicle`, `availableChargingPowerKw`,
   `requiredFleetPowerKw`, `totalPowerKw`, `weeklyEnergyKwh`,
   `peakPowerWithoutLoadManagementKw`, `loadManagementRequired` and
   `constantsVersion`. The proto field `assumptions` is left out, because NZR-23
   can read value, unit and source directly from the constants.
5. **Compare with a tolerance of 1e-9.** Without it, the strict limit fails: in
   a trial with all whole vehicle and kilometer numbers, 5-minute windows and
   consumption in steps of 0.1, 29,181 of 137,642 inputs with exactly 44 kW came
   out as 43.99999999999999 kW and would have been a GO. The total power is
   therefore too high from `gridLimitKw - 1e-9`, and the charging time too long
   only above `chargingWindowHours + 1e-9`. The same rule decides whether load
   management is required. Rounding before the comparison was rejected, because
   it would move the limit, for example to 43.995 kW. Values in the result stay
   unrounded; formatting belongs to the screen.
6. **Validation by hand instead of zod.** The proto spec names zod. Five number
   and ID checks and the tour rules need fewer than 100 lines, the codes and
   fields are our own anyway, and the browser loads no library for them.
7. **Errors as `{ field, code }`, at most one per field.** Fields are the input
   names, for tours `tours`, `tours.0`, `tours.0.start`, `tours.0.end` and the
   same with `1`. Codes:

   - `NOT_A_NUMBER`: missing, not of type number, `NaN` or infinite
   - `NOT_A_WHOLE_NUMBER`: whole number expected
   - `OUT_OF_RANGE`: outside the limits
   - `UNKNOWN_VEHICLE_CLASS`: not in the constants
   - `INVALID_TOUR_COUNT`: `tours` is not a list of one or two entries
   - `INVALID_TIME`: missing, not `HH:MM`, or not in 5-minute steps
   - `INVALID_WINDOW`: start equals end, on `tours.0` or `tours.1`
   - `OVERLAPPING_TOURS`: no break between the tours, on `tours.1`

   Times are checked first, then each tour, then both together, so one wrong
   time does not cause further errors.
8. **Breaks are checked as in NZR-18:** as minutes after the first tour's start,
   modulo 24 hours, first end < second start < second end. The database and the
   calculation then accept the same tours.
9. **Constants as a TypeScript file.** `quickCheckConstants` has `version`, the
   four constants as `{ value, unit, source }`, and `vehicleClasses` as a list
   with `id`, `label.de`, `label.en`, `consumptionKwhPer100Km` and `source`. The
   type checker rejects a missing field or an unknown ID before the app is
   built. That replaces `loadPresets` of the proto spec and its check at run
   time. A JSON file would need that check. `loadManagementAvailable` is left
   out, because it is always true and nothing reads it.
10. **The version is a string, starting with `1.0.0`.** It changes whenever a
    value that affects a result changes, including a consumption value. A test
    compares version and values with a fixed copy, so changing a value fails
    until somebody touches the test, where a comment asks for a new version.
11. **Sources of the consumption values.** Each source text starts with
    "Assumption" and names the range found and its references. Candidates from
    the search on 2026-12-29, in kWh/100 km:

    - `small-car`, 16: 15.9 to 19.9 in the
      [ADAC comparison](https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/elektroauto/guenstigste-elektro-kleinwagen-vergleich/)
    - `compact-van`, 22: Renault Kangoo E-Tech with 15.5 at
      [Edison](https://edison.media/verkehr/renault-kangoo-rapid-e-tech-der-tueroeffner/25227939/)
      and 24.6 at
      [Auto Bild](https://www.autobild.de/artikel/renault-kangoo-e-tech-fahrbericht-25732291.html)
    - `large-van`, 26: eSprinter with 21.9 at
      [auto motor und sport](https://www.auto-motor-und-sport.de/elektroauto/verbrauchstest-mercedes-esprinter-prototyp-2-19-kwh/),
      E-Transit with 24 to 26 in the city and 30 to 32 on the motorway at
      [electrive](https://www.electrive.com/2023/02/07/ford-e-transit-review-opening-up-new-ways)
    - `refrigerated-van`, 30: no measurement found; an estimate of 4 above the
      large van
    - Charging efficiency, 90 %: losses of about 5 to 10 % at a wallbox in the
      [ADAC study](https://www.adac.de/rund-ums-fahrzeug/elektromobilitaet/laden/ladeverluste-elektroauto-studie/)

    These figures come from search results. The pages themselves could not be
    opened from the planning environment. Task 1.1 checks them before they
    become a source in the app.

## Risks / Trade-offs

- [The values for the small car and the large van are at the lower end of the
  tests, so a check can be too optimistic] → The source says "Assumption", the
  owner can change the consumption, and a new value only needs a new version.
- [Some published values already include charging losses, and the calculation
  adds them again] → The error is on the safe side, about 10 %. The MVP scope
  fixes the 90 %.
- [Both breaks count, but vehicles may not be at the depot at noon] → The rule
  goes into the MVP scope, and NZR-23 shows it with the assumptions. An owner
  without charging at noon can enter one long tour.
- [The model does not check whether the battery lasts for a tour, so 1000 km per
  day can be a GO] → Known limit of the MVP, unchanged from the proto spec.
- [A total power of 43.996 kW is a GO but reads "44.0 kW" when rounded] → NZR-22
  has to choose a display that does not contradict the decision.
- [NZR-18 and this change define limits, tour rules and class IDs twice] →
  Whichever is implemented second adds a type check that compares the IDs with
  the generated database types.
