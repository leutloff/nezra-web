# Spec Delta

## Purpose

Lets a fleet owner record the name of the business branch where the fleet is based, as the first piece of planning data Nezra keeps.

## ADDED Requirements

### Requirement: Enter the branch name

The start page SHALL offer a form with a text field labelled "Branch name" and a "Save" button. Saving stores the entered name, after trimming surrounding whitespace, as the business's single branch name and replaces any earlier name.

#### Scenario: Save a branch name

- **GIVEN** no branch name is stored
- **WHEN** the visitor enters "  Hamburg North  " in "Branch name" and selects "Save"
- **THEN** the stored branch name is "Hamburg North"

#### Scenario: Replace a branch name

- **GIVEN** the stored branch name is "Hamburg North"
- **WHEN** the visitor saves "Bremen"
- **THEN** the stored branch name is "Bremen"
- **AND** "Hamburg North" is no longer shown

### Requirement: Reject an invalid branch name

The app MUST reject a branch name that is empty after trimming or longer than 100 characters, keep the previously stored name, and tell the visitor why.

#### Scenario: Empty name

- **GIVEN** the stored branch name is "Bremen"
- **WHEN** the visitor saves a name consisting only of spaces
- **THEN** the page shows the message "Enter a branch name."
- **AND** the stored branch name is still "Bremen"

#### Scenario: Name too long

- **GIVEN** no branch name is stored
- **WHEN** the visitor saves a name of 101 characters
- **THEN** the page shows the message "Use at most 100 characters."
- **AND** no branch name is stored

### Requirement: Show the stored branch name

The start page SHALL show the stored branch name and pre-fill the form field with it. When no name is stored, the page MUST say so and leave the field empty.

#### Scenario: Name stored

- **GIVEN** the stored branch name is "Bremen"
- **WHEN** the visitor opens `/`
- **THEN** the page shows "Branch: Bremen"
- **AND** the "Branch name" field contains "Bremen"

#### Scenario: No name stored

- **GIVEN** no branch name is stored
- **WHEN** the visitor opens `/`
- **THEN** the page shows "No branch saved yet."
- **AND** the "Branch name" field is empty
