# Spec Delta

## MODIFIED Requirements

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

#### Scenario: Expired session cannot be renewed

- **GIVEN** a request with a visitor session that has expired
- **AND** the backend never answers the renewal of the session, or answers it
  with HTTP 503
- **WHEN** a client requests `/api/health`
- **THEN** the response has HTTP status 503 and the body `{"status":"error"}`
  within 10 seconds
- **AND** the server log states that the time limit was exceeded

#### Scenario: Backend not configured

- **GIVEN** `NEXT_PUBLIC_SUPABASE_URL` is not set
- **WHEN** a client requests `/api/health`
- **THEN** the response has HTTP status 503 and the body `{"status":"error"}`
- **AND** the server log names the missing variable

#### Scenario: Migrations missing

- **GIVEN** the configured backend runs but no migration was applied to it
- **WHEN** a client requests `/api/health`
- **THEN** the response has HTTP status 503 and the body `{"status":"error"}`
