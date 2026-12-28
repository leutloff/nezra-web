# Tasks

Begin only after review and approval of the [proposal](proposal.md). The storage, the branch value and the start page form are one slice with one completion gate.

## 1. Driver installation

- [ ] 1.1 Add `better-sqlite3` as a dependency and `@types/better-sqlite3` as a dev dependency, and allow its install script in the pnpm workspace settings. Verify that `pnpm install --frozen-lockfile` then leaves the manifest, lockfile and workspace file unchanged, and that `pnpm exec node -e "require('better-sqlite3')"` exits zero on the pinned Node version.

## 2. Database and migrations

- [ ] 2.1 Add `lib/db/migrations.ts` with migration 1 (the single-row `branch` table) and `lib/db/database.ts` with `openDatabase(path)` and the cached `getDatabase()` described in the [design](design.md). Write node-environment tests that use temporary files for the [local-storage](specs/local-storage/spec.md) scenarios: a missing folder is created, `NEZRA_DB_PATH` is honoured and nothing is written under `data/`, a new database ends at `user_version` 1, reopening runs no migration and keeps the data, a higher `user_version` fails with both numbers and leaves the file unchanged, and a value written before closing can be read after reopening. Verify `pnpm test` passes.
- [ ] 2.2 Temporarily break migration 1's SQL after a valid statement and confirm the test for a new database fails while the file stays at `user_version` 0, then restore it. Verify `pnpm test` passes.

## 3. Branch value

- [ ] 3.1 Add `lib/branch.ts` with `validateBranchName`, `getBranchName` and `saveBranchName`. Test the [business-branch](specs/business-branch/spec.md) storage scenarios against a temporary database: the name is trimmed, saving replaces the earlier name, whitespace-only input returns "Enter a branch name.", 101 characters return "Use at most 100 characters." while exactly 100 characters are accepted, a rejected save keeps the stored name, and the getter returns no name for a new database. Verify `pnpm test` passes.

## 4. Start page form

- [ ] 4.1 Add the Server Action `saveBranch` in `app/actions.ts`, the client component `BranchForm`, and `StartView`, and make `app/page.tsx` an async page that calls `connection()` and reads the stored name. Adapt the existing start page test to render `StartView`. Add tests that check, with and without a stored name, the "Branch: …" or "No branch saved yet." line and the pre-filled "Branch name" field. Test that the action shows each validation message and that a valid save persists to a temporary `NEZRA_DB_PATH` and revalidates `/`. Verify `pnpm lint`, `pnpm typecheck` and `pnpm test` pass.

## 5. Completion gate

- [ ] 5.1 In a fresh checkout with the pinned pnpm, run `pnpm install --frozen-lockfile`, then `pnpm lint`, `pnpm typecheck` and `pnpm test`. Each must exit zero, and `data/` must not exist afterwards. Run `pnpm dev`, open `/` and verify HTTP 200, the Nezra heading and explanation, "No branch saved yet." and that `data/nezra.sqlite` now exists. Save "  Hamburg North  ", reload and verify "Branch: Hamburg North". Stop and restart `pnpm dev` and verify the name is still shown. Save an empty name and verify "Enter a branch name." while the old name stays. Stop the server and confirm that `git status --short` is empty and `git diff --exit-code AGENTS.md` passes.

## Workflow follow-up

- Archive the change after the pull request is reviewed and merged.
