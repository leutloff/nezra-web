# Spec Delta

## ADDED Requirements

### Requirement: Mark the field with the error

Every field whose error is shown SHALL have a red frame in addition to the error
text next to it. For an error of a whole tour, both of its times MUST be marked,
and for missing weekdays the group of weekdays. The mark disappears together
with the error. An invalid input MUST NOT open a dialog or move the focus.

#### Scenario: Too many vehicles

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor changes the number of vehicles to 51 and leaves the field
- **THEN** only the field for the number of vehicles has a red frame
- **AND** no dialog is open and the focus is where the visitor moved it
- **WHEN** the visitor changes the number to 50
- **THEN** no field has a red frame

#### Scenario: Error of a tour

- **WHEN** the visitor sets the end of a tour to the same time as its start and
  leaves the field
- **THEN** start and end of this tour both have a red frame

#### Scenario: Frame around the weekdays

- **GIVEN** only Monday is chosen
- **WHEN** the visitor removes Monday
- **THEN** the group of weekdays has a red frame
