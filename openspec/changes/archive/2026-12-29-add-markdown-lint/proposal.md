# Proposal

## Why

`AGENTS.md` requires that Markdown wraps at 80 characters and passes
markdownlint with its default rules. Nothing checks this, so violations go
unnoticed. The check belongs into the commands that already decide when a slice
is done.

## What Changes

- Add `markdownlint-cli2` as a development dependency and a script
  `pnpm lint:md` that checks every Markdown file of the project with the default
  rules, none disabled.
- Split `pnpm lint` into `lint:code` (ESLint, as today) and `lint:md`.
  `pnpm lint` runs both, so the existing quality gate covers Markdown.
- Rewrap the archived changes, so the check needs no exception for them. Their
  wording stays the same.
- Name `pnpm lint:md` in the Quality checks section of `README.md`.

Out of scope: an automatic formatter, a git hook, CI, and the OpenSpec skill
files in `.agents/skills/`, which the OpenSpec CLI generates and overwrites.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `local-web-app`: the quality checks also cover Markdown. A new requirement
  states what is checked and how violations are reported.

## Impact

- `package.json`, `pnpm-lock.yaml`, the new file `.markdownlint-cli2.jsonc`,
  `README.md` and 18 files in `openspec/changes/archive/`.
- One new development dependency. No application code changes.
- `pnpm lint` fails from now on when a Markdown file breaks a rule.
- Builds on the change `define-mvp-scope`, which sets the Markdown rule and
  rewraps the current documents. It has to be merged first.
