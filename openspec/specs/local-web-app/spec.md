# local-web-app Specification

## Purpose

Developers can install and verify Nezra from a fresh checkout and open a start
page with the Nezra look.

## Requirements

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

### Requirement: Site icons

Every page SHALL link the Nezra favicon in ICO, SVG and 16 and 32 pixel PNG
formats, and the Apple touch icon, from the existing files under `/icon/`.

#### Scenario: Favicon in the browser tab

- **GIVEN** the development server is running
- **WHEN** a visitor opens `/`
- **THEN** the browser tab shows the Nezra favicon
- **AND** the document head links `/icon/favicon.ico`, `/icon/favicon.svg`,
  `/icon/favicon-16x16.png` and `/icon/favicon-32x32.png`
- **AND** each linked file responds with HTTP 200

#### Scenario: Apple touch icon

- **GIVEN** the development server is running
- **WHEN** a visitor opens `/`
- **THEN** the document head links `/icon/apple-touch-icon.png` as the Apple
  touch icon
- **AND** the file responds with HTTP 200

#### Scenario: Detect a missing icon link

- **GIVEN** the app's metadata no longer declares one of the icon links above
- **WHEN** a developer runs `pnpm test`
- **THEN** the icon test fails and the command exits with a nonzero status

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
