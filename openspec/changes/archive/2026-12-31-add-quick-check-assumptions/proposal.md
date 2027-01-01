# Proposal

## Why

With `add-quick-check-result` a visitor sees GO or NO-GO and four values, but
not where they come from.
[NZR-23](https://linear.app/christian-brandt/issue/NZR-23) lets owners check the
answer: which values are assumed, who says so, and how the numbers follow from
their own inputs.

## Prerequisites

Implementation starts only when `use-weekly-charging-window`,
`add-quick-check-form` and `add-quick-check-result` are implemented and
archived. This change uses their total power, form state, result card and
rounding.

## What Changes

- Add the link "Annahmen und Rechenweg" to the result card. It opens a dialog
  over the page, as in the prototype.
- List five assumptions, each with value, unit and source: grid connection
  limit, charging power per vehicle, base load, charging efficiency and
  consumption. References are links.
- When the visitor adjusted the consumption, name it as their own value beside
  the value of the vehicle class.
- Show every calculation step with the visitor's current values, and which of
  the three rules for GO are met.
- State the rules behind the numbers: all time outside the tours counts as
  charging time, also on days without tours, load management is always used, and
  battery capacity is not checked.
- Show sources in the chosen language, German or English. They exist in English
  only today.
- While an input is invalid, show a dash instead of every number that depends on
  the inputs. Mark the field with the error in red. No dialog opens because of
  an error.

### Settled decisions

The product owner decided on 2026-12-30:

- Sources are shown in German and in English.
- The source "Product requirement" is replaced without naming a reason or a
  context. The plan uses "Fester Wert" / "Fixed value".
- Invalid input leads to neutral results with a dash instead of a number, and to
  a red mark at the field. It never opens a dialog.
- The rule for GO covers a whole week, including days without tours. A charging
  window that is too short for a vehicle still leads to NO-GO.

### Assumption to confirm in the review

The note that battery capacity is not checked goes beyond the issue. An owner
could otherwise read GO as "the range is sufficient". Counting days without
tours makes it more important, because the batteries then have to store energy
for more than one day.

Out of scope: changing constants or their values, a page or export to print,
the yearly energy, and the privacy notice (NZR-24).

## Capabilities

### New Capabilities

- `quick-check-assumptions`: how the Quick Check explains its result with
  assumptions, sources, calculation steps and rules

### Modified Capabilities

- `quick-check-calculation`: every source of a constant or vehicle class exists
  in German and English, with its references as separate links
- `quick-check-form`: a field with an error is marked in red, and an error never
  opens a dialog

## Impact

- `lib/quick-check/constants.ts` changes the shape of its sources. No value
  changes, so this change keeps the version of the constants.
- New files: a module in `lib/quick-check/` that prepares the explanation, the
  dialog in `app/`, both with tests, and the shadcn component `dialog`.
- The result card, its rounding of power, both translation files and
  `docs/mvp-scope.md` change.
- No new dependency, no migration, and no change to the decision or the Server
  Actions.
