# managed-backend Specification

## Purpose

Connects Nezra to the managed backend that will store its shared data: how the
connection is configured and checked, how the database schema evolves, and how
it is tested without touching hosted data.

## Requirements

### Requirement: Configuration through environment variables

The app SHALL read the backend URL from `NEXT_PUBLIC_SUPABASE_URL` and the
publishable key from `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. When one of them is
missing or empty, connecting MUST fail with an error that names the missing
variable.

#### Scenario: Missing variable

- **GIVEN** `NEXT_PUBLIC_SUPABASE_URL` is set and
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is not
- **WHEN** the app connects to the backend
- **THEN** connecting fails with an error that names
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

#### Scenario: Start page without backend configuration

- **GIVEN** neither variable is set
- **WHEN** a visitor opens `/`
- **THEN** the page responds with HTTP 200

### Requirement: Example configuration

The repository SHALL contain `.env.example` with both variables, set to values
that work with an unmodified local backend. Files with real settings, such as
`.env.local`, MUST be ignored by git.

#### Scenario: Use the example locally

- **GIVEN** the local backend is running
- **WHEN** a developer copies `.env.example` to `.env.local`, runs `pnpm dev`
  and opens `/api/health`
- **THEN** the response has HTTP status 200

#### Scenario: Local settings stay out of git

- **GIVEN** a developer has created `.env.local`
- **WHEN** they run `git status --short`
- **THEN** `.env.local` is not listed
- **AND** `git ls-files` lists `.env.example`

### Requirement: Secret keys never reach the browser

The app MUST accept only a publishable key, one that starts with
`sb_publishable_`, as `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Any other value
MUST be rejected with an error that names the variable but does not contain the
value. The repository MUST NOT contain a secret key.

#### Scenario: Secret key in the public variable

- **GIVEN** `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` holds a value that starts
  with `sb_secret_`
- **WHEN** the app connects to the backend
- **THEN** connecting fails with an error that names the variable
- **AND** the error does not contain the value

### Requirement: Backend health endpoint

The app SHALL answer `GET /api/health` with HTTP 200 and `{"status":"ok"}` when
it can query the backend's database, and otherwise with HTTP 503 and
`{"status":"error"}` within 10 seconds. The response MUST NOT reveal the cause;
the server log MUST state it.

#### Scenario: Backend reachable

- **GIVEN** the app is configured for a running backend with all migrations
  applied
- **WHEN** a client requests `/api/health`
- **THEN** the response has HTTP status 200 and the body `{"status":"ok"}`

#### Scenario: Backend unreachable

- **GIVEN** the configured backend does not respond
- **WHEN** a client requests `/api/health`
- **THEN** the response has HTTP status 503 and the body `{"status":"error"}`
  within 10 seconds
- **AND** the server log states the cause

#### Scenario: Backend not configured

- **GIVEN** `NEXT_PUBLIC_SUPABASE_URL` is not set
- **WHEN** a client requests `/api/health`
- **THEN** the response has HTTP status 503 and the body `{"status":"error"}`
- **AND** the server log names the missing variable

#### Scenario: Migrations missing

- **GIVEN** the configured backend runs but no migration was applied to it
- **WHEN** a client requests `/api/health`
- **THEN** the response has HTTP status 503 and the body `{"status":"error"}`

### Requirement: Connection from server and browser

The app SHALL provide backend access for server code and for browser code, both
using only the publishable key.

#### Scenario: Both sides reach the backend

- **GIVEN** a running local backend
- **WHEN** the database tests query the backend once through the server access
  and once through the browser access
- **THEN** both queries succeed

### Requirement: Versioned schema migrations

The backend's database schema SHALL be defined only by ordered migration files
in the repository. Applying them to an empty database MUST produce the full
schema, and a migration that was already applied MUST NOT run again.

#### Scenario: Empty database

- **GIVEN** a local backend without any data
- **WHEN** a developer starts it
- **THEN** all migrations in the repository are applied in order

#### Scenario: Migrations already applied

- **GIVEN** a local backend to which all migrations were applied
- **WHEN** a developer applies the migrations again
- **THEN** no migration runs and the command exits with status zero

### Requirement: Database tests use only a local backend

The project SHALL provide a non-interactive `pnpm test:db` command that runs the
database tests against the local backend, regardless of the app's configured
URL. It MUST exit with a nonzero status without running a test when no local
backend is running or its address is not a loopback address.

#### Scenario: Local backend running

- **GIVEN** the local backend is running and `.env.local` points at the hosted
  project
- **WHEN** a developer runs `pnpm test:db`
- **THEN** the tests run against the local backend and the command exits with
  status zero

#### Scenario: No local backend

- **GIVEN** no local backend is running
- **WHEN** a developer runs `pnpm test:db`
- **THEN** the command exits with a nonzero status and says how to start the
  local backend

#### Scenario: Other checks need no backend

- **GIVEN** no local backend is running and no container runtime is installed
- **WHEN** a developer runs `pnpm lint`, `pnpm typecheck` and `pnpm test`
- **THEN** each command exits with status zero

### Requirement: One place for backend access

Backend-specific code SHALL live in a single folder, so the backend can be
replaced without changing pages or features. `pnpm lint` MUST fail when a file
outside that folder uses the backend's client library directly.

#### Scenario: Direct use outside the folder

- **GIVEN** a file under `app/` that imports the backend's client library
- **WHEN** a developer runs `pnpm lint`
- **THEN** the command identifies the import and exits with a nonzero status

### Requirement: End-to-end test uses only a local backend

The project SHALL provide a non-interactive `pnpm test:e2e` command that runs
the app in a browser against the local backend, regardless of the app's
configured URL. It MUST exit with a nonzero status without running a test when no
local backend is running or its address is not a loopback address.

#### Scenario: Whole flow

- **GIVEN** the local backend is running and `.env.local` points at the hosted
  project
- **WHEN** a developer runs `pnpm test:e2e`
- **THEN** the test chooses an industry, changes a value, sees the result, reloads
  the page and finds the same check again
- **AND** it deletes the check, reloads the page and finds none
- **AND** the command exits with status zero and did not contact the hosted
  project

#### Scenario: End-to-end test without a local backend

- **GIVEN** no local backend is running
- **WHEN** a developer runs `pnpm test:e2e`
- **THEN** the command exits with a nonzero status and says how to start the
  local backend
