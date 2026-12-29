# Tasks

The [proposal](proposal.md) is approved. Begin only after NZR-16, NZR-17 and
NZR-18 are merged. Groups 2 to 5 need the local Supabase. All tasks form one
slice with one completion gate.

## 1. Prerequisites

- [ ] 1.1 Compare the merged NZR-16, NZR-17 and NZR-18 with the assumptions in
      the [design](design.md): the folders and clients in `lib/backend/`,
      `pnpm test:db` and `pnpm db:types`, the type of `industries.id`, the
      signatures of validation and calculation, the reason codes, the version of
      the constants, and the input limits. Update design, spec and tasks where
      they differ. Verify that
      `openspec validate add-quick-check-storage --strict` passes and that every
      name used below exists.

## 2. Table and access rules

- [ ] 2.1 Switch on anonymous sign-ins and raise their limit in
      `supabase/config.jsonc`. Add the manual step for the hosted project to the
      Supabase section of the README. Verify that a database test signs in two
      anonymous visitors with different IDs and no email address.
- [ ] 2.2 Add the migration for `quick_checks` with the columns, constraints,
      indexes, privileges, policies and `updated_at` trigger from design
      decisions 2, 3 and 5, and regenerate the types with `pnpm db:types`.
      Verify that it applies to an empty local database, and that tests with two
      visitors' own clients cover every scenario of "Checks are private to their
      visitor" that accesses the database directly. Also verify that direct
      requests cannot set `id`, `created_at` or `updated_at`, and that each
      constraint rejects a value just outside its range.
- [ ] 2.3 Temporarily replace the owner condition in all four policies with
      `true` and confirm that the tests for reading, changing and deleting
      another visitor's check each fail, then restore it. Replace them together:
      Postgres also applies the read policy to updates and deletes, so loosening
      one policy alone can go unnoticed. Then temporarily grant insert and
      update on `owner_id` and confirm that the policies alone still reject a
      foreign owner. Verify that `pnpm test:db` passes and that `git diff` shows
      no leftover change.

## 3. Storage and calculation

- [ ] 3.1 Add `lib/backend/supabase/quick-checks.ts` with create, read latest,
      update and delete, each taking a Supabase client. Verify with database
      tests that all inputs come back unchanged, including the selected weekdays
      and decimals, and that the scenarios for reading, updating, deleting and
      deleting an industry pass.
- [ ] 3.2 Add `lib/backend/quick-checks.ts`, `lib/backend/visitor.ts` with
      `ensureVisitor()`, and the four Server Actions in
      `app/quick-check-actions.ts` with the error codes from design decision 9.
      Verify with tests:
  - The first save creates an identity, a second save reuses it, and reading
    without an identity returns no check and creates none.
  - A submitted decision is ignored, and the stored result equals the
    calculation for a GO and a NO-GO.
  - A check with an earlier version of the constants keeps its result until it
    is updated.
  - Every scenario of "Reject invalid input" returns its error and leaves the
    table unchanged.
  - Visitor B gets `not_found` for A's check on update and delete, the same as
    for a random ID.
  - An unreachable Supabase returns `unavailable`.

## 4. Retention

- [ ] 4.1 Add the migration with `private.delete_expired_quick_checks` and its
      daily `pg_cron` job, and `pg` with `@types/pg` as dev dependencies. Verify
      with database tests that both scenarios of "Limited retention" pass, that
      a visitor cannot call the function through the API, and that `cron.job`
      lists exactly one active job for it.

## 5. Completion gate

- [ ] 5.1 In a fresh checkout, follow the README to start the local Supabase
      from an empty database. Run `pnpm install --frozen-lockfile`, `pnpm lint`,
      `pnpm typecheck`, `pnpm test` and `pnpm test:db`; each must exit zero. Run
      `pnpm test:db` a second time against the same database to show that the
      tests do not depend on an empty one. Match every scenario in the
      [spec](specs/quick-check-storage/spec.md) to a test and list the pairs in
      the pull request. Build the app and confirm that
      `grep -r "sb_secret_" .next/static` finds nothing. Run
      `openspec validate add-quick-check-storage --strict`, and confirm that
      `git status --short` is empty.

## Workflow follow-up

- Switch on anonymous sign-ins in the hosted project and apply the migrations
  there, as described in the design's migration plan.
- Archive the change only after the implementation pull request is reviewed and
  merged. NZR-19 is done only then.
