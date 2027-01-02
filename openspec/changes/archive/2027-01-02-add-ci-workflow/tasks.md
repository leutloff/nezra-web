# Tasks

Begin only after review and approval of the [proposal](proposal.md).

## 1. Test of frontend and backend together

- [x] 1.1 Include `*.db.test.tsx` in `vitest.db.config.mts` and exclude it in
  `vitest.config.mts`. Add `app/start-page.db.test.tsx` (decision 6 of the
  [design](design.md)): the page offers the stored industries in order; choosing
  "Bäckerei" fills in 120 km and 3 vehicles and shows GO; 50 vehicles show NO-GO,
  are stored with the same decision, and are there again when the page is opened
  again. Verify that `pnpm test:db` passes, that the test fails when
  `listIndustries()` returns an empty list and when restoring is disabled (put
  both back), and that `pnpm test` does not run the file.

## 2. Workflow

- [x] 2.1 Add the script `build` (`next build`) to `package.json`. Verify that
  `pnpm build` exits with status zero without Supabase settings.
- [x] 2.2 Add `.github/workflows/ci.yml` with the jobs "Checks" and "Supabase
  tests" (decisions 1 to 5 and 8). Verify with actionlint, and that every command
  of the workflow passes locally on a fresh clone.
- [x] 2.3 Add the job "Report" and let `rebase-open-prs.yml` start the checks
  (decision 7). Verify with actionlint, and by running both scripts with a stub
  for `gh`: a rebased branch starts the checks only after its commit has changed;
  a conflict, an up-to-date branch with checks and a failed rebase start none; a
  start that fails does not stop the remaining pull requests but fails the run,
  and running the workflow again starts the missing checks; and a failed job is
  reported as a failure.
- [x] 2.4 Describe in `README.md` what runs for a pull request, and name the
  workflow in `AGENTS.md`. Verify that `pnpm lint:md` passes.

## 3. Completion gate

- [x] 3.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:db`,
  `pnpm test:e2e`, `pnpm build` and
  `pnpm exec openspec validate --all --strict`. Verify that each exits with
  status zero.
- [x] 3.2 Open the pull request. Verify that "Checks" and "Supabase tests" run
  and pass there, that "Report" is skipped, and that the log shows the new test
  and the end-to-end test.

## Workflow follow-up

- Archive the change in the last commit of the implementation pull request.
- After the merge, the repository owner adds "Checks" and "Supabase tests" as
  required status checks to the ruleset `protect-main`, with any source. Not
  before: a pull request without `ci.yml` could then no longer be merged.
- After the next automatic rebase of an open pull request, check that the checks
  start without a click and that both statuses appear in the pull request.
