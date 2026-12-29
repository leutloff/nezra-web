# Tasks

Begin only after review and approval of the [proposal](proposal.md). Groups 1 to
4 need a running Docker-compatible container runtime.

## 1. Local Supabase and first migration

- [ ] 1.1 Add `supabase` as an exact dev dependency, run `pnpm supabase init`,
  delete the generated `supabase/README.md`, and set `project_id` and the
  disabled services in `supabase/config.jsonc` (decision 9 of the
  [design](design.md)). Verify that `pnpm supabase start` succeeds, that
  `docker ps` shows no realtime, storage, edge runtime, analytics or mail
  container, that `git status --short` lists no file under
  `supabase/.temp/`, and that `pnpm lint` passes.
- [ ] 1.2 Create the migration `create_health_check` with
  `pnpm supabase migration new` and the function from decision 6. Verify
  that `pnpm supabase db reset` applies it, that
  `pnpm supabase migration list` shows it as applied, and that a second
  `pnpm supabase migration up` applies nothing and exits zero.
- [ ] 1.3 Add the `db:types` script and commit the generated
  `lib/backend/supabase/database.types.ts`. Verify that it contains
  `health_check` and that running `pnpm db:types` again leaves
  `git status --short` unchanged.

## 2. Configuration and clients

- [ ] 2.1 Add `lib/backend/supabase/env.ts` (decision 4), `.env.example`
  (decision 5) and `!.env.example` in `.gitignore`. Test in `pnpm test`:
  each missing or empty variable is named in the error; keys starting with
  `sb_secret_` and `eyJ` are rejected without the value in the message; the
  values in `.env.example` are accepted. Verify that
  `git check-ignore .env.local` succeeds and `git check-ignore .env.example`
  does not.
- [ ] 2.2 Add `@supabase/supabase-js` and `@supabase/ssr`, and create
  `lib/backend/supabase/server.ts` and `client.ts` typed with `Database`
  (decision 3). Verify `pnpm typecheck` passes.
- [ ] 2.3 Add the `no-restricted-imports` rule (decision 2). Verify that
  `pnpm lint` passes, then temporarily import `@supabase/supabase-js` and
  `lib/backend/supabase/client` in a file under `app/`, confirm that
  `pnpm lint` reports both and exits nonzero, and remove them again.

## 3. Health endpoint

- [ ] 3.1 Add `lib/backend/health.ts` and `app/api/health/route.ts` (decision
  7). Test in `pnpm test`, without a backend: 200 with `{"status":"ok"}`
  when the check succeeds; 503 with `{"status":"error"}` when a variable is
  missing, with the variable's name in the log; 503 when the URL points at a
  closed local port, and when a local test server never answers, within 10
  seconds and with the cause in the log. Verify `pnpm test` passes with the
  local Supabase stopped.

## 4. Database tests

- [ ] 4.1 Add `vitest.db.config.mts`, its global setup and the `test:db` script,
  and exclude `*.db.test.ts` in `vitest.config.mts` (decision 10). Keep the
  loopback check in its own function and test it in `pnpm test` with
  `127.0.0.1`, `localhost`, `[::1]`, a `supabase.co` host and
  `127.0.0.1.example.com`. Add `lib/backend/health.db.test.ts`: the server
  access (with `next/headers` mocked) and the browser access each call
  `health_check` successfully, and calling a function that does not exist
  fails. Verify that `pnpm test:db` passes while `.env.local` holds a
  made-up `supabase.co` URL, and that it exits nonzero with the hint
  `pnpm supabase start` after `pnpm supabase stop`.

## 5. Project documentation

- [ ] 5.1 In `AGENTS.md`, say that existing local data remains in SQLite until
  NZR-15 while new shared data uses Supabase; schema changes are migrations in
  `supabase/migrations/`; access Supabase only through `lib/backend/`. Add
  `pnpm test:db` to the definition of done for slices that touch
  `lib/backend/` or `supabase/`. Verify that no other line changes.
  done for slices that touch `lib/backend/` or `supabase/`. Verify that no
  other line changes.
- [ ] 5.2 Add a Supabase section to `README.md`: container runtime as a
  prerequisite for backend work only; start the local stack, copy
  `.env.example`, run the app and open `/api/health`; run `pnpm test:db`;
  stop the stack; use a hosted project instead (region, where to find URL
  and publishable key, `supabase login`, `link`, `db push --remote`); never
  put a secret key into a `NEXT_PUBLIC_` variable; `db reset --remote`
  deletes hosted data. Keep the "Local data" section on SQLite, which NZR-15
  removes. Verify that each command works as written and that `pnpm lint:md`
  passes.

## 6. Hosted project

- [ ] 6.1 Manual step for the project owner: create the Supabase project in the
  specific region `eu-central-1` (Frankfurt), run `pnpm supabase login`,
  `pnpm supabase link` and `pnpm supabase db push --remote`, and set the
  hosted URL and publishable key in `.env.local`. Verify that the dashboard
  shows the region, that `pnpm supabase migration list --remote` shows
  `create_health_check` as applied, and that `/api/health` responds
  with 200. Replace one character of the key and verify 503.

## 7. Completion gate

- [ ] 7.1 Clone the branch into a new empty folder and follow the README word
  for word with the local stack. Before starting the stack and without
  `.env.local`, `pnpm lint`, `pnpm typecheck` and `pnpm test` exit zero, `/`
  responds with 200 and `/api/health` with 503. With the stack and the
  copied `.env.example`, `/api/health` responds with 200 and `pnpm test:db`
  exits zero. Stop the stack while the app runs and verify 503. Run
  `pnpm build` or, if no such script exists, `pnpm exec next build`, and
  confirm that `git grep -n "sb_secret_"` finds only the validation test,
  documentation and OpenSpec files, and `grep -r "sb_secret_" .next/static`
  finds nothing. Confirm that `git status --short` is empty.

## Workflow follow-up

- Archive the change only after the implementation pull request is reviewed and
  merged.
- Then unblock NZR-18, NZR-19 and NZR-26.
