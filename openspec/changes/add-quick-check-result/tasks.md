# Tasks

Begin only after review and approval of the [proposal](proposal.md). Task 4.2
needs a running local Supabase.

## 1. Prerequisites

- [x] 1.1 Confirm on an up-to-date main that `add-ui-foundation`,
  `add-quick-check-form` and `use-weekly-charging-window` are archived, and stop
  if one is not. If names or behavior differ from the [design](design.md),
  update the artifacts before writing code. Verify with
  `pnpm exec openspec validate add-quick-check-result --strict`.

## 2. Values and texts

- [x] 2.1 Export `TOLERANCE` and add `lib/quick-check/result-view.ts` (decisions
  2 to 6). Test in both languages the values of the scenarios for "Power against
  the grid limit", "Four values" and "Rounding never contradicts the decision".
  Add a test over a grid of inputs, including windows from 5 minutes to 23 hours
  55 minutes: the shown power is below the limit exactly when
  `GRID_LIMIT_EXCEEDED` is missing, and the shown charging time is longer than
  the shown window exactly when `VEHICLE_WINDOW_TOO_SHORT` is present. Verify
  that `pnpm test` passes and that the scenarios near the limits fail with
  conventional rounding; put it back.
- [x] 2.2 Add the texts of the design to both translation files (decision 10).
  Verify that `pnpm typecheck` fails after removing one reason text and passes
  after putting it back.

## 3. Result card

- [x] 3.1 Add the result card in `app/` (decisions 6 to 9 and 11). Test GO,
  NO-GO for each of the three reasons, two reasons, no result, and the color and
  width of the bar. Verify that `pnpm test` passes.
- [x] 3.2 Show the card beside the form in `QuickCheck`, with result and errors
  from one call of `runQuickCheck` (decision 1). Test through the form the
  scenarios of "Live update", "No result for incomplete or invalid input" and
  "Result in both languages", and the result when the page opens. Verify that
  `pnpm test` passes, including the tests of the form. They stay unchanged except
  for the helper that finds the notice: the badge is a second live region.

## 4. Documentation and completion gate

- [x] 4.1 Update `docs/mvp-scope.md`: no result while an input is invalid, times
  in hours and minutes, and rounding that never contradicts the decision. Update
  `README.md` where it describes the start page. Verify that `pnpm lint:md`
  passes.
- [x] 4.2 Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and
  `pnpm exec next build`, and verify that all exit with status zero. In a
  browser with the local Supabase, compare the result of each industry with the
  calculation in both languages, trigger both reasons, and clear a field. Check
  a contrast of at least 4.5:1 for the texts on all three badges, that form and
  result fit into 1366 × 650 pixels without scrolling, and that nothing is cut
  off at a width of 375 pixels with 50 vehicles, 1000 km and 200 kWh/100 km.

## Workflow follow-up

- Archive the change in the last commit of the implementation pull request.
- Set NZR-22 to Done only after that pull request is merged. NZR-23 and NZR-24
  can then start.
