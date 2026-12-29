# Tasks

## 1. Scope document

- [x] 1.1 Create `docs/mvp-scope.md` with the sections Goal, Frontend, Backend
      logic, Data model, Rules, Postponed and References, following decisions 2
      to 5 of the [design](design.md). Verify that it covers frontend elements,
      backend logic, data model, postponed features and the four decisions from
      [NZR-14](https://linear.app/christian-brandt/issue/NZR-14), that English
      is part of the MVP, and that it does not compare sources.
- [x] 1.2 Add one line to the Product section of `AGENTS.md` that links
      `docs/mvp-scope.md` and says to read it before planning a Quick Check
      change. Verify that the link target exists.
- [x] 1.3 Add one line to `context` in `openspec/config.yaml` that says to read
      `docs/mvp-scope.md` before planning a Quick Check change. Verify that
      `openspec instructions create --json` returns it and that no other setting
      changed.
- [x] 1.4 Add the Markdown rule from decision 7 of the [design](design.md) to
      `AGENTS.md` and to `context` in `openspec/config.yaml`, and rewrap
      `AGENTS.md`, `README.md` and `openspec/specs/`. Verify that
      `openspec show` returns the same requirements and scenarios as before,
      apart from line breaks and the code marks around the list format in
      `industry-profile`.

## 2. Completion gate

- [x] 2.1 Run `markdownlint-cli2` with its default rules on `AGENTS.md`,
      `README.md`, `docs/`, `openspec/specs/` and this change, and verify that
      it reports no issue. Verify that all relative links resolve and that the
      linked files exist on `main` in `nezra-proto`.
- [x] 2.2 Run `pnpm lint`, `pnpm typecheck` and `pnpm test` and verify that each
      exits with status zero. Run `openspec validate define-mvp-scope --strict`
      and verify that it passes. Verify that the branch changes no file outside
      `docs/`, `AGENTS.md`, `README.md` and `openspec/`.

## Workflow follow-up

- Archive the change after the pull request is reviewed and merged. NZR-14 is
  done only then.
