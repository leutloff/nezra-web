# Design

## Context

See the [proposal](proposal.md) for the motivation. Three constraints shape the document:

- The prototype documents live in `nezra-proto`, a private repository, while `nezra-web` is public. Many readers of the scope cannot open them.
- `AGENTS.md` is a map: it points at decisions and does not contain them.
- The app today stores industries in SQLite, and any visitor can add one. The MVP replaces both, in later issues.

## Goals / Non-Goals

**Goals:** Someone planning a Quick Check slice can tell from one page what belongs to the MVP and which value applies, without opening the prototype documents.

**Non-Goals:** Formulas, test cases, wording and layout. The OpenSpec change of each slice specifies those.

## Decisions

1. **One file, `docs/mvp-scope.md`.** The scope spans all Quick Check capabilities and describes intent, while `openspec/specs/` describes behavior that exists. A spec would claim behavior that is not built, and a section in `AGENTS.md` would break its role as a map.
2. **The scope is readable without access to `nezra-proto`.** It states every decided value itself. It links the business logic spec once, pinned to commit `51d9ac59c918324b560f7a885126f47a98066811`, and says that the link needs access. A link to `main` could change its meaning without a review here. Copying the prototype documents would publish private content and create a second version to maintain.
3. **A fixed order decides conflicts.** When planning a slice: MVP scope, then business logic spec, then UI spec, then prototype screen. For what the app does today, `openspec/specs/` applies.
4. **Each scope item names its Linear issue.** The issue holds progress, so the scope has no status column that would go stale.
5. **OpenSpec hands out the pointer.** OpenSpec does not know files in `docs/`, but it returns `context` from `openspec/config.yaml` whenever a change is created or worked on. One line there names the scope, so planning does not depend on someone following the link in `AGENTS.md`. Moving the file into `openspec/` would put it next to the specs, but OpenSpec would not hand it out there either.

### Content of the scope document

**Goal:** A fleet owner picks an industry, adjusts tour and vehicles, and sees whether a 44 kW grid connection is enough to charge the fleet at the depot. The flow runs from the screen through the server to stored data. One screen, in German.

**Essential frontend elements:**

| Element | Content | Issue |
| --- | --- | --- |
| Industry | Choice of the stored industries. Choosing one fills all inputs. A warning appears before edited values are overwritten. | NZR-20 |
| Tour | Start, end, kilometers per day, weekdays | NZR-20 |
| Vehicles | Number, vehicle class, consumption with a reset to the class value | NZR-20 |
| Result | GO or NO-GO with every reason, power against the 44 kW limit, total power, charging window, charging time per vehicle, energy per week | NZR-22 |
| Assumptions | Every constant with unit and source, and the calculation steps with the current values | NZR-23 |
| Saved check | Loading, saving and error states, delete and start again, short privacy notice | NZR-24 |

**Input limits:**

| Input | Allowed |
| --- | --- |
| Tour start and end | Times in 5-minute steps, start and end differ |
| Kilometers per day and vehicle | 1 to 1000 |
| Weekdays | At least one |
| Vehicles | 1 to 50, whole numbers |
| Consumption | 1 to 200 kWh/100 km |

**Required backend logic:**

- Calculate and decide in pure functions, separate from screen and storage (NZR-17)
- Validate all inputs; invalid input gives an error, never a result (NZR-17)
- Calculate again on the server before saving, so a stored decision matches its inputs (NZR-19)
- Create, read, update and delete a visitor's own checks, and no one else's (NZR-19)
- Let everyone read industries and only an admin change them (NZR-18)
- Run on Supabase, which replaces SQLite (NZR-16, NZR-15)

**Minimal data model:**

| Data | Holds | Kept in |
| --- | --- | --- |
| `industries` | Unique name, typical tour, kilometers per day, work days, number of vehicles, vehicle class, source | Database (NZR-18) |
| `quick_checks` | Owner, industry, all inputs, decision, reasons, total power, version of the constants, timestamps | Database (NZR-19) |
| Constants and vehicle classes | Value, unit and source, with a version | File in the repository (NZR-17) |

**Postponed:** English, NPS feedback, interaction tracking with its consent banner, user-specific industries (NZR-21), an admin page in the app, ROI and payback, yearly energy, and pixel-perfect or fully responsive design.

**Scope decisions:** the four from the proposal, plus these consequences:

| Topic | Applies | Why |
| --- | --- | --- |
| Consumption | The value in the consumption field, which starts at the vehicle class value | The business logic spec knows only the class, but the MVP lets visitors edit the value |
| Real-world surcharge on consumption | None; only the 90 % charging efficiency applies | Only the prototype's UI spec and screen add a surcharge, the business logic spec does not |
| Weekdays | Only their number counts, and only for the weekly energy | The business logic spec does not credit days without a tour as extra charging time |
| Charging power per vehicle | 11 kW | Product requirement in the preset file; the spec text also mentions 22 kW |
| Saving | Shortly after the inputs stop changing | The prototype documents save on Calculate, which no longer exists |
| Privacy notice | Part of the MVP, although the consent banner is postponed | Checks are stored; NZR-24 clarifies whether the visitor ID needs consent |

## Risks / Trade-offs

- [Without a surcharge, a visitor who enters a data sheet (WLTP) value gets a result that is too optimistic] → The assumptions view shows the consumption used and its source. NZR-17 verifies the class values, which are placeholders today, and has to choose values that reflect real driving.
- [The scope and later specs drift apart] → A change that departs from the scope updates `docs/mvp-scope.md` in the same slice. The document says so.
- [The scope names Supabase while `AGENTS.md` still requires SQLite] → The scope states that SQLite stays until NZR-16 and NZR-15 are done. NZR-16 changes the rule.
