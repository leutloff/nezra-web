# Design

## Context

See the [proposal](proposal.md) for the motivation. `pnpm lint` runs ESLint
only. A dry run of `markdownlint-cli2` 0.25.0 with the configuration below found
27 project files. All 184 issues are in the 18 archived files, nearly all of
them long lines.

## Goals / Non-Goals

**Goals:** One command finds every Markdown violation, and the existing gate
"lint, typecheck and tests pass" includes it.

**Non-Goals:** Fixing violations automatically. Authors wrap their lines, or use
a formatter of their choice.

## Decisions

1. **Use `markdownlint-cli2`, pinned like the other development tools.** It is
   the command line tool from the author of markdownlint and needs Node 22 or
   later, which the pinned Node 24 meets. Prettier could wrap lines, but it does
   not check the markdownlint rules.
2. **`pnpm lint` runs `lint:code` and `lint:md`.** A separate command outside
   `pnpm lint` would add a fourth step to the gate that is easy to forget. The
   two sub-scripts still allow running only one of them.
3. **The configuration selects files and changes no rule.**
   `.markdownlint-cli2.jsonc` sets only `globs` (`**/*.md`), `gitignore: true`,
   `ignores` for `.agents/skills/` and `.claude/`, and `noInlineConfig: true`,
   so a comment in a file cannot disable a rule either. The skill files are
   generated and `openspec update` overwrites them. `.claude/` holds links to
   these skills and checkouts of other branches, which ESLint ignores too.
4. **Rewrap the archive instead of ignoring it.** Every finished change moves
   there, so an exception would grow with each one. This replaces the part of
   decision 7 in `define-mvp-scope` that leaves the archive as it is. Only line
   breaks change, plus the few places where wrapping alone does not help: four
   long code lines or commands and one placeholder that reads as HTML.
5. **Tests run the real command.** A Vitest file checks the script wiring in
   `package.json`, that the configuration disables no rule, and runs the command
   with the real configuration in a temporary project. This covers the spec
   scenarios without touching project files.

## Risks / Trade-offs

- [A new version of markdownlint adds default rules, so an update can fail the
  check] → The lockfile pins the version; an update fixes new violations in the
  same change.
- [Proposals on open branches still have long lines] → They fail `pnpm lint`
  after merging `main` and are rewrapped there.
- [Rewrapping changes the wording of an archived record by accident] → A
  comparison that ignores whitespace shows every remaining difference.
