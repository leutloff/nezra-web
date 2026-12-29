# Design

## Context

See the [proposal](proposal.md) for motivation and prerequisites, and the
[spec](specs/quick-check-storage/spec.md) for requirements. What shapes the
approach:

- NZR-16, NZR-17 and NZR-18 are merged, and this design uses their names:
  - `lib/backend/supabase/server.ts` and `client.ts` each export
    `createClient()`, for the server and the browser. ESLint forbids importing
    them outside `lib/backend/`.
  - `runQuickCheck(input: unknown)` in `lib/quick-check/run-quick-check.ts`
    validates and calculates. It returns `{ ok: true, input, result }` or
    `{ ok: false, errors }`, with `{ field, code }` for each invalid field.
  - Its input has a list `tours` with one or two entries of `{ start, end }` as
    `HH:MM`, and the number `workDaysPerWeek`, not the selected days.
  - The reason codes are `NO_CAPACITY_LEFT`, `VEHICLE_WINDOW_TOO_SHORT` and
    `GRID_LIMIT_EXCEEDED`. The version of the constants is a text, now `1.0.0`.
  - `industries.id` is a `bigint`. The table holds an optional second tour in
    two nullable columns, `work_days` as ISO days, and the enum
    `public.vehicle_class`.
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
   the retention period. The trigger fires on updates of every input and result
   column, including the second tour, except `industry_id`. Deleting an industry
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
5. **One table with a column per input.** Every column is not null, except
   `industry_id` and the two columns of the second tour.

   - `id`: `uuid`; primary key, `gen_random_uuid()`
   - `owner_id`: `uuid`; references `auth.users`, on delete cascade
   - `industry_id`: `bigint`; nullable, references `industries`, on delete set
     null
   - `tour_start`, `tour_end`: `time`; in 5-minute steps before 24:00, different
     from each other
   - `second_tour_start`, `second_tour_end`: `time`; both null or both set, in
     5-minute steps before 24:00, with a break before and after the first tour
   - `km_per_day`: `double precision`; 1 to 1000, both tours together
   - `work_days`: `smallint[]`; 1 to 7 entries, each 1 (Monday) to 7 (Sunday),
     none twice and none null
   - `vehicle_count`: `smallint`; 1 to 50
   - `vehicle_class`: `public.vehicle_class`
   - `consumption_kwh_per_100_km`: `double precision`; 1 to 200
   - `decision`: `text`; `GO` or `NO_GO`; `GO` exactly when `reasons` is empty
   - `reasons`: `text[]`
   - `total_power_kw`: `double precision`; not rounded
   - `constants_version`: `text`
   - `created_at`, `updated_at`: `timestamptz`; `now()`

   Supabase sets `extra_float_digits` to 0, so the API returns `double precision`
   values with 15 significant digits. That is more than enough for the inputs
   and for the total power.

   Indexes on `(owner_id, updated_at desc)` for the latest check, and on
   `updated_at` for the cleanup. A single JSON column would need fewer
   migrations but no constraint could check it.

   The second tour has the same two columns as in `industries`. A child table
   for tours would need its own access rules and a transaction for every save.
   The constraints for tours and work days are copied from the `industries`
   migration with their names, including the comparison across midnight: in
   seconds after the first tour's start, first end < second start < second end.
   `validateInput` applies the same rule, so the database accepts every check
   that the app accepts.

6. **Store the selected weekdays, not only their number.** The calculation needs
   the number, but NZR-24 has to restore the selection in the form. The Server
   Actions therefore take `workDays` in place of `workDaysPerWeek`. The server
   checks the days and passes their number to `runQuickCheck`.
7. **Keep checks when an industry is deleted.** Blocking the deletion would let
   any visitor's check stop the admin, and deleting the checks would lose
   visitor data. All values copied from the industry are in the check anyway.
   The next save needs an existing industry again.
8. **Four Server Actions over one backend module.** NZR-16 keeps all Supabase
   access in `lib/backend/`, whose public modules never return a Supabase
   client. `lib/backend/supabase/quick-checks.ts` therefore holds the queries
   and takes a client, so tests can pass the client of any visitor. It also
   translates between `tours` and the four tour columns:

   - Without a second tour, it writes null to both columns explicitly. The
     Supabase client leaves out `undefined` values, so an update would otherwise
     keep the old second tour.
   - Reading turns `06:00:00` from the database back into `06:00`, the only
     format that `runQuickCheck` accepts.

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
   `{ ok: true, … }` or `{ ok: false, error }`. `error` is `invalid_input`,
   `unknown_industry`, `no_visitor`, `not_found` or `unavailable`. These are
   codes, since the visible texts exist in two languages and belong to NZR-24.
   `invalid_input` comes with `errors`, the list from `runQuickCheck`, so a
   wrong second tour is reported on `tours.1`. Invalid work days are reported in
   the same list as `{ field: "workDays", code: "INVALID_WORK_DAYS" }`, in place
   of an error for `workDaysPerWeek`. `unavailable` is returned after at most 5
   seconds and its cause is logged, as in `lib/backend/industries.ts`. An update
   or delete that affects no row is `not_found`, whether the check is missing or
   belongs to someone else. The foreign key on `industry_id` detects an unknown
   industry without a separate query.
10. **Retention: 12 months after the last change, enforced by a daily database
    job.** 12 months matches the period named in NZR-19 and covers owners who
    return in the next budget year. Counting from the last change keeps checks
    that are still in use. `private.delete_expired_quick_checks()` deletes
    expired checks first, then anonymous identities without checks that are
    older than 30 days. It locks these identities before it deletes them, so a
    check saved at the same moment is not lost. `pg_cron` runs it at 03:17 UTC.
    The function lives in a schema that the API does not expose. A scheduled job
    in the web app would need a secret key and a scheduler.
11. **Database tests run against the local Supabase.** They are named
    `*.db.test.ts` and run with `pnpm test:db`; tests that need no database stay
    in `pnpm test`. Access rules cannot be proven with mocks. Tests sign in two
    real anonymous visitors, and use `pg` as the database owner only to backdate
    rows and run the cleanup. The local secret key from the global setup cannot
    do that, because the API exposes neither `auth.users` nor the `private`
    schema. The global setup therefore also provides the database address from
    `supabase status`. The local sign-in limit is raised, because a few test
    runs would otherwise use up 30 sign-ins per hour.

    Test files run one after another (`fileParallelism: false`). The tests of
    NZR-18 expect exactly four industries and delete any other, so they would
    clash with a test that adds an industry for its checks at the same time.

## Risks / Trade-offs

- [The tour and limit rules exist in `validateInput`, `industries` and
  `quick_checks`] → A changed rule needs a migration for both tables. If one is
  forgotten, the save fails instead of storing a wrong value. The type checker
  compares the vehicle classes with the generated enum.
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

1. Merge. No screen uses the functions yet, so visitors see no change.
2. Switch on anonymous sign-ins in the hosted project's dashboard, then apply
   the migrations with `pnpm supabase db push --remote`, as the README says.
3. Roll back with a new migration that unschedules the job and drops the
   function and the table. Before NZR-24 is live, this loses no visitor data.
