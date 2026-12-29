# Tasks

## 1. OpenSpec CLI

- [x] 1.1 Add `@fission-ai/openspec` 2.4.2 as an exact dev dependency. Verify
  that `pnpm exec openspec --version` prints 2.4.2 and that the lockfile diff
  upgrades no other package.
- [x] 1.2 Say in `AGENTS.md` and `README.md` to run the CLI as
  `pnpm exec openspec`. Verify that the documented commands work as written and
  that `pnpm lint:md` passes.
- [x] 1.3 Add the session start hook to `.claude/settings.json` and exclude the
  file from the ignore rules. Verify that Claude Code runs the hook at session
  start, that `openspec --version` prints 2.4.2 with the resulting `PATH`, also
  when the project path contains quotes, `$` or backticks, and that
  `.claude/settings.local.json` is still ignored.

## 2. Completion gate

- [x] 2.1 In a fresh clone of the branch, run `pnpm install --frozen-lockfile`,
  `pnpm lint`, `pnpm typecheck`, `pnpm test` and
  `pnpm exec openspec validate --all --strict`. Verify that each exits zero and
  that `git status --short` is empty.

## Workflow follow-up

- Archive the change after the pull request is reviewed and merged.
