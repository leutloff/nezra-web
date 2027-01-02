# Design

## Context

See the [proposal](proposal.md) for the motivation. On the server, every access
goes through `createClient()` in `lib/backend/supabase/server.ts`, which reads
the visitor's session from the cookies. If the session has expired, the Supabase
client renews it before it sends the actual query.

`listIndustries()` and `checkHealth()` pass `AbortSignal.timeout()` to the
query. The renewal happens earlier and does not know this signal. Measured on
2027-01-02 with an expired session in the cookies and a local stand-in for the
backend:

- **Backend never answers:** both functions were still waiting after 45 seconds.
- **Renewal answers with HTTP 503:** both failed after about 25 seconds, because
  the client library repeats the renewal for up to 30 seconds.
- **Renewal is rejected with HTTP 400:** both succeeded at once, without a
  session.
- **`readLatestQuickCheck()`:** failed after 5 seconds in the first two cases.
  `asVisitor()` in `quick-checks.ts` does not wait for the session any longer
  than that.

## Goals / Non-Goals

**Goals:**

- One place decides how long server code waits for the backend.
- A new function in `lib/backend/` gets the complete limit by using the helper.

**Non-Goals:**

- One function for the error handling too. Each caller has its own log text and
  its own answer: `null`, `false` or an error code.
- Cancelling the renewal itself. Only the waiting for it ends.

## Decisions

1. **`withTimeout()` takes the whole action.** The new file
   `lib/backend/with-timeout.ts` exports `TIMEOUT_MS` and
   `withTimeout(action)`. It passes an `AbortSignal` to `action` and returns
   its result, or rejects with the signal's reason after 5 seconds. This is the
   code that `asVisitor()` has today, moved. The action includes
   `createClient()` and the query, so no step stays outside the limit.
2. **Both race and signal.** The race ends the waiting for steps that take no
   signal. The signal still cancels a running query, and a query that starts too
   late fails at once. Only a signal is what fails today; only a race would
   leave queries running.
3. **No time limit in the `fetch` of the server client.** The browser client has
   one for each request. That is not enough here: the library treats a cancelled
   renewal like a lost connection and repeats it for up to 30 seconds.
4. **The browser code shares only the value.** `visitor.ts` answers instead of
   failing when the time is over, and `client.ts` limits single requests. Both
   have reasons for it, stated in their comments. They import `TIMEOUT_MS` and
   stay otherwise unchanged.
5. **The industries keep using the visitor's session.** Everyone may read them,
   so a client without cookies would avoid the renewal and show the industries
   even when only the renewal fails. This would be a second kind of server
   access and would not remove the duplicates. It can follow as its own change
   and would still need the time limit.
6. **Tests use a real server that stays silent.** The existing tests already do
   this. The new cases put an expired session into the mocked cookies and run
   once with a silent backend and once with HTTP 503. They must fail before the
   fix. The limit of `withTimeout()` is tested through its callers, so it needs
   no test of its own.

## Risks / Trade-offs

- [A renewal goes on in the background after the answer] → Accepted. It ends by
  itself when the library gives up or the connection closes. `asVisitor()` has
  the same behavior today.
- [A renewal that takes more than 5 seconds now fails instead of succeeding
  late] → Accepted. The specs demand an answer within 10 seconds, and the
  visitor can try again.
- [The log states the time limit, not the HTTP 503 behind it] → Accepted. The
  library reports this error only when it stops repeating the renewal. The log
  of the quick checks is the same today.
- [The refactoring changes how quick checks are saved] → Their tests stay
  unchanged and must pass, including `pnpm test:db` and `pnpm test:e2e`.
