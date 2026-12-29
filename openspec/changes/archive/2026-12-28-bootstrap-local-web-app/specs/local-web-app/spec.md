# Spec Delta

## Purpose

Developers can install and verify Nezra from a fresh checkout, then open a local
start page that explains how Nezra helps small fleet owners.

## ADDED Requirements

### Requirement: Reproducible local installation

The project SHALL support a frozen install from a fresh checkout using the exact
Node 24 and pnpm versions pinned in the repository.

#### Scenario: Install from the committed lockfile

- **GIVEN** a fresh checkout with the pinned tools active and access to the
  package registry
- **WHEN** a developer runs `pnpm install --frozen-lockfile` at the repository
  root
- **THEN** the command exits with status zero
- **AND** the package manifest and lockfile remain unchanged

### Requirement: Local start page

The app SHALL serve a start page at `/` that identifies Nezra and explains its
purpose without requiring database setup.

#### Scenario: Open the local app

- **GIVEN** a successful installation with no database configured
- **WHEN** a developer runs `pnpm dev` and opens `/` at the reported local
  address in a browser
- **THEN** the page responds with HTTP 200
- **AND** the visitor sees a level-one heading named "Nezra"
- **AND** a short explanation tells small fleet owners that Nezra helps them
  plan electric vehicle charging

### Requirement: Independent quality checks

The project SHALL provide non-interactive `pnpm lint`, `pnpm typecheck` and
`pnpm test` commands. Each MUST exit with status zero on success and a nonzero
status on failure, without requiring a development server.

#### Scenario: Check a clean installation

- **GIVEN** a freshly installed, unmodified checkout before the first server
  start
- **WHEN** a developer runs `pnpm lint`, `pnpm typecheck` and `pnpm test`
  individually
- **THEN** each command finishes with status zero
- **AND** the test run reports a passing test for the start page heading and
  explanation

#### Scenario: Detect a lint violation

- **GIVEN** an application source file violates an enabled error-level lint rule
- **WHEN** a developer runs `pnpm lint`
- **THEN** the command identifies the violation and exits with a nonzero status

#### Scenario: Detect a strict type error

- **GIVEN** an application source file assigns `null` to a value declared as
  `string`
- **WHEN** a developer runs `pnpm typecheck`
- **THEN** the command reports the incompatible assignment and exits with a
  nonzero status

#### Scenario: Detect a start page regression

- **GIVEN** the start page no longer renders the required heading or explanation
- **WHEN** a developer runs `pnpm test`
- **THEN** the start page test fails and the command exits with a nonzero status
