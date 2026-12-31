# Spec Delta

## MODIFIED Requirements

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
