# Spec Delta

## MODIFIED Requirements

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
