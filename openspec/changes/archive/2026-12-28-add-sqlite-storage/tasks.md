# Tasks

Begin only after review and approval of the [proposal](proposal.md). The
storage, the industries and the start page form are one slice with one
completion gate.

## 1. Driver installation

- [x] 1.1 Add `better-sqlite3` as a dependency and `@types/better-sqlite3` as a
      dev dependency, and allow its install script in the pnpm workspace
      settings. Verify that `pnpm install --frozen-lockfile` then leaves the
      manifest, lockfile and workspace file unchanged, and that
      `pnpm exec node -e "const Database = require('better-sqlite3');
      const db = new Database(':memory:'); db.close()"`
      exits zero on the pinned Node version.

## 2. Database and migrations

- [x] 2.1 Add `lib/db/migrations.ts` with migration 1 (the `industry` table) and
      `lib/db/database.ts` with `openDatabase(path)` and the cached
      `getDatabase()` described in the [design](design.md). Write
      node-environment tests that use temporary files for the
      [local-storage](specs/local-storage/spec.md) scenarios: a missing folder
      is created, `NEZRA_DB_PATH` is honoured and nothing is written under
      `data/`, a new database ends at `user_version` 1, reopening runs no
      migration and keeps the data, a higher `user_version` fails with both
      numbers and leaves the file unchanged, and a value written before closing
      can be read after reopening. Verify `pnpm test` passes.
- [x] 2.2 Temporarily break migration 1's SQL after a valid statement and
      confirm the test for a new database fails while the file stays at
      `user_version` 0, then restore it. Verify `pnpm test` passes.

## 3. Industries

- [x] 3.1 Add `lib/industry.ts` with `validateIndustryName`, `listIndustries`
      and `addIndustry`. Test the
      [industry-profile](specs/industry-profile/spec.md) storage scenarios
      against a temporary database:
  - A new database lists no industries.
  - Names are trimmed, and adding keeps the earlier industries, listed in the
    order they were added.
  - Different names get different positive IDs.
  - Adding "Craftsmen" again, " BAKERY " next to "Bakery", and "BÄCKEREI" next
    to "Bäckerei" each return "This industry already exists.", add nothing and
    leave the stored name unchanged.
  - `industryNameKey` gives equal keys for "Straßenbau", "STRASSENBAU" and
    "STRAẞENBAU", for "Σ", "σ" and "ς", for "ſ" and "s", for "ﬀ" and "ff", and
    for a precomposed "ä" and "a" plus a combining diaeresis. It gives different
    keys for "Bakery" and "Bakers". Adding "τεχνιτεσ" next to "ΤΕΧΝΙΤΕΣ" is
    rejected as a duplicate.
  - IDs are unchanged after closing and reopening the file.
  - Whitespace-only input returns "Enter an industry name."
  - 101 characters return "Use at most 100 characters.", while exactly 100
    characters are accepted.
  - A rejected name adds no industry.

  Verify `pnpm test` passes.

## 4. Start page form

- [x] 4.1 Add the Server Action `createIndustry` in `app/actions.ts`, the client
      component `IndustryForm` and `StartView`, and make `app/page.tsx` an async
      page that calls `connection()` and reads the industries. Adapt the
      existing start page test to render `StartView`. Add tests:
  - `StartView` shows "No industries saved yet." without industries, and "Care
    service (ID 1)", "Bakery (ID 2)" and "Craftsmen (ID 3)" in that order with
    three industries.
  - The action returns each validation message and "This industry already
    exists." for a duplicate.
  - A valid add persists to a temporary `NEZRA_DB_PATH` and revalidates `/`.
  - The form's field is empty after a successful add.

  Verify `pnpm lint`, `pnpm typecheck` and `pnpm test` pass.

## 5. Completion gate

- [x] 5.1 In a fresh checkout with the pinned pnpm, run
      `pnpm install --frozen-lockfile`, then `pnpm lint`, `pnpm typecheck` and
      `pnpm test`. Each must exit zero, and `data/` must not exist afterwards.
      Run `pnpm dev`, open `/` and verify HTTP 200, the Nezra heading and
      explanation, "No industries saved yet." and that `data/nezra.sqlite` now
      exists. Add " Care service ", "Bakery" and "Craftsmen", reload and verify
      "Care service (ID 1)", "Bakery (ID 2)" and "Craftsmen (ID 3)". Stop and
      restart `pnpm dev` and verify all three are still listed with the same
      IDs. Add "bakery" and verify "This industry already exists.", then add an
      empty name and verify "Enter an industry name."; the list stays unchanged
      both times. Stop the server and confirm that `git status --short` is empty
      and `git diff --exit-code AGENTS.md` passes.

## Workflow follow-up

- Archive the change only after all implementation tasks and the completion gate
  pass, and the implementation pull request is reviewed and merged.
