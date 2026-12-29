# MVP Scope: Quick Check

This page states what the Quick Check MVP contains, what waits, and which rules apply. The scope belongs to [NZR-14](https://linear.app/christian-brandt/issue/NZR-14). The `NZR` number next to an item names the Linear issue that builds it.

The scope describes the target. What the app does today is specified in [`openspec/specs/`](../openspec/specs/). Until their issues are done, industries stay in SQLite and any visitor can add one.

A change that departs from this scope updates this page in the same slice.

## Goal

A fleet owner picks an industry, adjusts tour and vehicles, and sees whether a 44 kW grid connection is enough to charge the fleet at the depot. The flow runs from the screen through the server to stored data. It is one screen, in German and English.

## Frontend

| Element | Content | Issue |
| --- | --- | --- |
| Language | Switch between German and English. German is the default. Switching keeps all inputs and the result. | NZR-20 |
| Industry | Choice of the stored industries. Choosing one fills all inputs. A warning appears before edited values are overwritten. | NZR-20 |
| Tour | Start, end, kilometers per day, weekdays | NZR-20 |
| Vehicles | Number, vehicle class, consumption with a reset to the class value | NZR-20 |
| Result | GO or NO-GO with every reason, power against the 44 kW limit, total power, charging window, charging time per vehicle, energy per week | NZR-22 |
| Assumptions | Every constant with unit and source, and the calculation steps with the current values | NZR-23 |
| Saved check | Loading, saving and error states, delete and start again, short privacy notice | NZR-24 |

Every text a visitor sees exists in both languages, including error messages, NO-GO reasons, industries, vehicle classes and the privacy notice. Interface texts come from one translation file per language.

### Input limits

| Input | Allowed |
| --- | --- |
| Tour start and end | Times in 5-minute steps, start and end differ |
| Kilometers per day and vehicle | 1 to 1000 |
| Weekdays | At least one |
| Vehicles | 1 to 50, whole numbers |
| Consumption | 1 to 200 kWh/100 km |

## Backend logic

- Calculate and decide in pure functions, separate from screen, language and storage (NZR-17)
- Validate all inputs; invalid input gives an error, never a result (NZR-17)
- Calculate again on the server before saving, so a stored decision matches its inputs (NZR-19)
- Create, read, update and delete a visitor's own checks through an explicit anonymous per-visitor identity, and no one else's; enforce this with Supabase authorization policies (NZR-19)
- Let everyone read industries and only an admin change them (NZR-18)
- Set up Supabase next to SQLite and change the storage rule in `AGENTS.md` (NZR-16)
- Remove SQLite once the industries come from Supabase (NZR-15)

## Data model

| Data | Holds | Kept in |
| --- | --- | --- |
| `industries` | Unique name in German and in English, typical tour, kilometers per day, work days, number of vehicles, vehicle class, source | Database (NZR-18) |
| `quick_checks` | Owner, industry, all inputs, decision, reasons as codes, total power, version of the constants, timestamps | Database (NZR-19) |
| Constants and vehicle classes | Value, unit and source, with a version; vehicle classes with a German and an English name | File in the repository (NZR-17) |

## Rules

- The grid connection limit is 44 kW. Total power must stay below it, so exactly 44 kW is NO-GO.
- The building's base load is 4 kW.
- Each vehicle charges with at most 11 kW.
- Charging efficiency is 90 %. Nothing else is added to the consumption.
- The calculation uses the value in the consumption field, which starts at the value of the vehicle class.
- The number of weekdays affects only the weekly energy.
- The result updates live. There is no Calculate button.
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

Details come from the prototype repository `nezra-proto`, which is private. This scope takes precedence, then the files in this order:

1. [Business logic spec](https://github.com/leutloff/nezra-proto/blob/main/docs/business-logic-spec.md)
2. [UI spec](https://github.com/leutloff/nezra-proto/blob/main/docs/ui-spec.md)
3. [Prototype screen](https://github.com/leutloff/nezra-proto/blob/main/prototypes/proto-quick-check/screen1.html)
