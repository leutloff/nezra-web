# Tasks

Begin only after review and approval of the [proposal](proposal.md). All groups
are one slice with one completion gate.

## 1. Prerequisites

- [x] 1.1 Confirm that the prerequisites hold on an up-to-date main, and stop if
  one does not: the OpenSpec changes for NZR-16 and NZR-18 are archived;
  `app/page.tsx` reads the industries from Supabase;
  `openspec/specs/industry-profile/spec.md` no longer lets a visitor add an
  industry and does not mention a database file. Verify by naming the archived
  change folders and by listing every hit of the search below. If the hits show
  work that this plan does not cover, update the artifacts before deleting
  anything.

  ```sh
  git grep -niE 'sqlite|NEZRA_DB_PATH|lib/db' -- \
    ':!openspec/changes/archive' \
    ':!openspec/changes/remove-sqlite-storage'
  ```

## 2. Code

- [x] 2.1 Remove the form where a visitor adds an industry, as far as NZR-18
  left it: `app/industry-form.tsx`, `createIndustry` in `app/actions.ts`, their
  tests, and the form in `app/start-view.tsx`. Turn the start page test for the
  form around, so that it expects no "Industry name" field and no "Add industry"
  button. Verify that this test fails while the form is still rendered and
  passes once it is gone.
- [x] 2.2 Delete `lib/db/` and everything in `lib/industry.ts` that only SQLite
  or the form used, with the tests, following decision 3 of the
  [design](design.md). Delete `lib/industry.ts` itself if nothing is left, and
  then name an existing file in `backend-boundary.test.ts` instead.
  Verify that the search below finds nothing and that `pnpm typecheck` and
  `pnpm test` exit zero.

  ```sh
  git grep -nE 'better-sqlite3|db/database|getDatabase|industryNameKey' -- \
    app lib
  ```

## 3. Dependencies

- [x] 3.1 Run `pnpm remove better-sqlite3 @types/better-sqlite3`. Remove
  `better-sqlite3` from `allowBuilds` in `pnpm-workspace.yaml`, and delete the
  file if nothing else is in it. Verify that none of the three package files
  mentions SQLite, that the lockfile diff upgrades no other package, and that
  `pnpm install --frozen-lockfile` exits zero after deleting `node_modules` and
  leaves the manifest and lockfile unchanged.

## 4. Settings and docs

- [x] 4.1 Remove the `# local database` block from `.gitignore`. Verify that
  `git check-ignore data/nezra.sqlite` reports no match.
- [x] 4.2 Remove the "Local data" section from `README.md`, update
  `docs/mvp-scope.md` following decision 8 of the [design](design.md), and
  remove any SQLite rule that NZR-16 left in `AGENTS.md`. Verify that the search
  below finds nothing, that the README still describes the Supabase setup from
  NZR-16, and that `pnpm lint:md` exits zero.

  ```sh
  git grep -niE 'sqlite|NEZRA_DB_PATH' -- README.md AGENTS.md docs
  ```

## 5. Completion gate

- [x] 5.1 In a fresh clone of the branch, follow the README.
  `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck` and
  `pnpm test` each exit zero. `pnpm dev` serves `/` with HTTP 200 and shows the
  industries from Supabase without a form to add one. Afterwards no `data/`
  folder exists and `git status --short` is empty.
- [x] 5.2 Verify that the search below finds nothing and that
  `openspec validate remove-sqlite-storage --strict` passes.

  ```sh
  git grep -niE 'sqlite|NEZRA_DB_PATH' -- \
    ':!openspec/changes/archive' \
    ':!openspec/changes/remove-sqlite-storage' \
    ':!openspec/changes/add-quick-check-storage' \
    ':!openspec/specs/local-storage'
  ```

## Workflow follow-up

- Tell developers in the pull request description to delete `data/` and unset
  `NEZRA_DB_PATH`.
- Archive the change in the last commit of the same pull request, as `AGENTS.md`
  requires. Verify that `openspec/specs/local-storage/` is gone and that
  `openspec validate --all --strict` passes.
