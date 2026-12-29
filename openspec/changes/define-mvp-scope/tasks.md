# Tasks

Begin only after review and approval of the [proposal](proposal.md) and the scope content in the [design](design.md).

## 1. Scope document

- [x] 1.1 Create `docs/mvp-scope.md` from "Content of the scope document" in the [design](design.md), with the sections Goal, Frontend, Input limits, Backend logic, Data model, Postponed and Decisions. Add which source wins (decision 3), the pinned link to the business logic spec with the note that it needs access (decision 2), that SQLite and the open industry form stay until their issues are done, and that a change departing from the scope updates it in the same slice. Verify against [NZR-14](https://linear.app/christian-brandt/issue/NZR-14) that every "To do" bullet has a matching entry, and that no text is copied from `nezra-proto`.
- [x] 1.2 Add one line to the Product section of `AGENTS.md` that links `docs/mvp-scope.md` and says to read it before planning a Quick Check change. Verify that `git diff AGENTS.md` shows only this line and that the link target exists.
- [x] 1.3 Add one line to `context` in `openspec/config.yaml` that says to read `docs/mvp-scope.md` before planning a Quick Check change. Verify that `openspec instructions create --json` and `openspec instructions proposal --change define-mvp-scope --json` return it, and that no other setting changed.

## 2. Completion gate

- [x] 2.1 Run `markdownlint-cli2` on `docs/mvp-scope.md` and `AGENTS.md` with line length (MD013) turned off, since the repository does not wrap lines, and verify that it reports no issue. Verify that all relative links in both files resolve.
- [x] 2.2 Run `pnpm lint`, `pnpm typecheck` and `pnpm test` and verify that each exits with status zero. Run `openspec validate define-mvp-scope --strict` and verify that it passes. Verify that the branch changes no file outside `docs/`, `AGENTS.md` and `openspec/`.

## Workflow follow-up

- Archive the change after the implementation pull request is reviewed and merged. NZR-14 is done only then.
