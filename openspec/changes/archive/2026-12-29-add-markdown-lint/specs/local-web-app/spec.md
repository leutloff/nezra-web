# Spec Delta

## ADDED Requirements

### Requirement: Markdown check

The project SHALL provide a non-interactive `pnpm lint:md` command that checks
all Markdown files of the project against the default markdownlint rules, with
no rule disabled. `pnpm lint` MUST include this check. Installed packages and
generated skill files are not part of the project's Markdown.

#### Scenario: Check a clean checkout

- **GIVEN** a freshly installed, unmodified checkout
- **WHEN** a developer runs `pnpm lint:md`
- **THEN** the command reports no issue and exits with status zero

#### Scenario: Detect a line that is too long

- **GIVEN** a spec file in `openspec/specs/` contains a sentence on a single
  line of more than 80 characters
- **WHEN** a developer runs `pnpm lint:md`
- **THEN** the command names the file, the line and the rule MD013
- **AND** it exits with a nonzero status

#### Scenario: Refuse to disable a rule inside a file

- **GIVEN** a Markdown file contains a comment that disables a rule and a line
  that breaks this rule
- **WHEN** a developer runs `pnpm lint:md`
- **THEN** the command reports the violation and exits with a nonzero status

#### Scenario: Detect a Markdown violation through the lint command

- **GIVEN** a Markdown file violates a default markdownlint rule and all
  application source files are clean
- **WHEN** a developer runs `pnpm lint`
- **THEN** the command identifies the violation and exits with a nonzero status

#### Scenario: Ignore Markdown that is not part of the project

- **GIVEN** Markdown files that violate rules exist in `node_modules/`,
  `.agents/skills/` and `.claude/`
- **WHEN** a developer runs `pnpm lint:md`
- **THEN** the command does not report these files
