# Design

## Context

See the [proposal](proposal.md) for the motivation and
[managed-backend](specs/managed-backend/spec.md) for the requirements. The app
is a Next.js 16 App Router project that stores industries through `lib/db/` and
`lib/industry.ts` in SQLite; both stay untouched. `.gitignore` ignores `.env*`,
which would also hide `.env.example`. There is no CI. `pnpm lint` also checks
every Markdown file in the repository against an 80-character limit.

The approach was tried out in a scratch project, not in this repository, with
`supabase` 3.8.0, `@supabase/ssr` 0.12.7 and `@supabase/supabase-js` 2.121.0.
Findings that shape the decisions below:

- `supabase init` creates `config.jsonc` (not `config.toml`) and a
  `supabase/.gitignore` for local CLI state.
- `supabase start` applies the migrations and uses the publishable key
  `sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH`. It was the same after the
  stack had been deleted and recreated.
- The server and browser clients both called a SQL function through the API with
  that key.
- The local API gateway also accepts a wrong publishable key, so local tests
  cannot prove that a key is valid.
- `supabase db push` and `supabase db reset` target the local stack unless
  `--remote` is given.

## Goals / Non-Goals

**Goals:** Later issues add a migration and a module in `lib/backend/`, and
nothing else, to store new data.

**Non-Goals:** A generic repository or adapter interface, an ORM, a secret-key
client, and a proxy (middleware) that refreshes sessions. NZR-19 adds the proxy
together with sign-in, because without sessions there is nothing to refresh.

## Decisions

1. **`lib/backend/` is the one place, `lib/backend/supabase/` its private
   part.** `lib/backend/supabase/` holds `env.ts`, `server.ts`, `client.ts` and
   the generated `database.types.ts`. Modules directly in `lib/backend/`, now
   `health.ts` and later for example industries, export functions in the app's
   own terms and never return a Supabase client. Replacing the backend then
   means rewriting this folder. An interface with swappable implementations was
   rejected: there is only one implementation.
2. **Enforce the boundary with `no-restricted-imports`.** ESLint forbids
   `@supabase/*` and `**/backend/supabase/*` everywhere except in
   `lib/backend/**`. A written rule alone would erode.
3. **`@supabase/ssr` for both clients.** `createServerClient` reads and writes
   the request's cookies through `next/headers`; `createBrowserClient` runs in
   client components. Plain `supabase-js` would suffice today, but NZR-19 needs
   sessions in cookies, and both clients would have to be rewritten. Create a
   server client per request, never a shared one, so sessions cannot leak
   between visitors.
4. **`env.ts` validates when a client is created, not at startup.** The start
   page must work without Supabase until NZR-18. It reads
   `process.env.NEXT_PUBLIC_…` by its literal name, because Next.js only inlines
   literal references into browser code. The check for the `sb_publishable_`
   prefix also rejects the legacy `anon` and `service_role` keys, which are both
   JWTs and hard to tell apart.
5. **`.env.example` holds the local stack's URL and publishable key.** Copying
   the file is then the whole local configuration. The key is a public default
   of the CLI that only opens a stack on the developer's own machine. Comments
   explain where to find the hosted values and that a secret key must never go
   into a `NEXT_PUBLIC_` variable. Add `!.env.example` to `.gitignore`.
6. **The first migration creates only `public.health_check()`**, a stable,
   `security invoker` SQL function with an empty `search_path` that returns
   `'ok'`. Execution is revoked from `public` and granted to `anon` and
   `authenticated`. One call proves the URL, the API, the database and that
   migrations were applied. A placeholder table would need access rules and a
   later removal, and creating `industries` here would take over NZR-18.
   Supabase Auth's own health URL would not touch the database.
7. **`GET /api/health` makes the connection visible.** The route calls
   `checkHealth()` in `lib/backend/health.ts`, which creates the server client,
   calls `health_check` with a 5 second `AbortSignal` and returns a boolean
   after logging any cause. The route is rendered per request. Without it, a
   README reader could not see whether the app itself connects, because no page
   uses Supabase yet. A status line on the start page was rejected: fleet owners
   have no use for it.
8. **The CLI is a pinned dev dependency**, run as `pnpm supabase …`, so everyone
   uses the same version and no global install is needed. Version 3.8.0 has no
   install script, so `allowBuilds` stays unchanged.
9. **`supabase/config.jsonc`:** set `project_id` to `nezra-web` and disable
   `realtime`, `storage`, `edge_runtime`, `analytics` and `local_smtp`, which
   nothing uses. This leaves the database, the API, Auth and Studio, and fewer
   images to download. `supabase init` also creates `supabase/README.md`, whose
   long lines fail `pnpm lint:md`; delete it, because the project README covers
   the setup.
10. **Separate database tests.** Files named `*.db.test.ts` run only through
    `vitest.db.config.mts` (`pnpm test:db`); `vitest.config.mts` excludes them.
    Its global setup runs `supabase status -o json`, stops with the hint
    `pnpm supabase start` if that fails, refuses an `API_URL` whose host is not
    `127.0.0.1`, `localhost` or `[::1]`, runs `supabase migration up`, and hands
    the URL and publishable key to the tests. It never reads `.env.local`, so
    the hosted project cannot become the target by accident. `supabase db reset`
    before each run was rejected because it deletes the developer's local data.
    pgTAP was rejected because it would not exercise the app's own clients.
11. **Generated types are committed.** `pnpm db:types` writes
    `database.types.ts` with
    `supabase gen types --lang typescript --schema public`. Typecheck then works
    without Docker and catches queries that do not match the schema.
12. **Hosted project in a specific EU region, `eu-central-1` (Frankfurt).**
    Supabase's general "Europe" option may place data in London or Zurich, which
    are outside the EU, and the region cannot be changed later. Migrations reach
    the project with `pnpm supabase link` and `pnpm supabase db push --remote`,
    run by the project owner. The dashboard is not used for schema changes,
    because they bypass the migration history.

## Risks / Trade-offs

- [A wrong hosted key passes all local tests] → The completion gate requests
  `/api/health` with the hosted values.
- [Someone runs `supabase db reset --remote` and deletes hosted data] → The
  README documents only `db push --remote` and warns about `reset`.
- [All worktrees share one local stack, because its ports are fixed; a migration
  from one branch then makes `migration up` fail in another] →
  `pnpm supabase db reset` rebuilds the local database from the current branch.
  The CLI's experimental `stack` mode runs one stack per worktree; it is not
  used while experimental.
- [SQLite and Supabase exist side by side] → `AGENTS.md` says that new data goes
  to Supabase, and NZR-15 removes SQLite.
- [`/api/health` is public and triggers a database call] → The call is constant
  and cheap, and the response reveals no details. Rate limiting belongs to
  deployment.
- [Database tests are easy to forget without CI] → `AGENTS.md` makes
  `pnpm test:db` part of "done" for slices that touch `lib/backend/` or
  `supabase/`.

## Migration Plan

No data moves. Merge the change, then the project owner pushes the migration to
the hosted project. To roll back, revert the change; the hosted project then
only holds an unused function.
