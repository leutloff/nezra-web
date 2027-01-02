# Proposal

## Why

Nothing checks a pull request automatically. Whether lint, typecheck, build and
tests pass depends on someone running them locally, and `main` accepts a merge
even when they fail. The only automatic check is the preview build on Vercel,
which runs no tests.

## What Changes

- Add the GitHub Actions workflow `.github/workflows/ci.yml`. It runs for every
  pull request to `main` and for every push to `main`, with two parallel jobs:
  - **Checks**: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`
  - **Supabase tests**: start the local Supabase, then `pnpm test:db` and the
    end-to-end test `pnpm test:e2e`
- Run the same checks after an automatic rebase, without a manual click:
  `rebase-open-prs.yml` starts them for every branch it has rebased.
- Add the script `pnpm build`, which is missing in `package.json`.
- Add a test that combines frontend and backend without a browser: it opens the
  start page with the industries from the local Supabase, changes a value, and
  finds the check stored and restored. Until now, the page tests use a stand-in
  for the backend, and the database tests do not open the page.
- Describe the checks in `README.md` and `AGENTS.md`.

Out of scope:

- Testing the app on Vercel. The [design](design.md) says why.
- Deployment. Vercel keeps deploying by itself.
- Applying migrations to the hosted Supabase project.

## Capabilities

### New Capabilities

None. This is a tooling change with no product behavior, so `.openspec.yaml`
sets `skip_specs: true`. The new test covers existing scenarios of
`industry-profile`, `quick-check-result` and `quick-check-saving`.

### Modified Capabilities

None.

## Impact

- New files `.github/workflows/ci.yml`, `app/start-page.db.test.tsx` and
  `app/testing/browser-cookies.ts`; changes in `rebase-open-prs.yml`,
  `package.json`, both Vitest configurations, `quick-check-actions.db.test.ts`,
  `README.md` and `AGENTS.md`. No application code changes and no new dependency.
- The workflow needs no secret. It never contacts the hosted Supabase project or
  Vercel.
- `rebase-open-prs.yml` gets the permission `actions: write` to start the
  checks.
- The checks block a merge only after the repository owner makes them required
  in the ruleset `protect-main`. This is a setting on GitHub, not a file.
