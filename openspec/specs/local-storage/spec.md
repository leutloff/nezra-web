# local-storage Specification

## Purpose

Keeps Nezra's data in a local database file on the developer's disk, so entered
data survives page refreshes and app restarts without any manual database setup.

## Requirements

### Requirement: Database created on first use

The app SHALL store its data in a single SQLite database file, by default
`data/nezra.sqlite` relative to the repository root. When the file or its folder
does not exist, the app MUST create them on first use without manual setup. The
location MUST be overridable through the `NEZRA_DB_PATH` environment variable.

#### Scenario: First start on a fresh checkout

- **GIVEN** a fresh checkout without a `data/` folder
- **WHEN** a developer runs `pnpm dev` and opens `/`
- **THEN** the page responds with HTTP 200
- **AND** `data/nezra.sqlite` exists afterwards

#### Scenario: Custom database location

- **GIVEN** `NEZRA_DB_PATH` names a file in a folder that does not exist
- **WHEN** the app opens the database
- **THEN** the folder and the file are created at that path
- **AND** no file is created under `data/`

### Requirement: Database file kept out of version control

The database file and its journal files at the default location MUST be ignored
by git.

#### Scenario: Status after use

- **GIVEN** the app has created and written `data/nezra.sqlite`
- **WHEN** a developer runs `git status --short`
- **THEN** no file under `data/` is listed

### Requirement: Automatic schema migrations

The app SHALL bring the database schema up to date with ordered, numbered
migrations each time it opens the database. Each migration MUST be applied at
most once per database, completely or not at all, and MUST keep existing data.

#### Scenario: New database receives the full schema

- **GIVEN** no database file exists
- **WHEN** the app opens the database
- **THEN** all migrations are applied in order
- **AND** the database records the number of the last applied migration

#### Scenario: Up-to-date database is left unchanged

- **GIVEN** a database to which all migrations were already applied and that
  holds data
- **WHEN** the app opens the database again
- **THEN** no migration runs a second time
- **AND** the stored data is unchanged

#### Scenario: Database from a newer app version

- **GIVEN** a database that records a migration number higher than the app knows
- **WHEN** the app opens the database
- **THEN** opening fails with an error that names both migration numbers
- **AND** the database is not modified

### Requirement: Data survives refresh and restart

Data saved through the app SHALL remain available after the page is reloaded and
after the app process is stopped and started again with the same database file.

#### Scenario: Reload after saving

- **GIVEN** a value was saved through the app
- **WHEN** the visitor reloads the page
- **THEN** the page shows the saved value

#### Scenario: Restart after saving

- **GIVEN** a value was saved through the app
- **WHEN** the app process is stopped and started again with the same database
  file
- **THEN** the saved value is still available
