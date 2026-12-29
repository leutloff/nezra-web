# local-web-app Specification

## Purpose

Developers can install and verify Nezra from a fresh checkout, then open a local
start page that explains how Nezra helps small fleet owners.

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

### Requirement: Nezra typography

The app SHALL render headings in Bricolage Grotesque and body text in Lato. The
app MUST serve both fonts itself, so they display without access to external
font hosts.

#### Scenario: Fonts on the start page

- **GIVEN** a successful installation
- **WHEN** a visitor opens `/`
- **THEN** the subheading's computed font is Bricolage Grotesque
- **AND** the explanation's computed font is Lato

#### Scenario: Fonts without external hosts

- **GIVEN** the development server is running
- **WHEN** a visitor opens `/` and the browser loads the page's fonts
- **THEN** every font file comes from the app's own origin
- **AND** no request goes to an external font host

### Requirement: Nezra base color

The app SHALL define the teal `#2E6B70` once as its named base color, and
headings MUST use it as their text color.

#### Scenario: Teal headings

- **GIVEN** a successful installation
- **WHEN** a visitor opens `/`
- **THEN** the subheading's computed text color is `rgb(46, 107, 112)`

#### Scenario: One definition of the base color

- **GIVEN** the app's stylesheets
- **WHEN** a developer searches them for `#2E6B70`, ignoring case
- **THEN** the color is declared exactly once, as a named custom property
- **AND** the heading rule refers to that property

### Requirement: Nezra wordmark heading

The start page's level-one heading SHALL show the Nezra wordmark image with the
text alternative "Nezra", followed by a visible subheading "Plan charging for
your small fleet".

#### Scenario: Wordmark as the heading

- **GIVEN** a successful installation
- **WHEN** a visitor opens `/`
- **THEN** the level-one heading displays the Nezra wordmark image
- **AND** the heading's accessible name is "Nezra"
- **AND** a level-two heading "Plan charging for your small fleet" follows it

#### Scenario: Detect a missing wordmark

- **GIVEN** the start page heading no longer contains the wordmark image or its
  text alternative
- **WHEN** a developer runs `pnpm test`
- **THEN** a start page test fails and the command exits with a nonzero status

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
