# Spec Delta

## Purpose

Lets a fleet owner record the branches of the business where the fleet is based, each identified by a unique ID, as the first planning data Nezra keeps.

## ADDED Requirements

### Requirement: Add a branch

The start page SHALL offer a form with a text field labelled "Branch name" and an "Add branch" button. Adding stores a new branch with the entered name, after trimming surrounding whitespace, and keeps all existing branches. After a successful add, the field is empty again.

#### Scenario: Add the first branch

- **GIVEN** no branch is stored
- **WHEN** the visitor enters "  Hamburg North  " in "Branch name" and selects "Add branch"
- **THEN** one branch named "Hamburg North" is stored
- **AND** the "Branch name" field is empty

#### Scenario: Add another branch

- **GIVEN** a branch named "Hamburg North" is stored
- **WHEN** the visitor adds "Bremen"
- **THEN** two branches are stored, "Hamburg North" and "Bremen"

### Requirement: Unique branch ID

Each branch SHALL receive a positive integer ID when it is added. No two branches MAY share an ID, and a branch's ID MUST NOT change. Branch names need not be unique; the ID tells branches with the same name apart.

#### Scenario: Same name added twice

- **GIVEN** a branch named "Bremen" is stored
- **WHEN** the visitor adds "Bremen" again
- **THEN** two branches named "Bremen" are stored
- **AND** they have different IDs

#### Scenario: IDs survive a restart

- **GIVEN** branches "Hamburg North" and "Bremen" are stored
- **WHEN** the app is restarted with the same database file
- **THEN** both branches are listed with the same IDs as before the restart

### Requirement: Reject an invalid branch name

The app MUST reject a branch name that is empty after trimming or longer than 100 characters, add no branch, and tell the visitor why.

#### Scenario: Empty name

- **GIVEN** a branch named "Bremen" is stored
- **WHEN** the visitor adds a name consisting only of spaces
- **THEN** the page shows the message "Enter a branch name."
- **AND** "Bremen" is still the only stored branch

#### Scenario: Name too long

- **GIVEN** no branch is stored
- **WHEN** the visitor adds a name of 101 characters
- **THEN** the page shows the message "Use at most 100 characters."
- **AND** no branch is stored

### Requirement: List the branches

The start page SHALL list all stored branches in the order they were added, each shown as "<name> (ID <id>)". When no branch is stored, the page MUST show "No branches saved yet." instead of the list.

#### Scenario: Branches stored

- **GIVEN** "Hamburg North" was added with ID 1 and then "Bremen" with ID 2
- **WHEN** the visitor opens `/`
- **THEN** the page lists "Hamburg North (ID 1)" followed by "Bremen (ID 2)"

#### Scenario: No branch stored

- **GIVEN** no branch is stored
- **WHEN** the visitor opens `/`
- **THEN** the page shows "No branches saved yet."
