# Proposal

## Why

`AGENTS.md` requires every change to go through OpenSpec, and the skills in
`.agents/skills/` call its CLI, but the repository does not install it. Each
contributor and each agent in a fresh clone has to find and install a version on
their own.

## What Changes

- Add `@fission-ai/openspec` as a dev dependency, pinned to exactly 2.4.2, the
  version that generated the skills.
- Say in `AGENTS.md` that the CLI runs as `pnpm exec openspec`, also where a
  skill says `openspec`. The skills stay unchanged, because the CLI generates
  and overwrites them.
- Add a session start hook in `.claude/settings.json` that puts the project's
  `node_modules/.bin` first on the `PATH` of Claude Code sessions. The commands
  in the skills, which call plain `openspec`, then use the pinned version.
- Describe the command in the README.

Out of scope: an upgrade to a newer OpenSpec version, which also has to
regenerate the skills, and running `openspec validate` as part of `pnpm lint`.

## Capabilities

### New Capabilities

None. This is a tooling change with no product behavior, so `.openspec.yaml`
sets `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- `package.json`, `pnpm-lock.yaml`, `AGENTS.md`, `README.md`, `.gitignore` and
  the new `.claude/settings.json`.
- In Claude Code sessions, plain `node` and other tools in `node_modules/.bin`
  also resolve to the versions this project pins. Other agents and terminals
  are not affected and use `pnpm exec openspec`.
- Contributors no longer need a global OpenSpec installation. An existing one
  keeps working, but may have a different version.
- Independent of the Supabase changes, so it can be merged before, between or
  after them. Open branches that also add packages may get a conflict in
  `pnpm-lock.yaml`. To resolve it, check out the file from either side of the
  merge and run `pnpm install`, which adds the missing packages.
