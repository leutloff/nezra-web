# Tasks

Begin only after review and approval of the [proposal](proposal.md). Task 3.1
needs a running local Supabase.

## 1. Reproduce the problem

- [ ] 1.1 Add tests for an expired session to `lib/backend/industries.test.ts`
  and `app/api/health/route.test.ts`, each with a backend that never answers and
  with one that answers the renewal with HTTP 503 (decision 6). They cover the
  scenario "Expired session cannot be renewed" of the
  [industry delta](specs/industry-profile/spec.md) and the
  [backend delta](specs/managed-backend/spec.md): the failure is returned within
  10 seconds, and the log states a timeout but neither the key nor a token. Put
  the session that several tests need into `lib/backend/testing/`. Verify that
  all four cases fail because of the time and all earlier tests pass. Keep the
  output for the pull request.

## 2. Extract the time limit

- [ ] 2.1 Add `lib/backend/with-timeout.ts` by moving the time limit out of
  `asVisitor()` (decisions 1 and 2), and use it there. Verify that
  `app/quick-check-actions.test.ts` passes without any change to its
  expectations.
- [ ] 2.2 Use `withTimeout()` in `listIndustries()` and `checkHealth()`, around
  `createClient()` and the query. Keep the log texts, the answers and
  `.retry(false)`. Verify that the four cases of task 1.1 now pass.
- [ ] 2.3 Import `TIMEOUT_MS` in `lib/backend/visitor.ts` and
  `lib/backend/supabase/client.ts` (decision 4). Verify that
  `git grep "TIMEOUT_MS = "` finds one line and that
  `lib/backend/visitor.test.ts` passes unchanged.

## 3. Completion gate

- [ ] 3.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:db`,
  `pnpm test:e2e` and `pnpm exec next build`, and verify that all exit with
  status zero.

## Workflow follow-up

- Describe the situation before and after in the pull request, with the output
  of task 1.1 and of the passing tests.
- Archive the change in the last commit of the implementation pull request.
