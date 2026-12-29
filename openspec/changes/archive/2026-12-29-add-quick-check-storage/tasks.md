# Tasks

The [proposal](proposal.md) is approved, and NZR-16, NZR-17 and NZR-18 are
merged. Groups 2 to 5 need the local Supabase. All tasks form one slice with one
completion gate.

## 1. Prerequisites

- [x] 1.1 Compare the merged NZR-16, NZR-17 and NZR-18 with the assumptions in
      the [design](design.md): the folders and clients in `lib/backend/`,
      `pnpm test:db` and `pnpm db:types`, the type of `industries.id`, the
      signatures of validation and calculation, the reason codes, the version of
      the constants, and the input limits. Update design, spec and tasks where
      they differ. Verify that
      `pnpm exec openspec validate add-quick-check-storage --strict` passes and
      that every name used below exists.

## 2. Table and access rules

- [x] 2.1 Switch on anonymous sign-ins and raise their limit in
      `supabase/config.jsonc`. Add the manual step for the hosted project to the
      Supabase section of the README. Verify that a database test signs in two
      anonymous visitors with different IDs and no email address.
- [x] 2.2 Add the migration for `quick_checks` with the columns, constraints,
      indexes, privileges, policies and `updated_at` trigger from design
      decisions 2, 3 and 5, and regenerate the types with `pnpm db:types`.
      Verify that it applies to an empty local database, and that tests with two
      visitors' own clients cover every scenario of "Checks are private to their
      visitor" that accesses the database directly. Also verify that direct
      requests cannot set `id`, `created_at` or `updated_at`, and that each
      constraint rejects a value just outside its range. For the second tour,
      verify that the database:
  - rejects only a start, only an end, and a time of 16:03 or 24:00
  - rejects 09:00 to 12:00, 10:00 to 12:00, 16:00 to 06:00 and 16:00 to 07:00
    next to a first tour from 06:00 to 10:00
  - accepts no second tour, 16:00 to 20:00, and 22:00 to 02:00
- [x] 2.3 Temporarily replace the owner condition in all four policies with
      `true` and confirm that the tests for reading, changing and deleting
      another visitor's check each fail, then restore it. Replace them together:
      Postgres also applies the read policy to updates and deletes, so loosening
      one policy alone can go unnoticed. Then temporarily grant insert and
      update on `owner_id` and confirm that the policies alone still reject a
      foreign owner. Verify that `pnpm test:db` passes and that `git diff` shows
      no leftover change.

## 3. Storage and calculation

- [x] 3.1 Add `lib/backend/supabase/quick-checks.ts` with create, read latest,
      update and delete, each taking a Supabase client, and the translation of
      the tours from design decision 8. Set `fileParallelism: false` in
      `vitest.db.config.mts`. Tests that delete an industry add their own and
      leave the four initial ones untouched. Verify with database tests that all
      inputs come back unchanged, including one and two tours as `HH:MM`, the
      selected weekdays and decimals, and that the scenarios for reading,
      updating, deleting and deleting an industry pass. This includes adding
      and removing the second tour.
- [x] 3.2 Add `lib/backend/quick-checks.ts`, `lib/backend/visitor.ts` with
      `ensureVisitor()`, and the four Server Actions in
      `app/quick-check-actions.ts` with the error codes from design decision 9.
      Verify with tests:
  - The first save creates an identity, a second save reuses it, and reading
    without an identity returns no check and creates none.
  - A submitted decision is ignored, and the stored result equals the
    calculation for a GO, a NO-GO and a check with two tours.
  - A check with an earlier version of the constants keeps its result until it
    is updated.
  - Every scenario of "Reject invalid input" that uses the app returns its error
    and leaves the table unchanged. Overlapping tours give `OVERLAPPING_TOURS`
    on `tours.1`.
  - Empty, repeated and unknown weekdays each give `INVALID_WORK_DAYS`, together
    with the error of another invalid field in the same request.
  - Visitor B gets `not_found` for A's check on update and delete, the same as
    for a random ID.
  - An unreachable Supabase returns `unavailable` and logs the cause.

## 4. Retention

- [x] 4.1 Add the migration with `private.delete_expired_quick_checks` and its
      daily `pg_cron` job, and `pg` with `@types/pg` as dev dependencies. Add
      the database address to `localBackend` in
      `lib/backend/testing/global-setup.ts`. Verify with database tests that
      both scenarios of "Limited retention" pass, that a visitor cannot call the
      function through the API, and that `cron.job` lists exactly one active job
      for it.

## 5. Completion gate

- [x] 5.1 In a fresh checkout, follow the README to start the local Supabase
      from an empty database. Run `pnpm install --frozen-lockfile`, `pnpm lint`,
      `pnpm typecheck`, `pnpm test` and `pnpm test:db`; each must exit zero. Run
      `pnpm test:db` a second time against the same database to show that the
      tests do not depend on an empty one. Match every scenario in the
      [spec](specs/quick-check-storage/spec.md) to a test and list the pairs in
      the pull request. Build the app and confirm that
      `grep -r "sb_secret_" .next/static` finds nothing. Run
      `pnpm exec openspec validate add-quick-check-storage --strict`, and
      confirm that `git status --short` is empty.

## Workflow follow-up

- Switch on anonymous sign-ins in the hosted project and apply the migrations
  there, as described in the design's migration plan.
- Archive the change in the last commit of the implementation pull request, as
  `AGENTS.md` requires. NZR-19 is done once that pull request is merged.
