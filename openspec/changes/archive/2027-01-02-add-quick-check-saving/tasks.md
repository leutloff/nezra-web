# Tasks

Begin only after review and approval of the [proposal](proposal.md). Tasks 1.2,
2.1, 2.2, 5.1 and 5.2 need a running local Supabase.

## 1. Prerequisites

- [x] 1.1 Confirm on an up-to-date main that `use-weekly-charging-window`,
  `add-quick-check-result` and `add-quick-check-assumptions` are archived, and
  stop if one is not. If names or behavior differ from the [design](design.md),
  update the artifacts before writing code. Verify with
  `pnpm exec openspec validate add-quick-check-saving --strict`.
- [x] 1.2 Check in the local database which data Supabase Auth stores for an
  anonymous session, such as `ip` and `user_agent` in `auth.sessions`. Verify
  that "Questions for the legal confirmation" in the design states the result as
  a fact. If the notice becomes wrong or incomplete by it, ask the product owner
  before continuing.

## 2. Storage

- [x] 2.1 Add the migration for the four columns with checks, privileges and
  trigger (decisions 6 and 7), and update the types with `pnpm db:types`. Add
  `withSavedValues()` (decision 8) and store the values in the Server Actions.
  Test the scenarios of "Create a quick check" and "Result calculated on the
  server" from the [storage delta](specs/quick-check-storage/spec.md); that the
  database rejects 0, a negative number, `NaN` and `Infinity` where the design
  forbids them; and the sources of `withSavedValues()` for equal and for
  different values. For "Check from before this change", rebuild the local
  database up to the previous migration, insert a check, and apply the new one.
  Verify that `pnpm test` and `pnpm test:db` pass.
- [x] 2.2 Accept `null` as industry (decision 11), and add the Server Action that
  deletes all checks and `forgetVisitor()` (decision 12). Let `ensureVisitor()`
  report switched-off sign-ins as an outcome of its own. Test the scenarios of
  "Reject invalid input", "Check without an industry", "Delete all data of a
  visitor" and "Save after deleting everything", and the new outcome with an
  answer that has the code `anonymous_provider_disabled`. Verify that `pnpm test`
  and `pnpm test:db` pass.
- [x] 2.3 Update `docs/mvp-scope.md`: a check can have no industry and holds the
  values of the constants. Verify that `pnpm lint:md` passes.

## 3. Restore

- [x] 3.1 Create the form state from a stored check: values with the decimal sign
  of the language, industry ID and saved constants (decisions 9, 10 and 15). Test
  one and two tours, "22,5" and "22.5", an unknown industry, industries that
  arrive later with and without this ID, and that every action that changes a
  value clears the saved constants while leaving a field does not. Verify that
  `pnpm test` passes.
- [x] 3.2 Add `SavedQuickCheck` and the test for a session cookie (decisions 1
  to 3), with the texts for loading. Test the scenarios of "Restore the last
  check", "Show that a check is loading", "Failed loading" and "Restored result
  stays valid" from the [saving spec](specs/quick-check-saving/spec.md), both
  scenarios of the [form delta](specs/quick-check-form/spec.md), and that a new
  rendering of the page keeps the inputs. Verify that `pnpm test` passes.

## 4. Save and delete

- [x] 4.1 Add `useSaving` and the status line (decisions 4, 5 and 14). Test with
  fake timers and fake Server Actions the scenarios of "Save automatically",
  "Save only valid inputs", "Show whether the check is saved", "Failed save" and
  "Saving not available", a change that is undone within a second, and a rejected
  promise. Verify that `pnpm test` passes.
- [x] 4.2 Add the button to delete with its confirmation (decisions 12 and 13).
  Test all scenarios of "Delete and start again" and the focus afterwards. Verify
  that `pnpm test` passes.
- [x] 4.3 Add the privacy notice (decision 14). Test its statements in both
  languages, that it is there before the first save, and the scenario of "Saving
  in both languages". Verify that `pnpm test` passes, and that the periods in the
  text match the migration that deletes expired checks and the cookie of
  `@supabase/ssr`.
- [x] 4.4 Update "Saved check" in `docs/mvp-scope.md`: automatic saving after one
  second, the states, restoring with the saved constants, deleting with the ID,
  and the open legal confirmation. Verify that `pnpm lint:md` passes.

## 5. End-to-end test and completion gate

- [x] 5.1 Add `@playwright/test`, its configuration, the script `test:e2e` and
  the test of the whole flow (decision 17). Ignore the reports in git. Describe
  the command and the one-time installation of Chromium in `README.md`, state in
  its section "Hosted project" that anonymous sign-ins stay off until the legal
  confirmation, and name the command in `AGENTS.md` for changes that touch saving
  or restoring. Test both scenarios of the
  [backend delta](specs/managed-backend/spec.md). Verify that `pnpm test:e2e`
  passes, that it fails when restoring is disabled in the code (put it back), and
  that `pnpm test` does not run it.
- [x] 5.2 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:db`,
  `pnpm test:e2e` and `pnpm exec next build`, and verify that all exit with
  status zero. In a browser with the local Supabase, in both languages: change,
  reload and delete with the keyboard only; stop Supabase, change an input, start
  it again and try again; switch off anonymous sign-ins and change an input as a
  new visitor; expire the session, reload twice and find the check. Check that
  form and result still fit into 1366 × 650 pixels without scrolling, that
  nothing is cut off at a width of 375 pixels, and that all new texts have a
  contrast of at least 4.5:1.

## 6. Review findings

- [x] 6.1 Store one check although an answer was lost (decision 18), and reject
  more than two decimals (decision 20), with a migration. Test the new scenarios
  of the [storage delta](specs/quick-check-storage/spec.md), two requests at the
  same time, and the database constraints. Verify that `pnpm test` and
  `pnpm test:db` pass.
- [x] 6.2 Cancel requests of the browser client (decision 19), and try again when
  the visitor returns to inputs that could not be saved. Test the new scenarios
  of "Failed save" in the [saving spec](specs/quick-check-saving/spec.md). Verify
  that `pnpm test` and `pnpm test:e2e` pass.

- [x] 6.3 Offer to delete a check that may be stored although its answer was lost
  (decision 21). Test the scenario "Delete after a lost answer", and that the
  button stays hidden when saving failed before there was an identity. Verify that
  `pnpm test` and `pnpm test:e2e` pass.

- [x] 6.4 Store nothing that changed during a deletion that failed halfway. Test
  the scenario "Change during a deletion that fails halfway". Verify that
  `pnpm test` and `pnpm test:e2e` pass.

## Workflow follow-up

- Archive the change in the last commit of the implementation pull request.
- Before the merge, the product owner makes sure that anonymous sign-ins are off
  in the hosted project and applies the migration there.
- Track the legal confirmation in its own Linear issue. After it, the product
  owner switches on anonymous sign-ins and saves, reloads and deletes one check
  in the hosted app.
- Set NZR-24 to Done only after the pull request is merged. NZR-27 can then
  start.
