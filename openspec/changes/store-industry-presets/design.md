# Design

## Context

See the [proposal](proposal.md) for the motivation and the settled values, and
[industry-profile](specs/industry-profile/spec.md) for the requirements.

This plan builds on `add-supabase-setup` (NZR-16) as proposed in
[pull request 20](https://github.com/leutloff/nezra-web/pull/20): modules in
`lib/backend/` export functions in the app's own terms, only that folder may use
Supabase, schema changes are migrations in `supabase/migrations/`,
`pnpm db:types` generates the types, and `pnpm test:db` runs `*.db.test.ts`
against a local Supabase.

The migration and the access rules were tried out in a scratch project with the
Supabase CLI 3.8.0 and `@supabase/supabase-js` 2.121.0. Findings that shape the
decisions below:

- New tables in `public` give `anon` and `authenticated` every privilege,
  including `TRUNCATE`, which row level security does not cover.
- With row level security alone, a visitor's update or delete does not fail. It
  reports success and changes zero rows. Without the table privilege, it fails
  with the code 42501.
- With decision 3, a client that is not signed in and one that is both read all
  four rows, and both get 42501 for insert, update and delete.
- The constraints of decision 2 accept and reject the tour, work day and name
  scenarios of the spec as described there.

## Goals / Non-Goals

**Goals:** The database itself guarantees valid presets, because the admin edits
rows in the dashboard, where no app code checks them.

**Non-Goals:** An admin role or sign-in for admins, a generic model for any
number of tours, and a module that maps all preset values for the form. NZR-20
adds that mapping when it needs it.

## Decisions

1. **Second tour as two nullable columns.** `industries` has `tour_start`,
   `tour_end`, `second_tour_start` and `second_tour_end`, all of type `time`. A
   child table would allow any number of tours, but the admin would maintain two
   tables, and the database could not simply guarantee that an industry has a
   tour. A JSON column would be hard to edit and check. Storing the care service
   as one tour from 06:00 to 20:00 was rejected, because it hides six hours of
   charging time.
2. **Constraints in the database for every rule in the spec.** Two of them need
   care:
   - Tours may cross midnight. Compare times as seconds after the first tour's
     start, modulo 24 hours: first end < second start < second end.
   - `work_days` is a `smallint[]` with ISO days, 1 for Monday to 7 for Sunday.
     The array must contain no null, and its length must be between 1 and 7 and
     equal to the number of days from 1 to 7 it contains. This also rejects
     duplicates. A plain count would not tell NZR-20 which weekdays to check.
     Seven boolean columns would be easier to click but make the table wide.
3. **Row level security and table privileges together.** Enable row level
   security with one `select` policy for `anon` and `authenticated`, revoke all
   privileges from both roles, and grant back only `select`. Either measure
   alone would protect the rows from an update, but only the revoked privileges
   give a visible error and also cover `TRUNCATE`.
4. **No admin role in the app.** The dashboard works with the database owner's
   rights and is not limited by these rules. Access to the Supabase project
   therefore defines who is an admin. A role in the app would need a sign-in
   that the MVP does not have.
5. **`vehicle_class` as a Postgres enum** with the four IDs of the proto
   presets. The generated types then contain the four values, so NZR-17 can let
   the type checker compare them with its constants file. A new class needs a
   migration, which is right, because it also needs a consumption value in the
   repository. Free text would accept typing errors.
6. **The four industries are part of the migration, not of `seed.sql`.** The
   hosted project receives migrations, but seed data only on request. A
   migration runs once, so it never overwrites what the admin changed later.
7. **Unique indexes on `lower(name_de)` and `lower(name_en)`.** The case folding
   from `industryNameKey` guarded a public form. One admin with a short list
   does not need it.
8. **`id bigint generated always as identity`.** The database assigns the ID and
   rejects a change to another value. NZR-19 can refer to it. The start page no
   longer shows it, because it means nothing to a visitor.
9. **`lib/backend/industries.ts`** exports the type `Industry` with `id`,
   `nameDe` and `nameEn`, and `listIndustries()`, which reads the industries
   ordered by ID with a 5 second `AbortSignal`. If anything fails, including a
   missing variable, it logs the cause and returns `null`, like the health check
   from NZR-16. `StartView` receives the list or `null`. An empty list and a
   failure stay different states.
10. **The page stays rendered per request.** `connection()` remains, so a change
    in the dashboard shows after a reload. Caching can follow when it is needed.
11. **English names on the start page.** The page is English today. NZR-20 adds
    the language switch, and both names are already stored.
12. **Delete the form now, leave the SQLite modules to NZR-15.** The Server
    Action is a public endpoint that writes data, so it must not outlive the
    form. `lib/db/` and `lib/industry.ts` keep their tests until
    `remove-sqlite-storage` deletes them; that change already allows for this
    split.
13. **Database tests change data as an admin with the local secret key.** The
    global setup of `pnpm test:db` already reads `supabase status`, which also
    returns this key. The tests take it from there at run time, so the
    repository holds no secret key. The key bypasses row level security but not
    the constraints. Tests restore every row they change.

**Room for user-specific industries (NZR-21):** That change can add a nullable
owner column, where empty means shared, narrow the read policy and limit the
unique indexes to shared rows. Nothing here has to be undone, so nothing is
prepared.

## Risks / Trade-offs

- [NZR-16 is still in review and may change] → The first task compares its
  result with the names used here and updates this plan before any code.
- [NZR-17, NZR-19 and NZR-20 expect one tour] → This change updates
  `docs/mvp-scope.md`. The issues need a note before they are planned.
- [The preset values are not verified, but look official in the app] → The
  `source` column marks them. An admin can correct them without a deployment.
- [The dashboard shows constraint errors in technical words] → Name the
  constraints after their rule and describe the columns in the README.
- [Until NZR-15, the `local-storage` spec says that opening `/` creates
  `data/nezra.sqlite` and that a value saved through the app survives a reload;
  neither holds any more] → Accept the gap, because NZR-15 retires the whole
  spec next. Its tests still cover the module itself.
- [The app is deployed before the migration] → The page shows the message that
  the industries could not be loaded. Apply the migration first.

## Migration Plan

1. After the merge, the project owner runs `pnpm supabase db push --remote`.
2. The app is deployed or restarted.

To roll back, revert the app. The table can stay, because the old version does
not use it.

## Open Questions

- How does the calculation treat two charging breaks per day? For the care
  service there are 6 hours at noon and 10 hours at night. NZR-17 decides
  whether both count. The stored data supports either answer.
