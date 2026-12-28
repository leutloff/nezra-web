# Tasks

Begin only after review and approval of the [proposal](proposal.md). All groups are one slice with one completion gate.

## 1. Prerequisites

- [ ] 1.1 Confirm that the prerequisites hold on an up-to-date main, and stop if one does not: the OpenSpec changes for NZR-14, NZR-16 and NZR-18 are archived; `app/page.tsx` reads the industries from Supabase; `openspec/specs/industry-profile/spec.md` no longer lets a visitor add an industry and does not mention a database file; pull request 13 (NZR-10) is merged or closed. Verify by naming the archived change folders and by listing every remaining hit of `git grep -niE 'sqlite|NEZRA_DB_PATH|lib/db' -- ':!openspec/changes/archive' ':!openspec/changes/remove-sqlite-storage'`. If the hits show work that this plan does not cover, update the artifacts before deleting anything.

## 2. Code

- [ ] 2.1 Remove the form where a visitor adds an industry, as far as NZR-18 left it: `app/industry-form.tsx`, `createIndustry` in `app/actions.ts`, their tests, and the form in `app/start-view.tsx`. Turn the start page test for the form around, so that it expects no "Industry name" field and no "Add industry" button. Verify that this test fails while the form is still rendered and passes once it is gone.
- [ ] 2.2 Delete `lib/db/` and everything in `lib/industry.ts` that only SQLite or the form used, with the tests, following decision 3 of the [design](design.md). Delete `lib/industry.ts` itself if nothing is left. Verify that `git grep -nE 'better-sqlite3|lib/db|db/database|getDatabase|industryNameKey' -- app lib` finds nothing and that `pnpm typecheck` and `pnpm test` exit zero.

## 3. Dependencies

- [ ] 3.1 Run `pnpm remove better-sqlite3 @types/better-sqlite3`. Remove `better-sqlite3` from `allowBuilds` in `pnpm-workspace.yaml`, and delete the file if nothing else is in it. Verify that `git grep -ni sqlite -- package.json pnpm-lock.yaml pnpm-workspace.yaml` finds nothing, that the lockfile diff upgrades no other package, and that `pnpm install --frozen-lockfile` exits zero after deleting `node_modules` and leaves the manifest and lockfile unchanged.

## 4. Settings and docs

- [ ] 4.1 Remove the `# local database` block from `.gitignore`. Verify that `git check-ignore data/nezra.sqlite` reports no match.
- [ ] 4.2 Remove the database file and `NEZRA_DB_PATH` from `README.md`, and any SQLite rule that NZR-16 left in `AGENTS.md`. If `openspec/changes/document-local-setup` is still open, change its artifacts to match. Verify that `git grep -niE 'sqlite|NEZRA_DB_PATH' -- README.md AGENTS.md openspec/changes/document-local-setup` finds nothing and that the README still describes the Supabase setup from NZR-16.

## 5. Completion gate

- [ ] 5.1 In a fresh clone of the branch, follow the README. `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck` and `pnpm test` each exit zero. `pnpm dev` serves `/` with HTTP 200 and shows the industries from Supabase without a form to add one. Afterwards no `data/` folder exists and `git status --short` is empty.
- [ ] 5.2 Search all tracked files with `git grep -niE 'sqlite|NEZRA_DB_PATH' -- ':!openspec/changes/archive' ':!openspec/changes/remove-sqlite-storage' ':!openspec/specs/local-storage'` and verify that it finds nothing. Verify that `openspec validate remove-sqlite-storage --strict` passes.

## Workflow follow-up

- Tell developers in the pull request description to delete `data/` and unset `NEZRA_DB_PATH`.
- Archive the change only after the implementation pull request is reviewed and merged. Verify that `openspec/specs/local-storage/` is gone and that `openspec validate --all --strict` passes.
