# Proposal

## Why

A quick check, the values an owner enters plus the resulting decision, is the
core record of the [MVP scope](../../../docs/mvp-scope.md), but nothing stores
it yet. [NZR-19](https://linear.app/christian-brandt/issue/NZR-19) asks for
storage that works without registration and keeps every visitor's checks
private, so that [NZR-24](https://linear.app/christian-brandt/issue/NZR-24) can
save and restore them from the screen.

## What Changes

- Recognize a returning visitor by an anonymous Supabase identity. It is created
  just before the first save, needs no login and holds no name or email address.
  Opening the page creates nothing.
- Add a `quick_checks` table with owner, industry, all inputs, decision,
  reasons, total power, version of the constants and timestamps. The inputs
  include an optional second tour per day.
- Let the database enforce that visitors create, read, update and delete only
  their own checks.
- Add server functions to create a check, read the visitor's latest check,
  update it and delete it. Create and update calculate the result on the server
  and ignore any result the browser sends.
- Delete a check automatically 12 months after its last change, and an anonymous
  identity once it is 30 days old and has no checks.

Out of scope: any visible change, automatic saving, the delete button and the
privacy notice (all NZR-24), a list of all checks, sharing checks, accounts,
tracking, and a CAPTCHA.

**Prerequisites:** This change builds on three others, which are all merged:

- [NZR-16](https://linear.app/christian-brandt/issue/NZR-16): Supabase clients,
  versioned migrations and the local test database.
- [NZR-17](https://linear.app/christian-brandt/issue/NZR-17): input validation,
  calculation and the version of the constants.
- [NZR-18](https://linear.app/christian-brandt/issue/NZR-18): the `industries`
  table that a check refers to, and the optional second tour.

## Capabilities

### New Capabilities

- `quick-check-storage`: storing, reading, updating, deleting and expiring a
  visitor's quick checks without registration, visible only to that visitor.

### Modified Capabilities

None. The specs for the start page and the industries keep their behavior.

## Impact

- New Supabase migration: table, access rules, and a daily cleanup job that uses
  the `pg_cron` extension.
- New modules in `lib/backend/`, the single folder for Supabase access, and new
  Server Actions for quick checks.
- Anonymous sign-ins are switched on in the local Supabase configuration and, as
  a manual step, in the hosted project's dashboard.
- New dev dependency `pg` with its types, so database tests can run the cleanup.
- New database tests that run with `pnpm test:db` and need Docker. Database test
  files no longer run in parallel.
