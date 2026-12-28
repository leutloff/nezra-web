# Proposal

## Why

Nezra will collect fleet and site data that owners enter over several sessions, but today the app keeps nothing: a refresh or a server restart loses every input. [NZR-8](https://linear.app/christian-brandt/issue/NZR-8) asks for SQLite on disk, created on first start, with an initial schema and a way to evolve it, proven by saved data that survives a refresh and a restart.

## What Changes

- Store app data in a local SQLite database file under `data/`. The app creates the folder and the file on first use, so a fresh checkout still needs no database setup.
- Apply versioned schema migrations automatically when the app opens the database; each migration runs once and keeps existing data.
- Add the first stored data: the business's branches (the sites where the fleet is based). Each branch has a name and a unique ID. The start page shows a form to add a branch and lists all saved branches with their IDs.
- Keep the database file out of version control (`.gitignore` already covers it).

Out of scope: renaming or deleting branches, a fleet or vehicle model, multiple users, backups, export, deployment and styling.

## Capabilities

### New Capabilities

- `local-storage`: keeping app data in a local database file that is created on first use, migrated automatically and preserved across page refreshes and app restarts.
- `business-branch`: adding, validating and listing the business's branches, each identified by a unique ID, on the start page.

### Modified Capabilities

None. The `local-web-app` start page keeps its heading and explanation, and still works without any database setup.

## Impact

- New runtime dependency `better-sqlite3` (native module) and its types; pnpm must be allowed to run its install script.
- New server-side database and branch modules, a Server Action, and a form on `app/page.tsx`; the start page reads from the database on each request.
- New tests for storage, migrations, branches and the start page; the existing start page test is adapted to the new page structure.
- Creates `data/nezra.sqlite` (and WAL files) at runtime; nothing new to commit.
