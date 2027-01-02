# Proposal

## Why

The specs promise an answer within 10 seconds when the backend does not respond.
A returning visitor whose session has expired does not get it: loading the
industries was still waiting after 45 seconds, and so was the health check.
Since checks are saved, such visitors exist.

The cause is duplicated code. The limit of 5 seconds is written separately in
each function that accesses the backend, and only one copy also covers the
renewal of an expired session.

## What Changes

- Extract the time limit into one helper. It covers everything a function does
  with the backend, including the renewal of the session.
- Use it for the industries, the health check and the quick checks. This fixes
  the first two. The quick checks already behave correctly and only lose their
  own copy.
- Define the value of 5 seconds once. The browser code uses it too, but keeps
  its own way of waiting.
- Test the industries and the health check with an expired session.

Out of scope: another length of the limit, new texts or error states, and
loading the industries without the visitor's session (see the
[design](design.md)).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `industry-profile`: the start page also answers within 10 seconds when the
  visitor's expired session cannot be renewed
- `managed-backend`: the health endpoint also answers within 10 seconds when the
  expired session of the request cannot be renewed

## Impact

- New file `lib/backend/with-timeout.ts`.
- `lib/backend/industries.ts`, `health.ts` and `quick-checks.ts` use the helper.
  `visitor.ts` and `supabase/client.ts` in the same directory only import the
  value.
- The tests of the industries and the health endpoint get new cases.
- No change to the interface, the database, the dependencies or the
  configuration.
