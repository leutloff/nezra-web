# Tasks

Begin only after review and approval of the [proposal](proposal.md). All tasks
form one slice with one completion gate. No task needs a database.

## 1. Constants and vehicle classes

- [ ] 1.1 Open every page linked in design decision 11 and compare it with the
  figure given there. Correct the design where a figure differs, and remove a
  reference that cannot be confirmed. Stop and ask the product owner if a value
  lies outside the confirmed range. Verify that each remaining reference has the
  confirmed figure, and list the pages with their figures in the pull request.
- [ ] 1.2 Add `lib/quick-check/constants.ts` with types, version `1.0.0`, the
  four constants and the four vehicle classes (decisions 9 to 11). Verify in
  `constants.test.ts` that:
  - both scenarios that read constants and vehicle classes pass, with every
    source filled and free of "PLACEHOLDER"
  - version and all values equal a fixed copy (decision 10)
  - a class without a consumption and one with an unknown ID are type errors,
    marked with `@ts-expect-error`, so `pnpm typecheck` checks them (TC8)

## 2. Input validation

- [ ] 2.1 Add `lib/quick-check/validate-input.ts` with the codes and fields from
  decision 7 and the break rule from decision 8. Verify in
  `validate-input.test.ts` that every scenario of "Reject invalid input",
  "Reject invalid tours" and "Errors for every field" passes with field and
  code. This includes TC7 without its industry case and the rejected window of
  TC6. Also verify that `null`, a text and an empty object give errors instead
  of an exception.

## 3. Calculation and decision

- [ ] 3.1 Add `lib/quick-check/run-quick-check.ts` with `runQuickCheck`
  (decisions 2 to 4) and the tolerance from decision 5. Verify in
  `run-quick-check.test.ts`, with decimals compared by `toBeCloseTo(value, 2)`:
  - TC1 to TC5, each with every value that the business logic spec lists,
    including the two load management values, and the valid windows of TC6
  - all other scenarios of the spec that calculate, among them two tours, an
    edited consumption, several failed rules and the version in the result
  - invalid input returns only errors, without a result
- [ ] 3.2 Prove that the boundary tests can fail: set the tolerance to 0 and
  confirm that "Grid limit reached with a rounding error" and "Charging time
  equals the window" fail, then restore it. Verify that `pnpm test` passes and
  that `git diff` shows no leftover change.

## 4. Documentation

- [ ] 4.1 Add these rules to `docs/mvp-scope.md`: the charging window is all
  time outside the tours, and with two tours both breaks count; the peak power
  without load management is the base load plus 11 kW per vehicle, and load
  management is required when this is not below 44 kW. Verify that nothing else
  in the scope changes and that `pnpm lint:md` passes.

## 5. Completion gate

- [ ] 5.1 In a fresh checkout, run `pnpm install --frozen-lockfile`,
  `pnpm lint`, `pnpm typecheck` and `pnpm test`; each must exit zero. Match
  every scenario in the [spec](specs/quick-check-calculation/spec.md) and TC1 to
  TC8 to a test, and list the pairs in the pull request. Confirm that the
  modules without their tests import only from `lib/quick-check/`, that
  `package.json` is unchanged and that
  `openspec validate add-quick-check-calculation --strict` passes.

## Workflow follow-up

- Before NZR-19 is applied, update `add-quick-check-storage`: a second tour in
  the table and the spec, and the names and codes from this change.
- Archive the change only after the implementation pull request is reviewed and
  merged. NZR-17 is done only then.
