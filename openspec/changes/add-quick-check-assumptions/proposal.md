# Proposal

## Why

With `add-quick-check-result` a visitor sees GO or NO-GO and four values, but
not where they come from.
[NZR-23](https://linear.app/christian-brandt/issue/NZR-23) lets owners check the
answer: which values are assumed, who says so, and how the numbers follow from
their own inputs.

## Prerequisites

Implementation starts only when `add-quick-check-form` and
`add-quick-check-result` are implemented and archived. Both are only planned so
far. This change uses their form state, result card and rounding.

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
  charging time, load management is always used, and battery capacity is not
  checked.
- Give every source a German text. Sources are in English only today.

### Assumptions to confirm in the review

The issue leaves these points open. The plan assumes:

- The source "Product requirement" of three constants says nothing to an owner.
  It becomes "Vorgabe des Quick Checks, kein Wert Ihres Standorts" / "Set by the
  Quick Check, not a value of your site". The prototype calls 44 kW a "typischer
  Gewerbeanschluss ohne Wandlermessung". The plan leaves that out, because no
  reference supports it.
- While an input is invalid, the dialog still opens. It shows the four constants
  and the rules, but neither consumption nor steps.
- The note that battery capacity is not checked goes beyond the issue. An owner
  could otherwise read GO as "the range is sufficient".

Out of scope: changing constants or their values, a page or export to print,
the yearly energy, and the privacy notice (NZR-24).

## Capabilities

### New Capabilities

- `quick-check-assumptions`: how the Quick Check explains its result with
  assumptions, sources, calculation steps and rules

### Modified Capabilities

- `quick-check-calculation`: every source of a constant or vehicle class exists
  in German and English, with its references as separate links

## Impact

- `lib/quick-check/constants.ts` changes the shape of its sources. No value
  changes, so the version of the constants stays.
- New files: a module in `lib/quick-check/` that prepares the explanation, the
  dialog in `app/`, both with tests, and the shadcn component `dialog`.
- The result card, its rounding of power, both translation files and
  `docs/mvp-scope.md` change.
- No new dependency, no migration, and no change to the decision or the Server
  Actions.
