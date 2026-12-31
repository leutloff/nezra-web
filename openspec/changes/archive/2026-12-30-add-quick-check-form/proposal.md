# Proposal

## Why

The calculation, the industries with their preset values and the storage exist,
but a visitor cannot enter anything yet.
[NZR-20](https://linear.app/christian-brandt/issue/NZR-20) adds the input form
of the Quick Check: pick an industry, then adjust tour and vehicles.

## Prerequisites

Implementation starts only when `add-ui-foundation` is implemented and archived.
This change uses its components, translation files and language switch, and its
deltas build on the specs it leaves behind.

## What Changes

- Replace the list of industries on the start page with three numbered cards:
  industry, tour and vehicles.
- Choosing an industry fills all inputs with its preset values. The first stored
  industry is chosen when the page opens.
- Tour: start and end in 5-minute steps, kilometers per day, and the weekdays.
  A button adds an optional second tour, and another one removes it.
- Vehicles: number, vehicle class and consumption. A changed consumption shows
  the badge "angepasst" and can be reset to the value of the class.
- When another vehicle class replaces a changed consumption, highlight the field
  and name the previous value. The visitor does not have to confirm anything.
- Show errors next to the field, in both languages, and keep what the visitor
  typed.
- Ask before a change of industry overwrites edited values.
- When no industries are available, say so and let the visitor fill in tour and
  vehicles by hand. After a failure, a button tries again.
- Extend the industries the app reads with all preset values.

### Settled decisions

The product owner decided on 2026-12-29:

- The first stored industry is preselected, not a fixed one, because an admin
  can delete any of them.
- Without industries, the form stays usable but empty.
- The second tour is added and removed with buttons, not with a switch between
  one and two tours.

On 2026-12-30, the product owner added that a visitor is told when a new vehicle
class replaces an adjusted consumption, with a visual hint only.

Out of scope: the result (NZR-22), assumptions (NZR-23), and saving and
restoring a check (NZR-24). Until NZR-24, a refresh resets the form.

## Capabilities

### New Capabilities

- `quick-check-form`: the inputs of the Quick Check, how an industry fills them,
  and how the form handles invalid and edited values

### Modified Capabilities

- `industry-profile`: the start page offers the industries as a choice instead
  of a plain list, and without them it offers an empty form and a way to try
  again

## Impact

- `lib/backend/industries.ts` returns all preset values, with times as `06:00`.
  The conversion of tours moves out of `lib/backend/supabase/quick-checks.ts`,
  so that both use it.
- New files: form logic in `lib/quick-check/`, form components in `app/`, and
  more shadcn components in `components/ui/`.
- `app/start-view.tsx`, both translation files, `docs/mvp-scope.md` and
  `README.md` change.
- No migration, no new dependency, and no change to `validateInput` or the
  Server Actions.
