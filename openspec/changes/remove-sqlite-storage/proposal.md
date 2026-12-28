# Proposal

## Why

Nezra moves its data to Supabase ([NZR-12](https://linear.app/christian-brandt/issue/NZR-12)). Once the start page reads its industries from there, the SQLite code from `add-sqlite-storage` has no user left, yet it still brings a native dependency, a second place for data and a form that lets any visitor add an industry. [NZR-15](https://linear.app/christian-brandt/issue/NZR-15) removes it.

## Prerequisites

Implementation starts only when both blocking issues are implemented and archived:

- [NZR-14](https://linear.app/christian-brandt/issue/NZR-14) records the MVP scope, including that only an admin adds or changes industries.
- [NZR-18](https://linear.app/christian-brandt/issue/NZR-18) shows the industries from Supabase on the start page and updates the `industry-profile` spec to match. It builds on [NZR-16](https://linear.app/christian-brandt/issue/NZR-16), which connects the app to Supabase.

## What Changes

- **BREAKING**: Remove the local SQLite database: `lib/db/`, the SQLite queries and name rules in `lib/industry.ts`, and their tests. `NEZRA_DB_PATH` no longer has any effect.
- **BREAKING**: Remove the start page form where any visitor can add an industry, with its Server Action and tests, unless NZR-18 has already removed it.
- Remove the packages `better-sqlite3` and `@types/better-sqlite3`, and the pnpm setting that allows the native build.
- Retire the `local-storage` spec.
- Remove the SQLite entries from `.gitignore`.
- Remove the database file and `NEZRA_DB_PATH` from the README, and any SQLite mention still in `AGENTS.md`.

Industries in a developer's local database are test data. They are not moved to Supabase.

Out of scope: any Supabase code, schema or access rule, changes to how industries are shown, and rewriting archived OpenSpec changes, which stay as history.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `local-storage`: all four requirements are removed, which retires the capability.

`industry-profile` is not listed because NZR-18 owns its change. If that spec still lets a visitor add an industry when this change starts, this change is updated first.

## Impact

- Code: `lib/db/`, `lib/industry.ts`, `app/actions.ts`, `app/industry-form.tsx`, `app/start-view.tsx`, `app/page.tsx` and their tests, as far as NZR-18 left SQLite or the form in them.
- Dependencies: `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`. The install no longer needs a native build for SQLite.
- Docs and settings: `README.md`, `AGENTS.md`, `.gitignore`, and the `document-local-setup` change if it is still open.
- Developers: an existing `data/` folder is no longer ignored by git and can be deleted.
