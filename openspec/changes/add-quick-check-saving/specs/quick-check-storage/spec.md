# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
