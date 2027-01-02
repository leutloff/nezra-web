# Spec Delta

## MODIFIED Requirements

### Requirement: Preselected industry

When the page opens with stored industries and no saved check is restored, the
first industry SHALL be chosen and fill the form.

#### Scenario: Open the page

- **GIVEN** the initial industries are stored
- **WHEN** a visitor without a saved check opens `/`
- **THEN** "Pflegedienst" is marked as chosen
- **AND** the form shows its preset values and no error

#### Scenario: Open the page with a saved check

- **GIVEN** the initial industries are stored
- **WHEN** a visitor with a saved check for "Bäckerei" opens `/`
- **THEN** "Bäckerei" is marked as chosen and "Pflegedienst" is not
