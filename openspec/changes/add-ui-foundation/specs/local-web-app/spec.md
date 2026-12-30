# Spec Delta

## MODIFIED Requirements

### Requirement: Local start page

The app SHALL serve a start page at `/` that identifies Nezra and names the
question it answers for owners of small fleets, without requiring database
setup.

#### Scenario: Open the local app

- **GIVEN** a successful installation with no database configured
- **WHEN** a developer runs `pnpm dev` and opens `/` at the reported local
  address in a browser
- **THEN** the page responds with HTTP 200
- **AND** the visitor sees the Nezra wordmark
- **AND** the visitor sees a level-one heading "Ist Ihre Flotte am nächsten Tag
  startklar?"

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
- **AND** the test run reports a passing test for the start page wordmark and
  title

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

- **GIVEN** the start page no longer renders the required wordmark or title
- **WHEN** a developer runs `pnpm test`
- **THEN** the start page test fails and the command exits with a nonzero status

### Requirement: Nezra typography

The app SHALL render headings in Bricolage Grotesque and body text in Lato. The
app MUST serve both fonts itself, so they display without access to external
font hosts.

#### Scenario: Fonts on the start page

- **GIVEN** a successful installation
- **WHEN** a visitor opens `/`
- **THEN** the title's computed font is Bricolage Grotesque
- **AND** the computed font of the text below the header is Lato

#### Scenario: Fonts without external hosts

- **GIVEN** the development server is running
- **WHEN** a visitor opens `/` and the browser loads the page's fonts
- **THEN** every font file comes from the app's own origin
- **AND** no request goes to an external font host

### Requirement: Nezra base color

The app SHALL define the teal `#2E6B70` once as its named base color. Headings
MUST use it as their text color, and primary controls MUST use it as their main
color.

#### Scenario: Teal headings

- **GIVEN** a successful installation
- **WHEN** a visitor opens `/`
- **THEN** the title's computed text color is `rgb(46, 107, 112)`

#### Scenario: Teal controls

- **GIVEN** a successful installation
- **WHEN** a visitor opens `/`
- **THEN** the computed background color of the current language in the switch is
  `rgb(46, 107, 112)`

#### Scenario: One definition of the base color

- **GIVEN** the app's stylesheets
- **WHEN** a developer searches them for `#2E6B70`, ignoring case
- **THEN** the color is declared exactly once, as a named custom property
- **AND** the heading rule refers to that property

## REMOVED Requirements

### Requirement: Nezra wordmark heading

**Reason**: The title is now the level-one heading and the wordmark an image
beside it. The subheading "Plan charging for your small fleet" is gone.

**Migration**: The requirement "Page header" replaces it, including the check
that detects a missing wordmark.

## ADDED Requirements

### Requirement: Page header

The start page SHALL begin with a header that shows the Nezra wordmark image
with the text alternative "Nezra", the page title as the only level-one heading,
and the language switch. The title is "Ist Ihre Flotte am nächsten Tag
startklar?" in German and "Is your fleet ready to roll tomorrow?" in English.

#### Scenario: Header in German

- **GIVEN** a successful installation
- **WHEN** a visitor opens `/` for the first time
- **THEN** the header shows the Nezra wordmark with the text alternative "Nezra"
- **AND** the level-one heading is "Ist Ihre Flotte am nächsten Tag startklar?"
- **AND** the header offers the languages "DE" and "EN"

#### Scenario: Title in English

- **GIVEN** the start page is in German
- **WHEN** the visitor switches to English
- **THEN** the level-one heading is "Is your fleet ready to roll tomorrow?"

#### Scenario: Detect a missing wordmark

- **GIVEN** the header no longer contains the wordmark image or its text
  alternative
- **WHEN** a developer runs `pnpm test`
- **THEN** a start page test fails and the command exits with a nonzero status
