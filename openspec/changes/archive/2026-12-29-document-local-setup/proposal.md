# Proposal

## Why

The README holds only a title and a broken pointer to `AGENTS.md`, so a new
developer has to read package files and OpenSpec designs to get the app running.
[NZR-10](https://linear.app/christian-brandt/issue/NZR-10) asks for a README
that gets someone from a fresh clone to a running app on its own.

## What Changes

- List the prerequisites: git and pnpm. The repository pins pnpm 12.30.1
  (`packageManager`) and Node 24.24.0 (`devEngines.runtime`); pnpm downloads
  that Node version itself, so no separate Node version manager is needed.
- Describe installing (`pnpm install --frozen-lockfile`) and running the app
  (`pnpm dev`, then open the address it prints, by default
  `http://localhost:3000`).
- List the quality checks `pnpm lint`, `pnpm typecheck` and `pnpm test`, and
  state that a slice is done when all three pass.
- Say where local data is stored: `data/nezra.sqlite` in the repository root,
  created on first use, ignored by git, and movable with `NEZRA_DB_PATH`, as
  specified by the archived
  [add-sqlite-storage](../2026-12-28-add-sqlite-storage/proposal.md) change. Say
  how to start over by deleting the file.
- Fix the link to `AGENTS.md`: `<AGENTS.md>` becomes `[AGENTS.md](AGENTS.md)`.

Out of scope: contribution guidelines, deployment, troubleshooting beyond the
steps above, and any change to code, scripts or configuration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change only documents existing behavior from the
[local-web-app](../../../specs/local-web-app/spec.md) spec and the
add-sqlite-storage change, so it sets `skip_specs: true`.

## Impact

- `README.md` only. No code, dependency, script or configuration changes, and no
  new tests.
