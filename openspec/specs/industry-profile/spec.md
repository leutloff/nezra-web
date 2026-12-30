# industry-profile Specification

## Purpose

Provides industries such as care service, bakery or craft trades with typical
values that fill the Quick Check. Everyone can read them; only an admin changes
them.

## Requirements

### Requirement: Unique industry ID

Each industry SHALL receive a positive integer ID when it is added. No two
industries MAY share an ID, and an industry's ID MUST NOT change.

#### Scenario: Different IDs

- **GIVEN** the initial industries are stored
- **WHEN** a visitor's client reads them
- **THEN** all four have different IDs

#### Scenario: IDs survive a restart

- **GIVEN** the initial industries are stored
- **WHEN** the app is restarted
- **THEN** a visitor's client reads the industries with the same IDs as before
  the restart

#### Scenario: ID survives a new name

- **GIVEN** the industry "Bakery" is stored
- **WHEN** an admin changes its English name to "Bakeries"
- **THEN** the industry has the same ID as before

#### Scenario: Admin tries to change an ID

- **GIVEN** the industry "Bakery" is stored
- **WHEN** an admin tries to change its ID
- **THEN** the change is rejected with an error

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

### Requirement: Industry preset values

Each industry SHALL hold a German name, an English name, the start and end of
its typical tour, the kilometers per day and vehicle, the work days as days of
the week, the number of vehicles, a vehicle class, and the source of these
values.

#### Scenario: Read the bakery preset

- **GIVEN** the initial industries are stored
- **WHEN** a visitor's client reads the industry with the English name "Bakery"
- **THEN** it receives the German name "Bäckerei", a tour from 04:00 to 12:00,
  120 km, Monday to Saturday, 3 vehicles and the vehicle class `compact-van`
- **AND** it receives a source that is not empty

### Requirement: Optional second tour

An industry SHALL be able to hold a second tour per day with its own start and
end. The kilometers per day cover both tours of a vehicle together.

#### Scenario: Industry with two tours

- **GIVEN** the initial industries are stored
- **WHEN** a visitor's client reads the industry "Care service"
- **THEN** it receives a first tour from 06:00 to 10:00 and a second tour from
  16:00 to 20:00

#### Scenario: Industry with one tour

- **GIVEN** the initial industries are stored
- **WHEN** a visitor's client reads the industry "Bakery"
- **THEN** it receives no start and no end for a second tour

### Requirement: Initial industries

After the schema migrations have been applied to an empty database, the backend
SHALL contain exactly these industries, in this order: "Pflegedienst" / "Care
service", "Bäckerei" / "Bakery", "Metzgerei" / "Butcher" and "Handwerk" / "Craft
trades".

#### Scenario: Preset values after setup

- **GIVEN** an empty database
- **WHEN** all migrations are applied
- **THEN** the four industries hold these values:
  - "Care service": 06:00 to 10:00 and 16:00 to 20:00, 80 km, Monday to Sunday,
    5 vehicles, `small-car`
  - "Bakery": 04:00 to 12:00, 120 km, Monday to Saturday, 3 vehicles,
    `compact-van`
  - "Butcher": 06:00 to 14:00, 100 km, Monday to Saturday, 2 vehicles,
    `refrigerated-van`
  - "Craft trades": 07:00 to 17:00, 60 km, Monday to Friday, 6 vehicles,
    `large-van`

### Requirement: Reject invalid preset values

The backend MUST reject an industry, also from an admin, unless all values are
within the limits of the Quick Check: tour times in 5-minute steps, a start that
differs from its end, 1 to 1000 km, at least one work day and none twice, 1 to
50 vehicles, and one of the vehicle classes `small-car`, `compact-van`,
`large-van` and `refrigerated-van`. Names MUST have 1 to 100 characters without
surrounding spaces, and the source MUST NOT be empty.

#### Scenario: Value outside the limits

- **GIVEN** the industry "Bakery" is stored with 120 km per day
- **WHEN** an admin changes it to 0 km, to 51 vehicles, to a tour start of
  04:03, to no work day or to an unknown vehicle class
- **THEN** each change is rejected with an error
- **AND** the stored industry is unchanged

### Requirement: Reject conflicting tours

The backend MUST reject a second tour that has only a start or only an end, or
that does not leave a break before and after the first tour. Tours MAY cross
midnight.

#### Scenario: Overlapping tours

- **GIVEN** an industry with a first tour from 06:00 to 10:00
- **WHEN** an admin sets a second tour from 09:00 to 12:00, or from 16:00 to
  07:00
- **THEN** each change is rejected with an error

#### Scenario: Incomplete second tour

- **GIVEN** an industry with one tour
- **WHEN** an admin sets a start for the second tour but no end
- **THEN** the change is rejected with an error

#### Scenario: Second tour across midnight

- **GIVEN** an industry with a first tour from 06:00 to 10:00
- **WHEN** an admin sets a second tour from 22:00 to 02:00
- **THEN** the change is stored

### Requirement: Unique industry names

The backend MUST reject an industry whose German name or English name another
industry already has. Names that differ only in upper and lower case count as
the same name.

#### Scenario: Same German name in capitals

- **GIVEN** the industry "Bäckerei" / "Bakery" is stored
- **WHEN** an admin adds an industry named "BÄCKEREI" / "Pastry shop"
- **THEN** the industry is rejected with an error

#### Scenario: Same English name

- **GIVEN** the industry "Bäckerei" / "Bakery" is stored
- **WHEN** an admin adds an industry named "Konditorei" / "bakery"
- **THEN** the industry is rejected with an error

### Requirement: Only an admin changes industries

Everyone SHALL be able to read all industries without signing in. The backend
MUST refuse every attempt of a visitor to add, change or delete an industry,
whether signed in or not. An admin is someone with access to the backend's
administration; the app itself offers no way to change industries.

#### Scenario: Visitor reads the industries

- **GIVEN** the initial industries are stored
- **WHEN** a visitor's client that is not signed in reads the industries
- **THEN** it receives all four

#### Scenario: Visitor tries to change industries

- **GIVEN** the initial industries are stored
- **WHEN** a visitor's client that is not signed in tries to add, to change and
  to delete an industry directly in the backend
- **THEN** each attempt fails with a permission error
- **AND** the stored industries are unchanged

#### Scenario: Signed-in visitor tries to change industries

- **GIVEN** the initial industries are stored
- **WHEN** a signed-in visitor's client tries to add, to change and to delete an
  industry directly in the backend
- **THEN** each attempt fails with a permission error
- **AND** the stored industries are unchanged

#### Scenario: Admin changes an industry

- **GIVEN** the start page shows the industry "Bakery"
- **WHEN** an admin changes its English name to "Bakeries" in the backend's
  administration and a visitor reloads the page
- **THEN** the page shows "Bakeries" without a new deployment of the app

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
