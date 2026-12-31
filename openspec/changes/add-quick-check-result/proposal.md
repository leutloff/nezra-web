# Proposal

## Why

With `add-quick-check-form` a visitor can describe their fleet, but gets no
answer yet. [NZR-22](https://linear.app/christian-brandt/issue/NZR-22) shows the
answer beside the form: GO or NO-GO, with every reason and the values behind it.

## Prerequisites

Implementation starts only when `add-ui-foundation`, `add-quick-check-form` and
`use-weekly-charging-window` are implemented and archived. This change uses
their components, translation files, form state and total power.

## What Changes

- Add a result card to the right of the three input cards. It follows every
  change of the inputs; there is no Calculate button.
- Show a large badge, GO or NO-GO, with an icon and one sentence that explains
  it. NO-GO lists every reason in plain words.
- Show the total power as a bar with a marker at the limit of 44 kW.
- Show four values: total power, charging window, charging time per vehicle and
  energy per week.
- Show "Kein Ergebnis" and a dash instead of each value while an input is
  missing or invalid, so an old result never looks current.
- Round the shown values so that they never contradict the decision.

### Settled decisions

The product owner decided on 2026-12-30:

- Invalid input leads to a neutral result with a dash instead of each number.
  The field with the error is marked; no dialog opens.
- GO means that the 44 kW connection can deliver the energy of a whole week.

### Assumptions to confirm in the review

The issue leaves these points open. The plan assumes:

- Charging window and charging time are shown in hours and minutes, such as
  "2 h 40 min", not as "2,67 h" as in the UI spec of `nezra-proto`.
- The bar has no amber warning below the limit. The prototype turns amber at
  35 kW, but neither the UI spec nor the MVP scope defines such a level.

Out of scope: the link "Annahmen und Rechenweg" with the explanation of load
management (NZR-23), and saving and restoring a check (NZR-24).

## Capabilities

### New Capabilities

- `quick-check-result`: how the Quick Check shows the decision, its reasons and
  values, when it shows no result, and how it rounds

### Modified Capabilities

None. The calculation keeps returning unrounded values and reason codes.

## Impact

- New files: a module in `lib/quick-check/` that prepares the values for
  display, and the result card in `app/`, each with tests.
- The `QuickCheck` component of `add-quick-check-form` gets a second column and
  takes result and errors from one call of `runQuickCheck`.
- Both translation files, `docs/mvp-scope.md` and `README.md` change.
- No new dependency, no migration, and no change to the decision or the Server
  Actions.
