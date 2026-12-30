# Spec Delta

## MODIFIED Requirements

### Requirement: List the industries

The start page SHALL offer all stored industries as a choice in the order they
were added, each shown by its name in the chosen language. When no industry is
stored, the page MUST show "Noch keine Branchen vorhanden." in German or "No
industries available yet." in English instead of the choice.

#### Scenario: Industries stored

- **GIVEN** the initial industries are stored
- **WHEN** the visitor opens `/` for the first time
- **THEN** the page offers "Pflegedienst", "Bäckerei", "Metzgerei" and
  "Handwerk" in that order
- **AND** the page offers no form to add an industry

#### Scenario: Industries in English

- **GIVEN** the page offers the initial industries in German
- **WHEN** the visitor switches to English
- **THEN** the page offers "Care service", "Bakery", "Butcher" and "Craft
  trades" in that order

#### Scenario: No industry stored

- **GIVEN** no industry is stored
- **WHEN** the visitor opens `/` for the first time
- **THEN** the page shows "Noch keine Branchen vorhanden."

### Requirement: Industries not available

When the industries cannot be loaded, the start page SHALL still respond with
HTTP 200 within 10 seconds and show its header, and in place of the choice "Die
Branchen konnten nicht geladen werden. Bitte versuchen Sie es später noch
einmal." in German or "The industries could not be loaded. Please try again
later." in English. The page MUST NOT reveal the cause; the server log MUST
state it.

#### Scenario: Backend not configured

- **GIVEN** the app has no backend configuration
- **WHEN** a visitor opens `/`
- **THEN** the page responds with HTTP 200 and shows the message
- **AND** the server log names the missing variable

#### Scenario: Backend does not answer

- **GIVEN** the configured backend accepts connections but never answers
- **WHEN** a visitor opens `/`
- **THEN** the page shows the message within 10 seconds

#### Scenario: Message in English

- **GIVEN** the page shows the message in German
- **WHEN** the visitor switches to English
- **THEN** the page shows "The industries could not be loaded. Please try again
  later."

## ADDED Requirements

### Requirement: Try loading the industries again

When the industries could not be loaded, the start page SHALL offer a button
that loads them again without loading the page again. Values the visitor entered
in the meantime MUST stay.

#### Scenario: Untouched form

- **GIVEN** the industries could not be loaded and the visitor entered nothing
- **WHEN** the backend is available again and the visitor tries again
- **THEN** the page offers the industries
- **AND** the first one is chosen and fills the form

#### Scenario: Values entered meanwhile

- **GIVEN** the industries could not be loaded and the visitor entered 80 km per
  day
- **WHEN** the backend is available again and the visitor tries again
- **THEN** the page offers the industries and none is chosen
- **AND** the form still shows 80 km per day

#### Scenario: Still not available

- **GIVEN** the industries could not be loaded
- **WHEN** the visitor tries again and the backend is still not available
- **THEN** the page still shows the message and the button
