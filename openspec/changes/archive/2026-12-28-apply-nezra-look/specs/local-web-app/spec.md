# Spec Delta

## ADDED Requirements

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
