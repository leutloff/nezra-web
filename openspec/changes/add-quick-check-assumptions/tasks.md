# Tasks

Begin only after review and approval of the [proposal](proposal.md). Task 2.1
needs access to `ui.shadcn.com`, task 4.1 a running local Supabase.

## 1. Prerequisites and sources

- [x] 1.1 Confirm on an up-to-date main that `use-weekly-charging-window`,
  `add-quick-check-form` and `add-quick-check-result` are archived, and stop if
  one is not. If names or
  behavior differ from the [design](design.md), update the artifacts before
  writing code. Verify with
  `pnpm exec openspec validate add-quick-check-assumptions --strict`.
- [x] 1.2 Give the sources in `lib/quick-check/constants.ts` a German and an
  English text and separate references (decision 3 and "Sources"). Extend
  `constants.test.ts`: no text is empty in either language, vehicle classes
  start with "Annahme: " and "Assumption: ", no source contains "Product
  requirement", every reference has a name and an
  `https` address, and no text contains one. Verify that `pnpm test` passes with
  the version and the values unchanged, and that every address opens.

## 2. Values and texts

- [x] 2.1 Add the shadcn component `dialog`. Verify that `git diff` shows no
  other changed file and that `pnpm lint` and `pnpm typecheck` pass.
- [x] 2.2 Let the power rounding of `lib/quick-check/result-view.ts` accept a
  limit and remove floating-point noise (decision 5). Add a test over a grid of
  inputs that includes totals next to 44 kW: shown base load plus shown fleet
  power equals the shown total power. Verify that it fails without the change
  and that the unchanged tests of the result still pass.
- [x] 2.3 Add `lib/quick-check/assumptions-view.ts` (decisions 4, 6 and 7) and
  the texts to both translation files. Test in both languages the scenarios of
  "Origin of the consumption", "Show the calculation steps", "Show which rules
  decide" and "Values agree with the result", a base load of 10 kW, and one of
  44 kW, which fails two rules. Test that an invalid input gives the constants
  and no other value. Verify that `pnpm test` passes and that
  `pnpm typecheck` fails after removing the text of one constant; put it back.

## 3. Explanation

- [x] 3.1 Add the dialog in `app/` and open it from the result card (decisions
  1, 2, 8 and 9). Test through the form that it lists all five assumptions with
  their sources and follows a changed input. Test for 51 vehicles that the
  constants with their sources and the four statements of "Explain the rules of
  the calculation" stay, that consumption, all nine steps and all three rules
  for GO show a dash, and that the decision is "Kein Ergebnis" with its
  sentence. Test opening, closing with the button and with Escape, the returned
  focus, the links, and English. Verify that `pnpm test` passes, including the
  unchanged tests of form and result.
- [x] 3.2 Frame the weekdays in red while their error is shown (decision 10).
  Test all scenarios of the
  [form delta](specs/quick-check-form/spec.md), with fields and tours, and that
  no dialog is open after an invalid input. Verify that `pnpm test` passes.
- [x] 3.3 Update `docs/mvp-scope.md`: the explanation opens from the result,
  names an adjusted consumption as the visitor's own value, and shows dashes
  while an input is invalid; fields with an error are framed in red. Verify
  that `pnpm lint:md` passes.

## 4. Completion gate

- [x] 4.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and
  `pnpm exec next build`, and verify that all exit with status zero. In a
  browser with the local Supabase, open the explanation for each industry in
  both languages and compare it with the result card. Operate it with the
  keyboard only. Check that form and result with the new link still fit into
  1366 × 650 pixels without scrolling, that the dialog scrolls while title and
  close button stay visible, that nothing is cut off at a width of 375 pixels
  with two tours, 50 vehicles and 1000 km, and that all texts have a contrast of
  at least 4.5:1.

## Workflow follow-up

- Archive the change in the last commit of the implementation pull request.
- Set NZR-23 to Done only after that pull request is merged.
