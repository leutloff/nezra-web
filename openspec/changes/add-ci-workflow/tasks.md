# Tasks

Begin only after review and approval of the [proposal](proposal.md).

## 1. Test of frontend and backend together

- [ ] 1.1 Include `*.db.test.tsx` in `vitest.db.config.mts` and exclude it in
  `vitest.config.mts`. Add `app/start-page.db.test.tsx` (decision 6 of the
  [design](design.md)): the page offers the four stored industries in order;
  choosing "Bäckerei" fills in 120 km and 3 vehicles and shows GO; 50 vehicles
  show NO-GO with the reason. Verify that `pnpm test:db` passes, that the test
  fails when `listIndustries()` returns an empty list (put it back), and that
  `pnpm test` passes without Supabase and does not run the file.

## 2. Workflow

- [ ] 2.1 Add the script `build` (`next build`) to `package.json`. Verify that
  `pnpm build` exits with status zero without Supabase settings.
- [ ] 2.2 Add `.github/workflows/ci.yml` with the jobs "Checks" and "Database
  tests" (decisions 1 to 5). Verify with actionlint, and that every command of
  the workflow passes locally on a fresh clone.
- [ ] 2.3 Describe in `README.md` what runs for a pull request and how to run the
  same commands locally, including `pnpm build`. Add to `AGENTS.md` that a new
  check command also belongs into `ci.yml`, and that the checks need an approval
  after an automatic rebase. Verify that `pnpm lint:md` passes.

## 3. Completion gate

- [ ] 3.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:db`,
  `pnpm build` and `pnpm exec openspec validate --all --strict`. Verify that each
  exits with status zero.
- [ ] 3.2 Open the pull request. Verify that both jobs run and pass there, and
  that the log of "Database tests" shows the new test.

## Workflow follow-up

- Archive the change in the last commit of the implementation pull request.
- After the merge, the repository owner adds "Checks" and "Database tests" as
  required status checks to the ruleset `protect-main`. Not before: a pull
  request without `ci.yml` could then no longer be merged.
- Afterwards, check with a pull request that has a failing test that GitHub
  blocks the merge, and close it.
- After the next automatic rebase, check that the run waits for the approval and
  that the checks count after it.
- If `add-quick-check-saving` is merged first, add `pnpm test:e2e` to the job
  "Database tests" here. Otherwise, that change adds it.
