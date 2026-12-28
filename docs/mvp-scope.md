# MVP Scope: Quick Check

This page says what the Quick Check MVP contains, what waits, and which value applies where the prototype documents disagree. It was decided in [NZR-14](https://linear.app/christian-brandt/issue/NZR-14). Other `NZR` numbers name the Linear issue that builds the item.

The scope describes the target. What the app does today is specified in [`openspec/specs/`](../openspec/specs/). Until their issues are done, industries stay in SQLite and any visitor can add one.

A change that departs from this scope updates this page in the same slice.

## Goal

A fleet owner picks an industry, adjusts tour and vehicles, and sees whether a 44 kW grid connection is enough to charge the fleet at the depot. The flow runs from the screen through the server to stored data. It is one screen, in German.

## Frontend

| Element | Content | Issue |
| --- | --- | --- |
| Industry | Choice of the stored industries. Choosing one fills all inputs. A warning appears before edited values are overwritten. | NZR-20 |
| Tour | Start, end, kilometers per day, weekdays | NZR-20 |
| Vehicles | Number, vehicle class, consumption with a reset to the class value | NZR-20 |
| Result | GO or NO-GO with every reason, power against the 44 kW limit, total power, charging window, charging time per vehicle, energy per week | NZR-22 |
| Assumptions | Every constant with unit and source, and the calculation steps with the current values | NZR-23 |
| Saved check | Loading, saving and error states, delete and start again, short privacy notice | NZR-24 |

### Input limits

| Input | Allowed |
| --- | --- |
| Tour start and end | Times in 5-minute steps, start and end differ |
| Kilometers per day and vehicle | 1 to 1000 |
| Weekdays | At least one |
| Vehicles | 1 to 50, whole numbers |
| Consumption | 1 to 200 kWh/100 km |

## Backend logic

- Calculate and decide in pure functions, separate from screen and storage (NZR-17)
- Validate all inputs; invalid input gives an error, never a result (NZR-17)
- Calculate again on the server before saving, so a stored decision matches its inputs (NZR-19)
- Create, read, update and delete a visitor's own checks, and no one else's (NZR-19)
- Let everyone read industries and only an admin change them (NZR-18)
- Run on Supabase (NZR-16), which replaces SQLite (NZR-15)

## Data model

| Data | Holds | Kept in |
| --- | --- | --- |
| `industries` | Unique name, typical tour, kilometers per day, work days, number of vehicles, vehicle class, source | Database (NZR-18) |
| `quick_checks` | Owner, industry, all inputs, decision, reasons, total power, version of the constants, timestamps | Database (NZR-19) |
| Constants and vehicle classes | Value, unit and source, with a version | File in the repository (NZR-17) |

## Postponed

- English
- NPS feedback
- Interaction tracking with its consent banner
- User-specific industries (NZR-21)
- An admin page in the app; the admin uses the Supabase dashboard
- ROI and payback
- Yearly energy
- Pixel-perfect or fully responsive design

## Decisions

### Which source applies

When planning a slice, the first source that answers the question applies:

1. This scope
2. The [business logic spec](https://github.com/leutloff/nezra-proto/blob/51d9ac59c918324b560f7a885126f47a98066811/docs/business-logic-spec.md)
3. The prototype's UI spec
4. The prototype screen

Sources 2 to 4 are in the private repository `nezra-proto`, so the link needs access. It points to a fixed version on purpose: later edits there do not change this scope.

### What applies

| Topic | Applies | Why |
| --- | --- | --- |
| Calculation | The business logic spec: 4 kW base load, 90 % charging efficiency, and exactly 44 kW total power is NO-GO | The prototype screen calculates differently |
| Kilometers per day | 1 to 1000 | The business logic spec names 200 as the limit, but its own test cases exceed it |
| Result | Updates live, there is no Calculate button | Avoids an unnecessary step |
| Access | Visitors do not register. Only an admin adds or changes industries. | The check needs no personal data, and all visitors share the same industries |
| Consumption | The value in the consumption field, which starts at the vehicle class value | The business logic spec knows only the class, but the MVP lets visitors edit the value |
| Real-world surcharge on consumption | None; only the 90 % charging efficiency applies | Only the prototype's UI spec and screen add a surcharge, the business logic spec does not |
| Weekdays | Only their number counts, and only for the weekly energy | The business logic spec does not credit days without a tour as extra charging time |
| Charging power per vehicle | 11 kW | Product requirement; the business logic spec also mentions 22 kW |
| Saving | Shortly after the inputs stop changing | The prototype documents save on Calculate, which no longer exists |
| Privacy notice | Part of the MVP, although the consent banner is postponed | Checks are stored. NZR-24 clarifies whether the visitor ID needs consent. |

Without a surcharge, a data sheet (WLTP) value makes the result too optimistic. The consumption values of the vehicle classes therefore have to reflect real driving (NZR-17).
