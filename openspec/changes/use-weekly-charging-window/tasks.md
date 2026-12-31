# Tasks

Begin only after review and approval of the [proposal](proposal.md). Task 1.2
needs a running local Supabase.

## 1. Calculation

- [ ] 1.1 Calculate `weeklyChargingWindowHours` and take the power of the fleet
  from the week (decisions 1 to 3), and raise the version (decision 4). Test all
  scenarios of the
  [calculation delta](specs/quick-check-calculation/spec.md), including the
  tour across midnight. Verify that `pnpm test` passes and that the tests with 7
  work days have the same values as before.
- [ ] 1.2 Update the total power in `app/quick-check-actions.db.test.ts` to the
  [storage delta](specs/quick-check-storage/spec.md). Verify that `pnpm test:db`
  passes.
- [ ] 1.3 Update the rules in `docs/mvp-scope.md`: GO depends on the energy of a
  whole week, days without tours count as charging time, and the weekdays affect
  the total power. Verify that `pnpm lint:md` passes and that no other page
  states the old rule.

## 2. Completion gate

- [ ] 2.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:db` and
  `pnpm exec next build`, and verify that all exit with status zero.

## Workflow follow-up

- Archive the change in the last commit of the implementation pull request.
