# Tasks

Begin only after review and approval of the [proposal](proposal.md). Tasks 2.1
and 5.2 need a running local Supabase, task 3.1 needs access to
`ui.shadcn.com`.

## 1. Prerequisites

- [x] 1.1 Confirm on an up-to-date main that `add-ui-foundation` is archived,
  and stop if it is not. If names or behavior differ from the
  [design](design.md), update the artifacts before writing code. Verify with
  `pnpm exec openspec validate add-quick-check-form --strict`.

## 2. Data and form logic

- [x] 2.1 Move the tour conversion to `lib/backend/supabase/tours.ts` and extend
  `Industry` and `listIndustries()` with the preset values (decision 11).
  Extend the test in `industries.db.test.ts`: all four industries have the
  values from the `industry-profile` spec, with times such as `06:00`, two tours
  for the care service and one for the others, and `validateInput` accepts each
  with its class consumption. Verify that `pnpm test:db`, `pnpm test` and
  `pnpm typecheck` pass.
- [x] 2.2 Add `lib/quick-check/form-values.ts` (decisions 1, 2, 5 and 6). Test
  `parseNumber` with "22", "22,5", "22.5", " 22 ", "-5", "1.000", "12a" and "";
  `fromIndustry` with one and two tours; `isEdited` for no change, a change, an
  undone change, "120,0", invalid text, and the empty form. Verify that
  `pnpm test` passes.
- [x] 2.3 Add the texts for labels, weekdays, messages, the warning and all
  error codes to both translation files (decision 13), and test the limits in
  the `OUT_OF_RANGE` texts against `validateInput`. Verify that `pnpm test`
  passes and that `pnpm typecheck` fails after removing one error text; put it
  back.

## 3. Form

- [x] 3.1 Add the shadcn components `alert-dialog`, `badge`, `card`, `field`,
  `input`, `label` and `native-select`. Verify that `git diff` shows no change
  to `app/globals.css` and `app/layout.tsx`, and that `pnpm lint` and
  `pnpm typecheck` pass.
- [x] 3.2 Add the `QuickCheck` component with the three cards, and let
  `StartView` show it in place of the list (decisions 3 to 5 and 8 to 10). Test
  the scenarios of the [form spec](specs/quick-check-form/spec.md) for filling,
  preselection, tour, second tour, vehicles, adjusted consumption, number format
  and errors. Verify that `pnpm test` passes.
- [x] 3.3 Add the notice about a replaced consumption (decision 14). Test all
  scenarios of "Notice about a replaced consumption", and that neither an empty
  nor an invalid field leads to a notice, while a number entered without a
  previous class does. Verify that `pnpm test` passes and, in a browser, that
  the text on the highlighted field has a contrast of at least 4.5:1.
- [x] 3.4 Add the warning before a change of industry (decision 7). Test all
  four scenarios of "Confirm before overwriting", with the button and with
  Escape. Verify that `pnpm test` passes.
- [x] 3.5 Test that switching the language keeps the chosen industry and all
  inputs, and translates labels, classes, badge and errors. Verify that
  `pnpm test` passes.

## 4. Without industries

- [x] 4.1 Show the messages, the empty form and the button to try again
  (decision 12). Test the scenarios of
  [industry-profile](specs/industry-profile/spec.md) and "Form without
  industries" in both languages: failure, empty list, trying again with an
  untouched form, with entered values, and without success. Verify that
  `pnpm test` passes.

## 5. Documentation and completion gate

- [x] 5.1 Update `docs/mvp-scope.md`: the first industry is preselected; the
  second tour can be added and removed; a notice names the consumption that a new
  vehicle class replaced; without industries, the form can be filled in by hand.
  Update `README.md`, where it says that the start page lists the industries.
  Verify that `pnpm lint:md` passes.
- [x] 5.2 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:db` and
  `pnpm exec next build`, and verify that all exit with status zero. In a
  browser with the local Supabase, choose each industry in both languages and
  compare the values with the spec; operate the whole form with the keyboard;
  stop Supabase, reload, enter values, start it again and try again. Compare the
  three cards with the prototype screen at 1366 × 650 pixels, where they should
  fit without scrolling.

## Workflow follow-up

- Archive the change in the last commit of the implementation pull request.
- Add to NZR-24 that a check without an industry cannot be saved today.
- Then close NZR-20. NZR-22 can add the result beside the form.
