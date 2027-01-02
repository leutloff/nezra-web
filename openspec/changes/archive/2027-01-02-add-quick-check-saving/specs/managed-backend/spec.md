# Spec Delta

## ADDED Requirements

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
