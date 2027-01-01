# MVP Scope: Quick Check

This page states what the Quick Check MVP contains, what waits, and which rules
apply. The scope belongs to
[NZR-14](https://linear.app/christian-brandt/issue/NZR-14). The `NZR` number
next to an item names the Linear issue that builds it.

The scope describes the target. What the app does today is specified in
[`openspec/specs/`](../openspec/specs/).

A change that departs from this scope updates this page in the same slice.

## Goal

A fleet owner picks an industry, adjusts tour and vehicles, and sees whether a
44 kW grid connection is enough to charge the fleet at the depot. The flow runs
from the screen through the server to stored data. It is one screen, in German
and English.

## Frontend

- **Language** (NZR-20): Switch between German and English. German is the
  default. Switching keeps all inputs and the result.
- **Industry** (NZR-20): Choice of the stored industries. The first one is
  chosen when the page opens. Choosing one fills all inputs. A warning appears
  before edited values are overwritten. Without industries, the visitor can fill
  in the form by hand.
- **Errors** (NZR-23): A field with an error has a red frame. An error never
  opens a dialog.
- **Tour** (NZR-20): Start and end of the tour, kilometers per day, weekdays. A
  second tour per day can be added and removed.
- **Vehicles** (NZR-20): Number, vehicle class, consumption with a reset to the
  class value. When a new vehicle class replaces an adjusted consumption, a
  notice names the previous value.
- **Result** (NZR-22): GO or NO-GO with every reason, power against the 44 kW
  limit, total power, charging window, charging time per vehicle, energy per
  week. While an input is missing or invalid, there is no result: a dash stands
  in place of each value.
- **Assumptions** (NZR-23): Opens from the result. Every constant with unit and
  source, the calculation steps with the current values, and the rules for GO.
  An adjusted consumption is named as the visitor's own value. While an input is
  missing or invalid, a dash stands in place of each value that depends on the
  inputs.
- **Saved check** (NZR-24): Saved automatically one second after the last change
  and restored when the page opens again, with the values of the constants of
  that time until an input changes. The page shows that it loads or saves, that
  the check is saved, and that loading or saving failed; the result stays
  visible. "Delete and start again" also removes the anonymous ID from the
  browser. A short privacy notice is always visible. Nobody is asked for
  consent. Whether the ID needs it is open: until the legal confirmation,
  anonymous sign-ins stay off in the hosted project, and nothing is saved there.

Every text a visitor sees exists in both languages, including error messages,
NO-GO reasons, industries, vehicle classes and the privacy notice. Interface
texts come from one translation file per language.

### Input limits

- **Tour start and end:** Times in 5-minute steps, start and end differ
- **Kilometers per day and vehicle:** 1 to 1000
- **Weekdays:** At least one
- **Vehicles:** 1 to 50, whole numbers
- **Consumption:** 1 to 200 kWh/100 km

## Backend logic

- Calculate and decide in pure functions, separate from screen, language and
  storage (NZR-17)
- Validate all inputs; invalid input gives an error, never a result (NZR-17)
- Calculate again on the server before saving, so a stored decision matches its
  inputs (NZR-19)
- Create, read, update and delete a visitor's own checks through an explicit
  anonymous per-visitor identity, and no one else's; enforce this with Supabase
  authorization policies (NZR-19)
- Let everyone read industries and only an admin change them (NZR-18)
- Set up Supabase and change the storage rule in `AGENTS.md` (NZR-16)

## Data model

- **`industries`**, kept in the database (NZR-18): Unique name in German and in
  English, one or two typical tours per day, kilometers per day, work days,
  number of vehicles, vehicle class, source
- **`quick_checks`**, kept in the database (NZR-19, NZR-24): Owner, industry if
  there is one, all inputs, decision, reasons as codes, total power, version and
  values of the constants, timestamps
- **Constants and vehicle classes**, kept in a file in the repository (NZR-17):
  Value, unit and source, with a version; vehicle classes with a German and an
  English name

## Rules

- The grid connection limit is 44 kW. Total power must stay below it, so exactly
  44 kW is NO-GO.
- GO means that the grid connection can deliver the energy of a whole week and
  that every vehicle can charge within the charging window of a work day.
- The building's base load is 4 kW.
- Each vehicle charges with at most 11 kW.
- Charging efficiency is 90 %. Nothing else is added to the consumption.
- The charging window of a work day is all time outside the tours. With two
  tours, both breaks count.
- Load management is always used. It spreads the charging over all hours of the
  week outside the tours. Days without tours count as charging time.
- Battery capacity plays no role in the decision.
- The calculation uses the value in the consumption field, which starts at the
  value of the vehicle class.
- The number of weekdays affects the weekly energy and the total power, and
  through it the decision.
- The result updates live. There is no Calculate button.
- Charging window and charging time are shown in hours and minutes, such as
  2 h 40 min.
- The rounding never contradicts the decision: a power below the limit is never
  shown as 44.0 kW, and the charging time is rounded up to the next full minute.
- A check is saved shortly after the inputs stop changing.
- Visitors do not register.
- Only an admin adds or changes industries, in the Supabase dashboard.

## Postponed

- NPS feedback
- Interaction tracking with its consent banner
- User-specific industries (NZR-21)
- An admin page in the app
- ROI and payback
- Yearly energy
- Pixel-perfect or fully responsive design

## References

Details come from the prototype repository `nezra-proto`, which is private. This
scope takes precedence, then the files in this order:

1. [Business logic spec](https://github.com/leutloff/nezra-proto/blob/main/docs/business-logic-spec.md)
2. [UI spec](https://github.com/leutloff/nezra-proto/blob/main/docs/ui-spec.md)
3. [Prototype screen](https://github.com/leutloff/nezra-proto/blob/main/prototypes/proto-quick-check/screen1.html)
