# Tasks

Begin only after review and approval of the [proposal](proposal.md).

## 1. README

- [x] 1.1 Rewrite `README.md` with the sections from decision 1 of the
      [design](design.md): a one-sentence purpose; Prerequisites (git, pnpm with
      a link to its installation page, the pinned pnpm and Node versions and how
      to check them); Install (`git clone`, `cd`,
      `pnpm install --frozen-lockfile`); Run (`pnpm dev`, open
      `http://localhost:3000`); Quality checks (`pnpm lint`, `pnpm typecheck`,
      `pnpm test`, and that a slice is done when all three pass); Local data
      (`data/nezra.sqlite`, created on first use, ignored by git,
      `NEZRA_DB_PATH` to move it, delete the file to start over); Project docs
      (`[AGENTS.md](AGENTS.md)` and `openspec/`). Verify that every `pnpm`
      command named in the README is either a built-in pnpm command or a script
      in `package.json`, that the versions match `package.json`, and that the
      data path and variable name match the
      [local-storage spec](../2026-12-28-add-sqlite-storage/specs/local-storage/spec.md).

## 2. Completion gate

- [x] 2.1 Clone the branch into a new empty folder and follow the README word
      for word. `pnpm install --frozen-lockfile` exits zero,
      `pnpm exec node --version` reports v24.24.0, and `pnpm lint`,
      `pnpm typecheck` and `pnpm test` each exit zero. `pnpm dev` serves `/`
      with HTTP 200 and the Nezra heading. If the storage implementation has
      landed, `data/nezra.sqlite` exists afterwards; otherwise note in the pull
      request that this step is pending. Stop the server and confirm
      `git status --short` is empty, and that the `AGENTS.md` link renders as a
      link on GitHub.

## Workflow follow-up

- Archive the change only after the implementation pull request is reviewed and
  merged.
