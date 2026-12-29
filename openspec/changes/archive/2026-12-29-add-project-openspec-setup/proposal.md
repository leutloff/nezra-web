# Proposal

## Why

`AGENTS.md` requires every change to go through OpenSpec, but a fresh clone has
neither the OpenSpec skills nor the language rule. Contributors depend on what
is installed in their own home folder. Tracked in Linear as NZR-3.

This record was written during review of the pull request, after the setup
itself was done.

## What Changes

- Add a shared context rule to `openspec/config.yaml`: all OpenSpec artifacts
  are written in English.
- Install the 7 core OpenSpec skills in the repository: files in
  `.agents/skills/`, symlinks in `.claude/skills/`.
- Set `skillsScope: project` in `openspec/config.yaml` so OpenSpec manages the
  skills in this repository.
- Stop ignoring `.claude/skills/` in `.gitignore`; everything else in `.claude/`
  stays ignored.

Out of scope: application code, the app scaffold (NZR-5, NZR-6), and skills for
tools other than Claude Code.

## Capabilities

### New Capabilities

None. This is a tooling change with no product behavior, so `.openspec.yaml`
sets `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- Affects the contributor workflow only: `openspec/config.yaml`, `.gitignore`,
  `.agents/skills/`, `.claude/skills/`.
- Contributors still need the OpenSpec CLI; the skills were generated with
  version 2.4.2.
- On Windows, Git needs symlink support enabled for `.claude/skills/` to work.
