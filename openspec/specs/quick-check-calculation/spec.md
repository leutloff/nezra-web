# quick-check-calculation Specification

## Purpose

Decides whether a fleet can charge at the depot within the grid connection
limit, and gives the values and reasons behind the decision, so every part of
the Quick Check shows and stores the same result.

## Requirements

### Requirement: Charging window

The charging window SHALL be the 24 hours of a day minus the duration of all
tours. A tour whose end is earlier than its start crosses midnight. With two
tours, the breaks before and after the second tour both count.

#### Scenario: Tour during the day

- **WHEN** the window is calculated for a tour from 06:00 to 21:00
- **THEN** it is 9 hours

#### Scenario: Tour that starts at night

- **WHEN** the window is calculated for a tour from 02:00 to 10:00
- **THEN** it is 16 hours

#### Scenario: Tour across midnight

- **WHEN** the window is calculated for a tour from 22:00 to 06:00
- **THEN** it is 16 hours

#### Scenario: Two tours

- **WHEN** the window is calculated for tours from 06:00 to 10:00 and from 16:00
  to 20:00
- **THEN** it is 16 hours, 6 at noon and 10 at night

### Requirement: Energy and charging time per vehicle

The energy per vehicle and day SHALL be the kilometers per day times the
entered consumption. The energy from the grid SHALL be this energy divided by
the charging efficiency, with nothing else added. The charging time SHALL be the
energy from the grid divided by the maximum charging power per vehicle.

#### Scenario: Typical bakery

- **WHEN** a check is calculated for 3 vehicles, a tour from 04:00 to 12:00,
  120 km per day and 22 kWh/100 km
- **THEN** the energy per vehicle is 26.40 kWh and 29.33 kWh from the grid
- **AND** the charging time per vehicle is 2.67 hours

#### Scenario: Consumption differs from the vehicle class

- **GIVEN** the vehicle class `compact-van` with 22 kWh/100 km
- **WHEN** a check is calculated for this class with an entered consumption of
  30 kWh/100 km and 100 km per day
- **THEN** the energy per vehicle is 30 kWh

### Requirement: Total power

Load management SHALL always be assumed: it spreads the charging of the fleet
over all hours of the week outside the tours, including days without tours. The
fleet power SHALL therefore be the weekly energy divided by the 168 hours of a
week minus the hours of all tours of the week. The total power SHALL be the base
load of the building plus the fleet power. The result MUST contain unrounded
values and the charging hours of the week.

#### Scenario: Power of a typical bakery

- **WHEN** a check is calculated for 3 vehicles, a tour from 04:00 to 12:00,
  120 km per day, 22 kWh/100 km and 6 work days
- **THEN** the week has 120 charging hours, the fleet power is 4.40 kW, the total
  power is 8.40 kW and the power available for charging is 40 kW

#### Scenario: Care service with two tours

- **WHEN** a check is calculated for 5 vehicles, tours from 06:00 to 10:00 and
  from 16:00 to 20:00, 80 km per day, 16 kWh/100 km and 7 work days
- **THEN** the total power is 8.44 kW and the decision is GO

#### Scenario: Chargers together exceed the grid limit

- **WHEN** a check is calculated for 6 vehicles with 11 kW each, a tour from
  07:00 to 17:00, 60 km per day, 26 kWh/100 km and 5 work days
- **THEN** the total power is 8.41 kW and the decision is GO, because load
  management keeps the chargers from running at full power together

#### Scenario: Tour across midnight before a free day

- **WHEN** a check is calculated for a tour from 22:00 to 06:00 and 5 work days
- **THEN** the week has 128 charging hours

### Requirement: Weekly energy

The weekly energy SHALL be the daily energy of all vehicles from the grid times
the number of work days. The number of work days SHALL also affect the charging
hours of the week, the fleet power, the total power and through it the decision,
but MUST NOT affect the charging window, the energy or the charging time per
vehicle.

#### Scenario: Different number of work days

- **WHEN** the check for the typical bakery is calculated with 6 and with 5 work
  days
- **THEN** the weekly energy is 528 kWh and 440 kWh
- **AND** the total power is 8.40 kW and 7.44 kW
- **AND** charging window, energy and charging time per vehicle are the same

### Requirement: GO or NO-GO decision

The decision SHALL be GO without reasons when no rule fails. Otherwise it SHALL
be NO-GO with one reason code for every failed rule, in this order:

- `NO_CAPACITY_LEFT`: the base load leaves no power for charging
- `VEHICLE_WINDOW_TOO_SHORT`: the charging time per vehicle is longer than the
  charging window
- `GRID_LIMIT_EXCEEDED`: the total power is not below the grid limit, so the
  grid connection cannot deliver the energy of a whole week

#### Scenario: Small fleet far below the limit

- **WHEN** a check is calculated for 3 vehicles, a tour from 04:00 to 12:00,
  120 km per day and 22 kWh/100 km
- **THEN** the decision is GO with no reasons

#### Scenario: Large fleet

- **WHEN** a check is calculated for 10 vehicles, a tour from 07:00 to 17:00,
  250 km per day, 26 kWh/100 km and 7 work days
- **THEN** the total power is 55.59 kW
- **AND** the decision is NO-GO with only `GRID_LIMIT_EXCEEDED`

#### Scenario: Free days make the difference

- **WHEN** a check is calculated for 10 vehicles, a tour from 07:00 to 17:00,
  200 km per day and 26 kWh/100 km, with 7 and with 5 work days
- **THEN** the total power is 45.27 kW and 28.48 kW
- **AND** the decision is NO-GO with only `GRID_LIMIT_EXCEEDED`, and GO

#### Scenario: Short window

- **WHEN** a check is calculated for 1 vehicle, a tour from 06:00 to 22:00,
  300 km per day, 30 kWh/100 km and 7 work days
- **THEN** the charging time is 9.09 hours in a window of 8 hours, and the total
  power is 16.50 kW
- **AND** the decision is NO-GO with only `VEHICLE_WINDOW_TOO_SHORT`

#### Scenario: No capacity left

- **GIVEN** a base load of 44 kW instead of 4 kW
- **WHEN** the check for the typical bakery is calculated
- **THEN** the decision is NO-GO with `NO_CAPACITY_LEFT` and
  `GRID_LIMIT_EXCEEDED`

#### Scenario: Several failed rules

- **WHEN** a check is calculated for 10 vehicles, a tour from 06:00 to 22:00,
  300 km per day, 30 kWh/100 km and 7 work days
- **THEN** the decision is NO-GO with `VEHICLE_WINDOW_TOO_SHORT` and
  `GRID_LIMIT_EXCEEDED`

### Requirement: Exact limits

Rounding errors of the computer MUST NOT change the decision. A total power of
exactly the grid limit SHALL be NO-GO, and a charging time of exactly the
charging window SHALL be allowed.

#### Scenario: Exactly at the grid limit

- **WHEN** a check is calculated for 4 vehicles, a tour from 08:00 to 22:00,
  300 km per day, 30 kWh/100 km and 7 work days
- **THEN** the total power is 44 kW and the decision is NO-GO with only
  `GRID_LIMIT_EXCEEDED`

#### Scenario: Just below the grid limit

- **WHEN** the same check is calculated with 299 km per day
- **THEN** the total power is 43.87 kW and the decision is GO

#### Scenario: Grid limit reached with a rounding error

- **WHEN** a check is calculated for 10 vehicles, a tour from 07:00 to 18:00,
  180 km per day, 26 kWh/100 km and 7 work days, which is exactly 44 kW but
  43.99999999999999 in floating-point arithmetic
- **THEN** the decision is NO-GO with only `GRID_LIMIT_EXCEEDED`

#### Scenario: Charging time equals the window

- **WHEN** a check is calculated for 1 vehicle, a tour from 12:00 to 10:25,
  11 km per day and 142.5 kWh/100 km, which needs exactly the window of 95
  minutes
- **THEN** the decision is GO

### Requirement: Reject invalid input

Input outside these limits MUST give errors and no result: 1 to 1000 km per day,
1 to 7 work days, 1 to 50 vehicles, a known vehicle class, and a consumption of
1 to 200 kWh/100 km. Work days and vehicles MUST be whole numbers. Missing
values and values of the wrong type MUST be rejected too.

#### Scenario: Numbers outside the limits

- **WHEN** a valid check is changed to 0, 51 or 2.5 vehicles, to 0 or 1001 km,
  to 0 or 8 work days, or to a consumption of 0 or 201 kWh/100 km
- **THEN** each change gives an error for the changed field and no result

#### Scenario: Numbers at the limits

- **WHEN** a valid check is changed to 1 or 50 vehicles, to 1 or 1000 km, to 1
  or 7 work days, or to a consumption of 1 or 200 kWh/100 km
- **THEN** each change gives a result

#### Scenario: Unknown vehicle class

- **WHEN** a check is calculated for the vehicle class `spaceship`
- **THEN** it gives an error for the vehicle class and no result

#### Scenario: Not a number

- **WHEN** a valid check is changed to no kilometers, to the text "120" or to an
  infinite number of kilometers
- **THEN** each change gives an error for the kilometers and no result

### Requirement: Reject invalid tours

A check MUST have one or two tours. Each tour MUST have a start and an end from
00:00 to 23:55 in 5-minute steps that differ from each other. Two tours MUST
leave a break before and after the second tour. Anything else MUST give an error
and no result.

#### Scenario: Invalid time

- **WHEN** a tour starts at 25:00, at 24:00, at 04:03 or at "4 am"
- **THEN** each gives an error for the start of this tour and no result

#### Scenario: Start equals end

- **WHEN** a check is calculated for a tour from 08:00 to 08:00
- **THEN** it gives the error `INVALID_WINDOW` for this tour and no result

#### Scenario: Tours without a break

- **WHEN** a check has a first tour from 06:00 to 10:00 and a second tour from
  09:00 to 12:00, from 10:00 to 12:00 or from 16:00 to 07:00
- **THEN** each gives an error for the second tour and no result

#### Scenario: Second tour across midnight

- **WHEN** a check has tours from 06:00 to 10:00 and from 22:00 to 02:00
- **THEN** it gives a result with a charging window of 16 hours

#### Scenario: Wrong number of tours

- **WHEN** a check has no tour or three tours
- **THEN** each gives an error for the tours and no result

### Requirement: Errors for every field

Invalid input SHALL give one error for each invalid field at once, with the name
of the field and a code instead of a text, so that the screen can show it in
German or English.

#### Scenario: Two invalid fields

- **WHEN** a check has 0 vehicles and 1001 km per day
- **THEN** it gives two errors, one for the vehicles and one for the kilometers

### Requirement: Constants with their source

The calculation SHALL use a grid limit of 44 kW, a maximum charging power of
11 kW per vehicle, a base load of 4 kW and a charging efficiency of 90 %. Each
constant MUST have a unit and a source in German and in English. A source that
relies on publications MUST name each with its web address. The constants and
vehicle classes MUST have a common version that every result names.

#### Scenario: Read the constants

- **WHEN** the constants are read
- **THEN** the four values above are returned, each with a unit and a source
  that is not empty in either language

#### Scenario: Source with a publication

- **WHEN** the source of the charging efficiency is read
- **THEN** it names the ADAC study with its web address apart from the text

#### Scenario: Version in the result

- **WHEN** a valid check is calculated
- **THEN** the result names the version of the constants used

### Requirement: Vehicle classes

There SHALL be exactly these vehicle classes, each with a German name, an
English name, a consumption and a source in both languages that marks the
consumption as an assumption:

- `small-car`: "Kleinwagen" / "Small car", 16 kWh/100 km
- `compact-van`: "Kleintransporter" / "Compact van", 22 kWh/100 km
- `large-van`: "Transporter" / "Large van", 26 kWh/100 km
- `refrigerated-van`: "Kühltransporter" / "Refrigerated van", 30 kWh/100 km

#### Scenario: Read the vehicle classes

- **WHEN** the vehicle classes are read
- **THEN** the four classes above are returned in this order with these values
- **AND** every source starts with "Annahme" in German and "Assumption" in
  English
- **AND** no source is empty or contains the word "PLACEHOLDER"
