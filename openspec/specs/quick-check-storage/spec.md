# quick-check-storage Specification

## Purpose

Keeps the quick checks of a visitor, meaning the values entered and the
resulting decision, without registration, so the visitor can come back to them
while nobody else can see or change them.

## Requirements

### Requirement: Anonymous visitor identity

The app SHALL recognize a visitor by an anonymous identity kept in the visitor's
browser, without login, name or email address. The identity MUST be created only
when the visitor saves a check for the first time, and later saves in the same
browser MUST reuse it until the visitor deletes their data.

#### Scenario: First save

- **GIVEN** a browser without a visitor identity
- **WHEN** the visitor saves a check
- **THEN** an anonymous identity without name and email address is created
- **AND** the check belongs to that identity

#### Scenario: Later save

- **GIVEN** a visitor who has saved a check
- **WHEN** the same browser saves another check
- **THEN** both checks belong to the same identity

#### Scenario: Reading without an identity

- **GIVEN** a browser without a visitor identity
- **WHEN** the latest check is read
- **THEN** the answer is that no check exists
- **AND** no identity is created

#### Scenario: Save after deleting everything

- **GIVEN** a visitor who has deleted their data
- **WHEN** the same browser saves a check
- **THEN** a new identity is created and the check belongs to it

### Requirement: Create a quick check

The app SHALL store a new check with its owner, industry if there is one, start
and end of one or two tours, kilometers per day, selected weekdays, number of
vehicles, vehicle class, consumption, decision, reasons, total power, version and
values of the constants, and the times of creation and last change. It MUST
return the stored check with its ID.

#### Scenario: Store a check

- **GIVEN** a visitor and a stored industry "Bakery"
- **WHEN** the visitor saves a check for "Bakery" with a tour from 08:00 to
  18:00, 180 km per day, Monday to Friday, 2 vehicles of the class `compact-van`
  and 20 kWh/100 km
- **THEN** one check with exactly these inputs and no second tour is stored for
  this visitor
- **AND** its decision is GO with no reasons and a total power of about 7.39 kW
- **AND** it names the version of the constants used and their values: a grid
  limit of 44 kW, 11 kW per vehicle, a base load of 4 kW and an efficiency of
  90 %

#### Scenario: Store a check with two tours

- **GIVEN** a visitor and a stored industry "Care service"
- **WHEN** the visitor saves a check for "Care service" with tours from 06:00 to
  10:00 and from 16:00 to 20:00, 80 km per day, Monday to Sunday, 5 vehicles of
  the class `small-car` and 16 kWh/100 km
- **THEN** reading the check returns both tours in this order and all other
  inputs unchanged
- **AND** its decision is GO with no reasons and a total power of about 8.44 kW

#### Scenario: Second tour across midnight

- **GIVEN** a visitor without checks
- **WHEN** the visitor saves a check with tours from 06:00 to 10:00 and from
  22:00 to 02:00
- **THEN** the check is stored with both tours

### Requirement: Result calculated on the server

When a check is created or updated through the app, the server SHALL calculate
decision, reasons and total power from the submitted inputs with the current
constants, and store them together with the inputs and the values of these
constants in one step. It MUST ignore any result or constant sent by the browser.

#### Scenario: Browser sends a different result

- **GIVEN** inputs whose calculated decision is NO-GO because the grid limit is
  exceeded
- **WHEN** a request to save them also contains the decision GO
- **THEN** the stored decision is NO-GO with the grid limit as reason

#### Scenario: Constants change later

- **GIVEN** a check stored with an earlier version of the constants
- **WHEN** the visitor reads it after the constants have changed
- **THEN** it still shows its stored result, the earlier version and the earlier
  values of the constants
- **AND** calculating its inputs with these values gives the stored result
- **AND** the next update recalculates it and stores the current version and
  values

#### Scenario: Browser sends different constants

- **GIVEN** inputs whose calculated decision is NO-GO because the grid limit is
  exceeded
- **WHEN** a request to save them also contains a grid limit of 100 kW
- **THEN** the stored decision is NO-GO and the stored grid limit is 44 kW

#### Scenario: Check from before this change

- **GIVEN** a check that was stored without the values of the constants
- **WHEN** the database is updated
- **THEN** the check has the values that applied until then: 44 kW, 11 kW, 4 kW
  and 90 %
- **AND** the time of its last change is the same as before

### Requirement: Reject invalid input

The app MUST reject a create or update whose inputs the calculation does not
accept, whose weekdays are empty, repeated or unknown, or that names an industry
that does not exist. It MUST also reject kilometers or a consumption with more
than two decimals, because the form could not restore them. It MUST say what is
wrong and leave the stored checks unchanged. The database itself MUST reject
inputs outside the same limits, even when a request bypasses the app.

#### Scenario: Invalid value on create

- **GIVEN** a visitor without checks
- **WHEN** the visitor saves a check with 0 vehicles
- **THEN** the save fails with an error that names the number of vehicles
- **AND** no check is stored

#### Scenario: Invalid value on update

- **GIVEN** a stored check with 2 vehicles
- **WHEN** the visitor updates it without any weekday
- **THEN** the update fails with an error that names the weekdays
- **AND** the stored check is unchanged

#### Scenario: Too many decimals

- **GIVEN** a visitor without checks
- **WHEN** a request saves a check with 80.125 km per day
- **THEN** the save fails with an error that names the kilometers
- **AND** no check is stored

#### Scenario: Second tour without a break

- **GIVEN** a visitor without checks
- **WHEN** the visitor saves a check with tours from 06:00 to 10:00 and from
  09:00 to 12:00
- **THEN** the save fails with an error that names the second tour
- **AND** no check is stored

#### Scenario: Invalid second tour directly in the database

- **GIVEN** a visitor's stored check with one tour from 06:00 to 10:00
- **WHEN** the visitor directly sets a second tour with only a start, with only
  an end, from 09:00 to 12:00, or from 16:00 to 07:00
- **THEN** the database rejects each request
- **AND** the stored check is unchanged

#### Scenario: Unknown industry

- **GIVEN** a visitor without checks
- **WHEN** the visitor saves a check for an industry that does not exist
- **THEN** the save fails with an error that names the industry
- **AND** no check is stored

#### Scenario: Industry left out

- **GIVEN** a visitor without checks
- **WHEN** a request to save a check neither names an industry nor states that
  there is none
- **THEN** the save fails with an error that names the industry
- **AND** no check is stored

### Requirement: Read the latest check

The app SHALL return the visitor's most recently changed check with all stored
fields, or state that none exists.

#### Scenario: Several checks

- **GIVEN** a visitor created check A, then check B, and then updated check A
- **WHEN** the visitor reads the latest check
- **THEN** check A is returned with its updated inputs and result

#### Scenario: No check

- **GIVEN** a visitor who has deleted their only check
- **WHEN** the visitor reads the latest check
- **THEN** the answer is that no check exists

### Requirement: Update a quick check

The app SHALL replace all inputs of an existing check, recalculate its result
and renew the time of the last change. ID, owner and creation time MUST NOT
change. Updating a check that does not exist MUST fail with "not found" and MUST
NOT create one.

#### Scenario: Change the inputs

- **GIVEN** a stored check with 180 km per day, 2 vehicles and the decision GO
- **WHEN** the visitor updates it to 30 vehicles
- **THEN** the same check holds 30 vehicles and the decision NO-GO with the grid
  limit as reason
- **AND** its ID, owner and creation time are unchanged, and its time of last
  change is later than before

#### Scenario: Remove the second tour

- **GIVEN** a stored check with tours from 06:00 to 10:00 and from 16:00 to
  20:00, 80 km per day, 5 vehicles and 16 kWh/100 km
- **WHEN** the visitor updates it to a single tour from 06:00 to 20:00
- **THEN** the same check holds only this tour and no second one
- **AND** its total power is about 11.11 kW instead of 8.44 kW

#### Scenario: Add a second tour

- **GIVEN** a stored check with one tour from 06:00 to 10:00
- **WHEN** the visitor updates it to tours from 06:00 to 10:00 and from 16:00 to
  20:00
- **THEN** the same check holds both tours
- **AND** its result is calculated with both tours

#### Scenario: Check no longer exists

- **GIVEN** a visitor whose check was deleted
- **WHEN** the visitor updates that check
- **THEN** the update fails with "not found"
- **AND** no check is stored

### Requirement: Delete a quick check

The app SHALL delete a visitor's check permanently on request. Deleting a check
that does not exist MUST fail with "not found".

#### Scenario: Delete one of two checks

- **GIVEN** a visitor with checks A and B
- **WHEN** the visitor deletes check A
- **THEN** check A is gone and check B is unchanged

### Requirement: Checks are private to their visitor

The database itself MUST limit every visitor to reading, creating, changing and
deleting their own checks, even when a request bypasses the app. The app MUST
answer a request for another visitor's check exactly like one for a check that
does not exist. A request without an identity MUST NOT reach any check.

#### Scenario: Read another visitor's check

- **GIVEN** visitor A has a stored check
- **WHEN** visitor B queries the database directly for all checks, and for the
  ID of A's check
- **THEN** both queries return nothing

#### Scenario: Change or delete another visitor's check

- **GIVEN** visitor A has a stored check
- **WHEN** visitor B updates and then deletes it, once through the app and once
  directly in the database
- **THEN** the app answers "not found" both times, and the direct requests
  affect no check
- **AND** A's check is unchanged

#### Scenario: Create a check for someone else

- **GIVEN** visitors A and B
- **WHEN** visitor B directly inserts a check with A as owner, or tries to make
  A the owner of B's own check
- **THEN** the database rejects the request

#### Scenario: Request without an identity

- **GIVEN** a stored check
- **WHEN** a request without a visitor identity reads, creates, updates or
  deletes checks directly in the database
- **THEN** the database rejects the request

### Requirement: Checks survive the deletion of their industry

When an industry is deleted, the app SHALL keep the checks that refer to it,
with all other values, and show them without an industry.

#### Scenario: Admin deletes an industry

- **GIVEN** a stored check for the industry "Bakery"
- **WHEN** an admin deletes "Bakery"
- **THEN** the visitor can still read the check, without an industry and
  otherwise unchanged

### Requirement: Limited retention

The app SHALL delete a check automatically within one day after 12 months have
passed since its last change. It SHALL delete an anonymous identity that is more
than 30 days old and has no checks. An identity with checks MUST be kept.

#### Scenario: Check expires

- **GIVEN** one check last changed 12 months and one minute ago, and one last
  changed a minute less than 12 months ago
- **WHEN** the daily cleanup runs
- **THEN** only the first check is deleted

#### Scenario: Unused identity expires

- **GIVEN** three identities: 31 days old without checks, 31 days old with a
  check, and 29 days old without checks
- **WHEN** the daily cleanup runs
- **THEN** only the first identity is deleted

### Requirement: One check per creation

A visitor SHALL be able to repeat a request to create a check when its answer was
lost. The app MUST then change the check that exists and MUST NOT store a second
one.

#### Scenario: Repeat a request whose answer was lost

- **GIVEN** a check was stored, but the browser did not get the answer
- **WHEN** the browser repeats the request with 4 vehicles
- **THEN** the visitor has one check, with 4 vehicles

#### Scenario: Two visitors use the same key for a request

- **GIVEN** a stored check of visitor A
- **WHEN** visitor B creates a check with the key of A's request
- **THEN** B gets a check of their own, and A's check is unchanged

### Requirement: Check without an industry

A check SHALL be able to have no industry, because an industry only provides
typical values. Creating and updating MUST accept the explicit statement that
there is none.

#### Scenario: Create without an industry

- **GIVEN** a visitor who filled in the form by hand
- **WHEN** they save a check without an industry
- **THEN** the check is stored with all inputs and its result, and reading it
  returns no industry

#### Scenario: Update after the industry was deleted

- **GIVEN** a stored check whose industry an admin has deleted
- **WHEN** the visitor updates it to 4 vehicles without an industry
- **THEN** the same check has 4 vehicles and no industry

#### Scenario: Add and remove the industry

- **GIVEN** a stored check without an industry
- **WHEN** the visitor updates it with "Bakery" and then again without one
- **THEN** the check first belongs to "Bakery" and then to no industry

### Requirement: Delete all data of a visitor

The app SHALL delete all checks of the current visitor permanently on request and
then remove the identity from the browser. It MUST NOT touch checks of other
visitors. Without any check or identity, the request MUST succeed too.

#### Scenario: Delete all of several checks

- **GIVEN** visitor A with two checks and visitor B with one
- **WHEN** A deletes all their data
- **THEN** both checks of A are gone and the check of B is unchanged
- **AND** the browser of A holds no identity

#### Scenario: Nothing to delete

- **GIVEN** a browser without an identity
- **WHEN** it requests to delete all data
- **THEN** the request succeeds and no identity is created

#### Scenario: Backend unreachable

- **GIVEN** a visitor with a check, and a backend that does not respond
- **WHEN** the visitor deletes all their data
- **THEN** the request fails and the browser still holds the identity
