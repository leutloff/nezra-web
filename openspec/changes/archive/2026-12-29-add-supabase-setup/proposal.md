# Proposal

## Why

The Quick Check needs shared industries and per-visitor checks with access
rules, as the [MVP scope](../../../../docs/mvp-scope.md) states. A local SQLite
file cannot provide them.
[NZR-16](https://linear.app/christian-brandt/issue/NZR-16) adds Supabase next to
SQLite as the managed backend, so that the following issues (NZR-18, NZR-19,
NZR-26) only add tables and rules, not infrastructure.

## What Changes

- Connect the app to Supabase from the server and from the browser, configured
  through environment variables. A committed `.env.example` holds values that
  work with a local Supabase.
- Reject a missing or unsuitable configuration with a clear error. Only the
  publishable key is accepted; this change needs no secret key.
- Add a health endpoint, `/api/health`, that reports whether the app reaches its
  backend. It proves the connection for a fresh clone, locally and against the
  hosted project.
- Keep the database schema as versioned migrations in `supabase/migrations/`.
  The first migration adds only the function the health endpoint calls.
- Add `pnpm test:db`, which tests against a local Supabase in Docker and refuses
  any other target. `pnpm test` still needs neither Docker nor a network.
- Keep all Supabase access in one folder, enforced by lint.
- Replace the SQLite rule in `AGENTS.md` with Supabase, keeping the goal that a
  refresh keeps the data, and add the Supabase setup to the README.
- Create the hosted Supabase project in an EU region. This is a manual step for
  the project owner.

Out of scope: moving the industries (NZR-18), removing SQLite (NZR-15), sign-in
and session refresh (NZR-19), application tables and row level security
policies, CI and deployment.

## Capabilities

### New Capabilities

- `managed-backend`: configuring, reaching, evolving and testing the managed
  backend that stores Nezra's shared data.

### Modified Capabilities

None. [local-storage](../../../specs/local-storage/spec.md) and
[industry-profile](../../../specs/industry-profile/spec.md) keep using SQLite, and
[local-web-app](../../../specs/local-web-app/spec.md) keeps its start page without
database setup and its three quality checks without a server.

## Impact

- New runtime dependencies `@supabase/supabase-js` and `@supabase/ssr`; new dev
  dependency `supabase` (the CLI).
- New folders `lib/backend/` and `supabase/`, new route
  `app/api/health/route.ts`, new `.env.example` and `vitest.db.config.mts`.
- Changes to `package.json`, the lockfile, `.gitignore`, `eslint.config.mjs`,
  `vitest.config.mts`, `AGENTS.md` and `README.md`.
- Developers who work on the backend need a Docker-compatible container runtime.
  Everyone else does not.
- [remove-sqlite-storage](https://github.com/leutloff/nezra-web/pull/19)
  (NZR-15), still in review, builds on this change and later removes SQLite.
