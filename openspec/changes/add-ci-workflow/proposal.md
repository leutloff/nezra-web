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
  - **Database tests**: start the local Supabase, then `pnpm test:db`
- Add the script `pnpm build`, which is missing in `package.json`.
- Add a test that combines frontend and backend: it opens the start page with
  the industries from the local Supabase, chooses one and reads the result. Until
  now, the page tests use made-up industries, and the database tests do not open
  the page.
- Describe the checks in `README.md` and `AGENTS.md`.

Out of scope:

- The end-to-end test in a browser. The change `add-quick-check-saving` already
  plans it with Playwright as `pnpm test:e2e`. The [design](design.md) says how
  the workflow picks it up and which app it tests.
- Deployment. Vercel keeps deploying by itself.
- Applying migrations to the hosted Supabase project.

## Capabilities

### New Capabilities

None. This is a tooling change with no product behavior, so `.openspec.yaml`
sets `skip_specs: true`. The new test covers existing scenarios of
`industry-profile`, `quick-check-form` and `quick-check-result`.

### Modified Capabilities

None.

## Impact

- New files `.github/workflows/ci.yml` and `app/start-page.db.test.tsx`; changes
  in `package.json`, both Vitest configurations, `README.md` and `AGENTS.md`. No
  application code changes and no new dependency.
- The workflow needs no secret. It never contacts the hosted Supabase project or
  Vercel.
- After an automatic rebase, the checks wait until someone with write access
  clicks "Approve workflows to run" in the pull request.
- The checks block a merge only after the repository owner makes them required
  in the ruleset `protect-main`. This is a setting on GitHub, not a file.
