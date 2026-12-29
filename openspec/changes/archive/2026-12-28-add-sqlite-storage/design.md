# Design

## Context

The app is a Next.js 16 App Router project with a synchronous start page and
Vitest tests in jsdom (see
[local-web-app](../../../specs/local-web-app/spec.md)). The archived
[bootstrap design](../2026-12-28-bootstrap-local-web-app/design.md) (decision 5)
already chose `better-sqlite3` for server-side storage and deferred installation
to this change. Package scripts run on the Node version pinned in
`package.json`, which pnpm downloads. `.gitignore` already ignores
`/data/*.sqlite` and its `-wal` and `-shm` files. Requirements are in
[local-storage](specs/local-storage/spec.md) and
[industry-profile](specs/industry-profile/spec.md).

## Goals / Non-Goals

**Goals:** One small, testable database module that every later feature reuses;
a migration mechanism simple enough to read in one file; tests that never touch
the developer's real database.

**Non-Goals:** An ORM or query builder, a repository abstraction, connection
pooling, concurrent writers across processes, and API routes.

## Decisions

1. **`better-sqlite3` as the driver.** Its synchronous API fits server
   components and Server Actions in a single local process, and it has a long
   track record. The built-in `node:sqlite` avoids a native build but is newer
   and its API is still changing. Keep the driver behind the database module so
   a later switch touches one file.
2. **A single database module.** `lib/db/database.ts` exports
   `openDatabase(path)`, which creates the parent folder and opens the file.
   Before any mutating pragmas, it reads `user_version`; if it exceeds the last
   known migration version, it closes the connection and throws an error naming
   both numbers without modifying the database. Otherwise it enables WAL mode
   and foreign keys and runs the migrations. It also exports `getDatabase()`,
   which resolves `NEZRA_DB_PATH` or the default `data/nezra.sqlite` (relative
   to the working directory, the repository root under `pnpm dev`) and caches
   one connection per process on `globalThis`, so dev hot reloads do not open a
   new connection each time. Only server code imports it: the page and the
   Server Action. Next.js keeps `better-sqlite3` out of the server bundle by
   default; add it to `serverExternalPackages` only if the dev run shows
   otherwise.
3. **Migrations as numbered SQL in TypeScript, tracked with
   `PRAGMA user_version`.** `lib/db/migrations.ts` exports an ordered list of
   `{ version, sql }`. On open, the app applies every migration above the
   database's `user_version`. Each migration and its `user_version` bump run in
   one transaction. If `user_version` is higher than the last known version,
   opening fails with an error that names both numbers, and the database is left
   unchanged. A `schema_migrations` table would also record names and dates, but
   nothing needs them yet. A migration tool such as Drizzle Kit or Knex adds a
   dependency and generated files for a one-table schema.
4. **Schema: an `industry` table with an autoincrement ID.** Migration 1 creates
   `industry (id INTEGER PRIMARY KEY AUTOINCREMENT,
   name TEXT NOT NULL, name_key TEXT NOT NULL UNIQUE)`.
   Nothing needs a creation time yet, so there is no timestamp column; a later
   migration can add one. SQLite assigns the ID on insert. `AUTOINCREMENT` also
   guarantees that IDs are never reused, even after industries are deleted in a
   later change; a plain `INTEGER PRIMARY KEY` could hand out the highest ID
   again. `name_key` holds the case-folded name (decision 5), and its unique
   index rejects duplicates that differ only in case or Unicode encoding.
   `COLLATE NOCASE` on `name` would need no extra column, but SQLite folds only
   A–Z there, so "BÄCKEREI" would pass next to "Bäckerei". `name` keeps the
   spelling the visitor entered for display. UUIDs were considered: they are
   unique across databases, but nothing merges databases yet, and short integers
   are easier to read on the page and in URLs. Later changes attach shift plans
   and other typical usage to an industry by its ID, so it gets its own table
   rather than a generic key/value table.
5. **Industry logic separate from the web layer.** `lib/industry.ts` holds
   `validateIndustryName(input)`, a pure function that trims the input and
   returns either the name or one of the spec's two error messages. It also
   holds `listIndustries(db)`, which returns `{ id, name }` ordered by ID, and
   `addIndustry(db, name)`, which returns either the new industry with its ID or
   a duplicate result. `industryNameKey(name)` computes `name_key` as
   `name.trim().normalize("NFC").toLowerCase().toUpperCase().toLowerCase().normalize("NFC")`.
   JavaScript has no built-in Unicode case folding, and `toLowerCase()` alone
   keeps "ς" apart from "σ" and "ß" apart from "ss". Lowering first turns the
   capital "ẞ" into "ß". Upper-casing then expands "ß" to "SS" and maps "ς", "ſ"
   and ligatures such as "ﬀ" to their capitals. The last lowering gives one key
   for every case variant that full case folding unifies: "Straßenbau",
   "STRAẞENBAU" and "STRASSENBAU" all become "strassenbau". Upper then lower
   alone would miss "ẞ", which upper-casing leaves unchanged. It also unifies
   Turkish dotless "ı" with "i", which folding keeps apart; this only rejects
   more names, never fewer, and is acceptable. A case-folding package would
   match the Unicode table exactly but adds a dependency for one function.
   Comparing with `Intl.Collator` depends on the locale and cannot back a unique
   index. It inserts directly and turns the unique index's
   `SQLITE_CONSTRAINT_UNIQUE` error into the duplicate result, instead of
   checking first, so the rule holds without a race and in one place. Both take
   the connection as a parameter, so tests pass a temporary database directly.
6. **Page structure.** `app/page.tsx` becomes an async server component. It
   calls `await connection()` so the route renders per request instead of at
   build time, reads the industries, and renders `StartView`. `StartView` is a
   synchronous component that takes the industries as a prop and renders the
   heading, the explanation, the "Industries" list or "No industries saved
   yet.", and `IndustryForm`. `IndustryForm` is a small client component that
   uses `useActionState` with the Server Action `createIndustry` in
   `app/actions.ts`. The action validates the input, adds the industry, calls
   `revalidatePath("/")` and returns either an error message (including "This
   industry already exists.") or success. On success the form resets its field.
   The form posts natively, so saving also works before JavaScript loads. Tests
   render `StartView` directly. Rendering the async page in jsdom would need
   mocks for both Next.js and the database.
7. **Tests use temporary databases.** Storage and industry tests run with
   `// @vitest-environment node` and create files under
   `fs.mkdtemp(os.tmpdir())`. A restart is modelled by closing the connection
   and opening the same file again. The Server Action test sets `NEZRA_DB_PATH`
   to a temporary file and mocks `next/cache`. The manual completion gate
   restarts the real dev server.

## Risks / Trade-offs

- [pnpm blocks dependency install scripts, so the native binary may be missing]
  → Allow `better-sqlite3`'s build in the pnpm workspace settings and check with
  `pnpm exec node -e "const Database = require('better-sqlite3');
  const db = new Database(':memory:'); db.close();"`
  on the pinned Node version.
- [No prebuilt binary for the pinned Node or platform, so a compiler would be
  needed] → Node 24 prebuilds exist for Linux, macOS and Windows on x64 and
  arm64. Record any toolchain requirement in the README if the install falls
  back to compiling.
- [A test writes to the developer's real `data/nezra.sqlite`] → Tests always
  pass an explicit temporary path or set `NEZRA_DB_PATH`. The completion gate
  checks that `data/` is absent after `pnpm test` in a fresh checkout.
- [Stored `name_key` values go stale if the folding rule changes or a Node
  upgrade brings new Unicode case mappings] → Node is pinned, and the rule lives
  in `industryNameKey`. A change to either ships with a migration that
  recomputes `name_key` for every row and reports any new duplicates.
- [A failed migration leaves a half-changed schema] → Each migration runs in a
  transaction together with its `user_version` bump.
- [Opening the database on every request] → `getDatabase()` reuses one cached
  connection, and `better-sqlite3` reads are synchronous and fast for this data
  size.
- [The start page no longer renders without a writable disk] → This is
  acceptable for a local app; an open failure surfaces as the Next.js error page
  in development.

## Migration Plan

There is no existing database. The first `pnpm dev` after this change creates
`data/nezra.sqlite` at schema version 1. To roll back, revert the change and
delete `data/nezra.sqlite`.
