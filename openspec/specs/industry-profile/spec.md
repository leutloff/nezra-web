# industry-profile Specification

## Purpose

Lets a fleet owner record industries such as care service, bakery or craftsmen,
each identified by a unique ID. Later changes attach each industry's typical
fleet usage, such as shift plans, to these records.

## Requirements

### Requirement: Add an industry

The start page SHALL offer a form with a text field labelled "Industry name" and
an "Add industry" button. Adding stores a new industry with the entered name,
after trimming surrounding whitespace, and keeps all existing industries. After
a successful add, the field is empty again.

#### Scenario: Add the first industry

- **GIVEN** no industry is stored
- **WHEN** the visitor enters " Care service " in "Industry name" and selects
  "Add industry"
- **THEN** one industry named "Care service" is stored
- **AND** the "Industry name" field is empty

#### Scenario: Add another industry

- **GIVEN** an industry named "Care service" is stored
- **WHEN** the visitor adds "Bakery"
- **THEN** two industries are stored, "Care service" and "Bakery"

### Requirement: Unique industry ID

Each industry SHALL receive a positive integer ID when it is added. No two
industries MAY share an ID, and an industry's ID MUST NOT change.

#### Scenario: Different IDs

- **GIVEN** an industry named "Care service" is stored
- **WHEN** the visitor adds "Craftsmen"
- **THEN** "Care service" and "Craftsmen" have different IDs

#### Scenario: IDs survive a restart

- **GIVEN** industries "Care service" and "Bakery" are stored
- **WHEN** the app is restarted with the same database file
- **THEN** both industries are listed with the same IDs as before the restart

### Requirement: Reject an invalid industry name

The app MUST reject an industry name that is empty after trimming or longer than
100 characters, add no industry, and tell the visitor why.

#### Scenario: Empty name

- **GIVEN** an industry named "Bakery" is stored
- **WHEN** the visitor adds a name consisting only of spaces
- **THEN** the page shows the message "Enter an industry name."
- **AND** "Bakery" is still the only stored industry

#### Scenario: Name too long

- **GIVEN** no industry is stored
- **WHEN** the visitor adds a name of 101 characters
- **THEN** the page shows the message "Use at most 100 characters."
- **AND** no industry is stored

### Requirement: Reject a duplicate industry

The app MUST reject an industry whose name matches a stored industry's name
after trimming, Unicode NFC normalization and Unicode full case folding. Case
variants in any script therefore count as duplicates, such as "ß", "ẞ" and "SS",
or "Σ", "σ" and "ς". It MUST add no industry, keep the stored one unchanged, and
show the message "This industry already exists."

#### Scenario: Same name

- **GIVEN** an industry named "Craftsmen" is stored
- **WHEN** the visitor adds "Craftsmen"
- **THEN** the page shows the message "This industry already exists."
- **AND** "Craftsmen" is still the only stored industry

#### Scenario: Different casing and surrounding spaces

- **GIVEN** an industry named "Bakery" is stored
- **WHEN** the visitor adds " BAKERY "
- **THEN** the page shows the message "This industry already exists."
- **AND** the stored industry is still named "Bakery"

#### Scenario: Casing of letters outside A–Z

- **GIVEN** an industry named "Bäckerei" is stored
- **WHEN** the visitor adds "BÄCKEREI"
- **THEN** the page shows the message "This industry already exists."

#### Scenario: Case variants that change length

- **GIVEN** an industry named "Straßenbau" is stored
- **WHEN** the visitor adds "STRASSENBAU"
- **THEN** the page shows the message "This industry already exists."

#### Scenario: Capital sharp s

- **GIVEN** an industry named "Straßenbau" is stored
- **WHEN** the visitor adds "STRAẞENBAU", written with the capital "ẞ"
- **THEN** the page shows the message "This industry already exists."

#### Scenario: Greek final sigma

- **GIVEN** an industry named "ΤΕΧΝΙΤΕΣ" is stored
- **WHEN** the visitor adds "τεχνιτεσ"
- **THEN** the page shows the message "This industry already exists."

#### Scenario: Same letter in a different Unicode encoding

- **GIVEN** an industry named "Bäckerei" is stored, with "ä" as one precomposed
  character
- **WHEN** the visitor adds "Bäckerei" with "ä" written as "a" followed by a
  combining diaeresis
- **THEN** the page shows the message "This industry already exists."

### Requirement: List the industries

The start page SHALL list all stored industries in the order they were added,
each shown as `<name> (ID <id>)`. When no industry is stored, the page MUST show
"No industries saved yet." instead of the list.

#### Scenario: Industries stored

- **GIVEN** "Care service" was added with ID 1, then "Bakery" with ID 2 and
  "Craftsmen" with ID 3
- **WHEN** the visitor opens `/`
- **THEN** the page lists "Care service (ID 1)", "Bakery (ID 2)" and "Craftsmen
  (ID 3)" in that order

#### Scenario: No industry stored

- **GIVEN** no industry is stored
- **WHEN** the visitor opens `/`
- **THEN** the page shows "No industries saved yet."
