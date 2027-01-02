# Spec Delta

## MODIFIED Requirements

### Requirement: Industries not available

When the industries cannot be loaded, the start page SHALL still respond with
HTTP 200 within 10 seconds and show its header, and in place of the choice "Die
Branchen konnten nicht geladen werden. Bitte versuchen Sie es später noch
einmal." in German or "The industries could not be loaded. Please try again
later." in English. The page MUST NOT reveal the cause; the server log MUST
state it.

#### Scenario: Backend not configured

- **GIVEN** the app has no backend configuration
- **WHEN** a visitor opens `/`
- **THEN** the page responds with HTTP 200 and shows the message
- **AND** the server log names the missing variable

#### Scenario: Backend does not answer

- **GIVEN** the configured backend accepts connections but never answers
- **WHEN** a visitor opens `/`
- **THEN** the page shows the message within 10 seconds

#### Scenario: Expired session cannot be renewed

- **GIVEN** a returning visitor whose session has expired
- **AND** the backend never answers the renewal of the session, or answers it
  with HTTP 503
- **WHEN** the visitor opens `/`
- **THEN** the page shows the message within 10 seconds
- **AND** the server log states that the time limit was exceeded

#### Scenario: Message in English

- **GIVEN** the page shows the message in German
- **WHEN** the visitor switches to English
- **THEN** the page shows "The industries could not be loaded. Please try again
  later."
