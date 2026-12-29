# Design

## Context

See the [proposal](proposal.md) for motivation and prerequisites, and the
[spec](specs/quick-check-storage/spec.md) for requirements. What shapes the
approach:

- `main` has no Supabase client, no calculation and no `industries` table yet.
  For NZR-16 this design follows the plan in
  [pull request 20](https://github.com/leutloff/nezra-web/pull/20), which is
  still in review. Names from NZR-17 and NZR-18 are assumptions. Task 1.1 checks
  all of them before any code is written.
- The [MVP scope](../../../docs/mvp-scope.md) sets the input limits, makes
  consumption an editable input, and shows every text in German and English.
- Supabase gives anonymous users the database role `authenticated` and marks
  them with an `is_anonymous` claim
  ([docs](https://supabase.com/docs/guides/auth/auth-anonymous)). Access rules
  therefore compare the owner, not the role.
- Anonymous sign-ins are limited to 30 per hour and IP address by default
  ([docs](https://supabase.com/docs/guides/auth/rate-limits)).

## Goals / Non-Goals

**Goals:** The database, not the app code, separates visitors. NZR-24 can build
saving and restoring without touching storage code.

**Non-Goals:** A generic repository layer, partial updates, conflict handling
between browser tabs, and realtime updates.

## Decisions

1. **The browser creates the identity, just before the first save.**
   `ensureVisitor()` returns the existing session or calls
   `signInAnonymously()`. The session is kept in cookies, so the server
   functions see it. If the server signed visitors in, all of them would share
   the server's IP address and with it the limit of 30 per hour. Supabase can
   forward the visitor's address, but only with a secret key. Signing in on page
   load would create identities for visitors who never save.
2. **Row level security with the visitor's own session, no secret key.** The
   server functions query Supabase as the visitor, so a bug in them cannot
   expose another visitor's check. The table has one policy per operation for
   `authenticated`, each comparing `(select auth.uid())` with `owner_id`; update
   checks both the old and the new row. `anon` gets no privileges at all.
3. **Column privileges protect what a visitor must not set.** `authenticated`
   may insert and update only the input and result columns. `owner_id` defaults
   to `auth.uid()`, `id` and `created_at` have defaults, and a trigger sets
   `updated_at`. Otherwise a direct request could take over an owner or extend
   the retention period. The trigger fires on updates of the tour, vehicle and
   result columns, but not when only `industry_id` changes. Deleting an industry
   (decision 7) therefore neither renews the retention period nor changes which
   check is the latest.
4. **The guarantee that a result matches its inputs covers saves through the
   app.** Because visitors write with their own session (decision 2), someone
   who calls the Supabase API directly can store a wrong result in their own
   check. It misleads nobody else. Preventing this would take a secret key on
   the server that bypasses row level security, which trades a harmless gap for
   a serious one. A second implementation of the calculation in SQL would drift
   from the first. Table constraints still reject values outside the allowed
   ranges and a decision that contradicts its reasons.
5. **One table with a column per input.**

   - `id`: `uuid`; primary key, `gen_random_uuid()`
   - `owner_id`: `uuid`; not null, references `auth.users`, on delete cascade
   - `industry_id`: type of `industries.id`; references `industries`, on delete
     set null
   - `tour_start`, `tour_end`: `time`; not null, different from each other
   - `km_per_day`: `double precision`; 1 to 1000
   - `weekdays`: `smallint[]`; 1 to 7 entries, each 1 (Monday) to 7 (Sunday)
   - `vehicle_count`: `smallint`; 1 to 50
   - `vehicle_class_id`: `text`; not null
   - `consumption_kwh_per_100_km`: `double precision`; 1 to 200
   - `decision`: `text`; `GO` or `NO_GO`; `GO` exactly when `reasons` is empty
   - `reasons`: `text[]`; not null
   - `total_power_kw`: `double precision`; not null, not rounded
   - `constants_version`: `text`; not null
   - `created_at`, `updated_at`: `timestamptz`; not null, `now()`

   Indexes on `(owner_id, updated_at desc)` for the latest check, and on
   `updated_at` for the cleanup. A single JSON column would need fewer
   migrations but no constraint could check it.

6. **Store the selected weekdays, not only their number.** The calculation needs
   the number, but NZR-24 has to restore the selection in the form. The server
   counts them for the calculation.
7. **Keep checks when an industry is deleted.** Blocking the deletion would let
   any visitor's check stop the admin, and deleting the checks would lose
   visitor data. All values copied from the industry are in the check anyway.
   The next save needs an existing industry again.
8. **Four Server Actions over one backend module.** NZR-16 keeps all Supabase
   access in `lib/backend/`, whose public modules never return a Supabase
   client. `lib/backend/supabase/quick-checks.ts` therefore holds the queries
   and takes a client, so tests can pass the client of any visitor.
   `lib/backend/quick-checks.ts` calls it with the client of the current
   request, and `lib/backend/visitor.ts` holds `ensureVisitor()` for the
   browser. `app/quick-check-actions.ts` exports `createQuickCheck`,
   `readLatestQuickCheck`, `updateQuickCheck` and `deleteQuickCheck`. They treat
   their arguments as unknown data, verify the session with `getClaims()`,
   validate, calculate and store. Reading is an action too, because a Server
   Component cannot write the cookie when Supabase renews the session. This
   makes the session-refreshing proxy unnecessary that the NZR-16 plan expects
   from this change; it would run on every request to serve four actions.
9. **Expected failures are return values.** Each action returns
   `{ ok: true, … }` or `{ ok: false, error }`, as `lib/industry.ts` does today.
   `error` is `invalid_input` with the affected fields, `unknown_industry`,
   `no_visitor`, `not_found` or `unavailable`. These are codes, since the
   visible texts exist in two languages and belong to NZR-24. An update or
   delete that affects no row is `not_found`, whether the check is missing or
   belongs to someone else. The foreign key on `industry_id` detects an unknown
   industry without a separate query.
10. **Retention: 12 months after the last change, enforced by a daily database
    job.** 12 months matches the period named in NZR-19 and covers owners who
    return in the next budget year. Counting from the last change keeps checks
    that are still in use. `private.delete_expired_quick_checks()` deletes
    expired checks first, then anonymous identities without checks that are
    older than 30 days. `pg_cron` runs it at 03:17 UTC. The function lives in a
    schema that the API does not expose. A scheduled job in the web app would
    need a secret key and a scheduler.
11. **Database tests run against the local Supabase.** They are named
    `*.db.test.ts` and run with `pnpm test:db`; tests that need no database stay
    in `pnpm test`. Access rules cannot be proven with mocks. Tests sign in two
    real anonymous visitors, and use `pg` as the database owner only to backdate
    rows and run the cleanup. The local sign-in limit is raised, because a few
    test runs would otherwise use up 30 sign-ins per hour.

## Risks / Trade-offs

- [NZR-16, NZR-17 or NZR-18 turn out differently than assumed] → Task 1.1
  compares them with this design and updates the change before coding.
- [Clearing cookies or switching browsers loses access to the checks] → Inherent
  to working without registration. The checks expire after 12 months, and the
  notice in NZR-24 has to say so.
- [Offices behind one IP address share the limit of 30 new visitors per hour] →
  Only the first save counts. A refused sign-in fails that save, not the
  calculation. The limit can be raised in the dashboard.
- [Scripts create many identities or checks] → The sign-in limit slows this down
  and the cleanup removes unused identities. Supabase recommends a CAPTCHA; add
  one if abuse shows up.
- [The cleanup removes an identity whose browser session is still valid, at most
  until the access token expires] → The save fails with `no_visitor`. The next
  session renewal fails too, and `ensureVisitor()` then creates a new identity.
  No check is lost, since only identities without checks are removed.
- [Supabase pauses inactive projects on the free plan, and the job does not run
  meanwhile] → The first run after the restart deletes everything overdue. The
  one-day limit does not hold during a pause.
- [The anonymous ID may count as personal data and need consent] → Not a
  technical question; NZR-24 clarifies it before the screen starts saving. Until
  then no visitor data is stored.

## Migration Plan

1. Merge after the prerequisites. No screen uses the functions yet, so visitors
   see no change.
2. Switch on anonymous sign-ins in the hosted project's dashboard, then apply
   the migrations with `pnpm supabase db push --remote`, as NZR-16 plans it.
3. Roll back with a new migration that unschedules the job and drops the
   function and the table. Before NZR-24 is live, this loses no visitor data.
