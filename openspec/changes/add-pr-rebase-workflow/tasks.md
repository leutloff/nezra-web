# Tasks

## 1. Workflow

- [x] 1.1 Add `.github/workflows/rebase-open-prs.yml`. Verify with actionlint,
  and by running its script with a stub for `gh`, that a conflict only warns,
  that later pull requests are still rebased, and that any other error fails the
  run.
- [x] 1.2 Describe the automatic rebase in `AGENTS.md`. Verify that
  `pnpm lint:md` passes.

## 2. Completion gate

- [x] 2.1 Run `pnpm lint`, `pnpm typecheck`, `pnpm test` and
  `pnpm exec openspec validate --all --strict`. Verify that each exits zero.

## Workflow follow-up

- After the merge, check the first run in the Actions tab. The workflow only
  runs on `main`, so it cannot run before.
