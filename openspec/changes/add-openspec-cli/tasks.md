# Tasks

## 1. OpenSpec CLI

- [x] 1.1 Add `@fission-ai/openspec` 2.5.0 as an exact dev dependency. Verify
  that `pnpm exec openspec --version` prints 2.5.0 and that the lockfile diff
  upgrades no other package.
- [x] 1.2 Regenerate the skills with `pnpm exec openspec update`. Verify that
  `pnpm exec openspec update --dry-run` reports no changes and that all 7
  symlinks in `.claude/skills/` resolve to a `SKILL.md`.
- [x] 1.3 Say in `AGENTS.md` and `README.md` to run the CLI as
  `pnpm exec openspec`. Verify that the documented commands work as written and
  that `pnpm lint:md` passes.

## 2. Completion gate

- [x] 2.1 In a fresh clone of the branch, run `pnpm install --frozen-lockfile`,
  `pnpm lint`, `pnpm typecheck`, `pnpm test` and
  `pnpm exec openspec validate --all --strict`. Verify that each exits zero and
  that `git status --short` is empty.

## Workflow follow-up

- Archive the change after the pull request is reviewed and merged.
