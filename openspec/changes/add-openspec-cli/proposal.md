# Proposal

## Why

`AGENTS.md` requires every change to go through OpenSpec, and the skills in
`.agents/skills/` call its CLI, but the repository does not install it. Each
contributor and each agent in a fresh clone has to find and install a version on
their own.

## What Changes

- Add `@fission-ai/openspec` as a dev dependency, pinned to exactly 2.5.0.
- Regenerate the skills in `.agents/skills/`, which came from 2.4.2, with that
  version, so that CLI and skills match.
- Allow this one version in `pnpm-workspace.yaml` although it is less than a day
  old. pnpm otherwise refuses to install it until 2026-12-30, 04:27 UTC. The
  entry has no effect after that and can be removed.
- Say in `AGENTS.md` that the CLI runs as `pnpm exec openspec`, also where a
  skill says `openspec`. The skills are not edited by hand, because the CLI
  overwrites them.
- Describe the command in the README.

Out of scope: running `openspec validate` as part of `pnpm lint`.

## Capabilities

### New Capabilities

None. This is a tooling change with no product behavior, so `.openspec.yaml`
sets `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.agents/skills/`,
  `AGENTS.md` and `README.md`.
- Contributors no longer need a global OpenSpec installation. An existing one
  keeps working, but may have a different version.
- Independent of the Supabase changes, so it can be merged before, between or
  after them. Open branches that also add packages may get a conflict in
  `pnpm-lock.yaml`. To resolve it, check out the file from either side of the
  merge and run `pnpm install`, which adds the missing packages.
