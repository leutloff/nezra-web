# Design

## Context

The repository pins its tools in `package.json`: `packageManager` names pnpm 12.30.1, and `devEngines.runtime` names Node 24.24.0 with `onFail: "download"`, so pnpm fetches that Node version for every script (see the archived [bootstrap design](../archive/2026-12-28-bootstrap-local-web-app/design.md), decisions 2 and 3). The `dev`, `lint`, `typecheck` and `test` scripts exist. Storage is specified in [add-sqlite-storage](../archive/2026-12-28-add-sqlite-storage/specs/local-storage/spec.md) and its implementation is in progress on main.

## Goals / Non-Goals

**Goals:** A developer can go from `git clone` to the start page in the browser, and run the quality checks, using only the README.

**Non-Goals:** Restating `AGENTS.md` or the OpenSpec workflow, and per-platform install guides for git or pnpm.

## Decisions

1. **One README with short sections in a fixed order:** purpose, Prerequisites, Install, Run, Quality checks, Local data, Project docs. Each section shows the exact commands in a code block. A separate `docs/` guide would split a page that is short enough to read in one go.
2. **Name pnpm as the only tool to install, and point at its official installation page.** pnpm switches to the version pinned in `packageManager` and downloads the pinned Node, so the README tells readers to check `pnpm --version` and `pnpm exec node --version` instead of asking them to install Node 24 themselves. Mentioning Corepack as well would give two ways to do the same thing.
3. **Use `pnpm install --frozen-lockfile`.** It matches the install the existing specs verify and fails instead of silently changing the lockfile.
4. **Document the data path from the storage spec, not from the code.** The storage implementation is not merged yet; the spec fixes `data/nezra.sqlite`, the `NEZRA_DB_PATH` override and the `.gitignore` entries, which already exist on main. If the README merges before the storage code, the section is briefly ahead of the app. That is better than leaving a gap and coming back to the README.
5. **No automated test for the README.** The checks are a manual walkthrough from a fresh clone, done in the completion gate.

## Risks / Trade-offs

- [The README drifts from `package.json` when pins or scripts change] → The README names the pinned versions only where a reader needs them to check their setup, and later changes that touch pins or scripts update the README in the same slice.
- [The storage implementation changes the default path] → It would then have to change its spec too; that change updates the README's Local data section.
