# Spec Delta

## MODIFIED Requirements

### Requirement: Create a quick check

The app SHALL store a new check with its owner, industry, start and end of one
or two tours, kilometers per day, selected weekdays, number of vehicles, vehicle
class, consumption, decision, reasons, total power, version of the constants,
and the times of creation and last change. It MUST return the stored check with
its ID.

#### Scenario: Store a check

- **GIVEN** a visitor and a stored industry "Bakery"
- **WHEN** the visitor saves a check for "Bakery" with a tour from 08:00 to
  18:00, 180 km per day, Monday to Friday, 2 vehicles of the class `compact-van`
  and 20 kWh/100 km
- **THEN** one check with exactly these inputs and no second tour is stored for
  this visitor
- **AND** its decision is GO with no reasons and a total power of about 7.39 kW
- **AND** it names the version of the constants used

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
