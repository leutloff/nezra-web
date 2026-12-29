# Tasks

Begin only after review and approval of the [proposal](proposal.md), and after
`define-mvp-scope` is merged or as a branch on top of it.

## 1. Rewrap the archive

- [x] 1.1 Rewrap the Markdown files in `openspec/changes/archive/` at 80
      characters and fix the four remaining long lines and the placeholder in
      the archived `industry-profile` spec. Verify with a comparison that
      ignores whitespace that nothing else changed.

## 2. Markdown check

- [x] 2.1 Add `markdownlint-cli2` to the development dependencies and
      `.markdownlint-cli2.jsonc` as described in decision 3 of the
      [design](design.md). Verify that `pnpm install --frozen-lockfile` succeeds
      and that the configuration contains no rule settings.
- [x] 2.2 Add the scripts `lint:code` and `lint:md`, and let `lint` run both.
      Verify that `pnpm lint:md` and `pnpm lint` exit with status zero.
- [x] 2.3 Add tests for the scenarios of the
      [spec delta](specs/local-web-app/spec.md): clean checkout, long line,
      disabled rule, violation through `pnpm lint`, and ignored folders. Verify
      that they pass, and that the long-line test fails when MD013 is switched
      off.
- [x] 2.4 Name `pnpm lint:md` in the Quality checks section of `README.md`.
      Verify that the section still says when a slice is done.

## 3. Completion gate

- [x] 3.1 Run `pnpm lint`, `pnpm typecheck` and `pnpm test` on a fresh clone and
      verify that each exits with status zero. Run
      `openspec validate add-markdown-lint --strict` and verify that it passes.

## Workflow follow-up

- Archive the change after its pull request is reviewed and merged.
