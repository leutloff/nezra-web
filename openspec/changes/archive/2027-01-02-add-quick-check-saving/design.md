# Design

## Context

See the [proposal](proposal.md) for the motivation and the specs for the
requirements. What shapes the approach:

- `app/quick-check-actions.ts` already creates, reads, updates and deletes
  checks. No screen calls these Server Actions yet. `ensureVisitor()` in
  `lib/backend/visitor.ts` creates the anonymous identity in the browser.
- `quick_checks` stores inputs, decision, reasons, total power and the version of
  the constants, but not their values. `industry_id` already allows `NULL`.
  Visitors have privileges per column, and a trigger that renews `updated_at`
  lists its columns.
- `quickCheckReducer` in `app/quick-check-state.ts` owns the inputs. Every change
  of a value goes through `withValues()` or `filledFrom()`.
- `add-quick-check-result` and `add-quick-check-assumptions` plan one call of
  `runQuickCheck()` per render, whose outcome feeds form, result and
  explanation. `runQuickCheck()` takes the constants as second argument.

Found in the installed packages:

- `@supabase/ssr` 0.12.7 sets `maxAge` of the session cookie to 400 days and
  ignores another value in `cookieOptions`.
- `signOut({ scope: "local" })` removes the session from the browser before it
  contacts the server, so it also works without a connection.
- Supabase has the error code `anonymous_provider_disabled` for anonymous
  sign-ins that are switched off.
- Next.js sends Server Actions of a page one after the other. A Server Component
  cannot set cookies.

Found in the local database on 2027-01-01: `auth.sessions` stores `ip` and
`user_agent` of an anonymous session. Signing out locally deletes this row at
once while the server is reachable; otherwise it goes together with the identity.

## Goals / Non-Goals

**Goals:** Form, result and explanation do not know whether a check was restored.
All rules about when to save can be tested without a backend.

**Non-Goals:** Merging changes from two tabs, a warning when leaving the page
within the second before a save, repeated attempts in the background, and a
history of formulas.

## Decisions

1. **The browser loads the check with a Server Action after the page has
   opened.** Reading it while the page renders would save a round trip. But when
   the session has expired after an hour, Supabase replaces its token, and a
   Server Component cannot hand the new one to the browser. The visitor could
   then lose access to their check. A Server Action can set the cookie.
2. **The page tells the view whether the browser has a session cookie.** Only
   then does the view show the loading message, so a new visitor never waits.
   The check for the cookie name lives in `lib/backend/` and sends no request.
   The view reads this value only once: saving sets the cookie, and Next.js may
   then render the page again.
3. **A new component `SavedQuickCheck` between `StartView` and `QuickCheck`.** It
   loads the check and mounts `QuickCheck` only afterwards, with the check or
   `null` as initial state. After a deletion, it mounts it again with a new
   `key`. So the reducer needs no actions for restoring and resetting.
4. **A hook `useSaving` decides when to save.** It compares what would be stored
   (inputs, industry, version of the constants) with what was stored last, or
   with what the form opened with. If they differ and the inputs are valid, it
   saves after one second. One save runs at a time; the next one starts after it
   with the latest inputs. This prevents a second check when the first save is
   slow. A Calculate or Save button was rejected by the MVP scope.
5. **Answers of the server lead to these steps:**
   - `not_found` on update: create a new check. The rule that an update never
     creates a check stays in the Server Action.
   - `unknown_industry`: clear the industry in the form and save again with
     `null`.
   - Sign-ins switched off: show "zurzeit nicht gespeichert" and stop until the
     page is loaded again.
   - Everything else, also a rejected promise: show the error with "Erneut
     versuchen".
6. **Four columns hold the constants:** `grid_limit_kw`,
   `max_charging_power_per_vehicle_kw`, `base_load_kw` and
   `charging_efficiency`, all `double precision not null`. The database checks
   that they are positive and finite, and the efficiency at most 1; the base load
   can be 0. Alternatives:
   - One JSON column could also hold the sources, but the database could not
     check it, and the app would have to validate it when reading.
   - All earlier versions in a file need no migration. But the product owner
     wants the values saved with the check, and a forgotten version would break
     old checks.
7. **The migration fills existing rows through a default and then drops it.**
   44, 11, 4 and 0.9 are the only values the constants ever had. Adding a column
   does not fire the trigger, so no retention period changes. The privileges for
   insert and update and the column list of the trigger get the new columns.
8. **`withSavedValues(constants, saved)` in `lib/quick-check/constants.ts`** gives
   the constants for a restored check: version and values of the check, the rest
   from today. A value that differs from today gets the source "Gespeicherter
   Wert dieses Checks", because today's source would name the wrong number.
   `toResultView()` and `toAssumptionsView()` already accept constants;
   `ResultCard` and `AssumptionsDialog` only pass them on.
9. **The state holds `savedConstants` until the first change.** `withValues()`
   and `filledFrom()` clear it. Keeping the old constants while editing was
   rejected: the server always calculates with the current ones, so screen and
   stored result would differ.
10. **The state holds the industry ID besides the industry.** A check can be
    loaded while the industries cannot. Without the ID, the next save would
    remove the industry from the check. When the industries arrive, the ID
    finds its industry, or is cleared if there is none.
11. **`null` means "no industry"; a missing value stays an error.** So a mistake
    in a caller does not silently store checks without an industry.
12. **Deleting has its own path.** It cancels a planned save, waits for a running
    one, deletes all checks of the visitor with a new Server Action, and then
    calls `forgetVisitor()`, which signs out locally. The order matters: without
    a session, the checks could not be deleted any more. Repeating it is
    harmless. `deleteQuickCheck()` for a single check stays as specified.
13. **The delete button uses the `alert-dialog` of the overwrite warning.**
    Afterwards, the focus moves to the message that the check is deleted, because
    the button is gone.
14. **One line with `role="status"` below the result shows the state of saving.**
    The notice stands below form and result, always open. A dialog or a link
    would hide it until after the first save.
15. **Restored numbers use the decimal sign of the current language.** The form
    accepts both, so switching the language later does not change them.
16. **Switched-off sign-ins are the legal gate.** Until the confirmation, the
    hosted project creates no identity and stores no check, and the code can be
    merged. An environment variable was rejected: it would be a second switch
    that can contradict the first.
17. **Playwright runs a production build on its own port** with Chromium only.
    `lib/backend/testing/` gets one function that finds the local Supabase and
    rejects other addresses; `test:db` and `test:e2e` both use it. Its address is
    passed as environment variables, which take precedence over `.env.local`.
    The test lives in `e2e/` and ends in `.e2e.ts`, so Vitest does not pick it
    up.

18. **A key per form prevents a second check when an answer is lost.** The
    browser chooses a UUID and sends it with every attempt to create the check.
    The column `creation_key` is unique per owner, and creating is an upsert on
    both. Reading the latest check before another attempt was rejected: after a
    failed restore, it would overwrite the earlier check.
19. **The browser client cancels every request after 5 seconds.** Otherwise one
    sign-in without an answer would block all later attempts, because parallel
    saves share it. A cancelled sign-in may still create an identity on the
    server. It holds no check, so the cleanup removes it.
20. **Stored kilometers and consumption have at most two decimals.** The form
    accepts no more, because "1.000" must not become 1. App and database both
    check it.

21. **After a failed save, the delete button also shows when a check may exist.**
    This is so once the request to store the check was sent. Before, there is no
    check, and the button stays hidden.

### Texts

- Loading: "Ihr gespeicherter Check wird geladen …" / "Loading your saved
  check …"
- Loading failed: "Ihr gespeicherter Check konnte nicht geladen werden. Wenn Sie
  jetzt etwas ändern, beginnt ein neuer Check." / "Your saved check could not be
  loaded. If you change something now, a new check begins."
- Saving: "Wird gespeichert …", "Gespeichert" / "Saving …", "Saved"
- Saving failed: "Ihr Check konnte nicht gespeichert werden. Das Ergebnis gilt
  trotzdem." / "Your check could not be saved. The result is still valid."
- Invalid input: "Wird gespeichert, sobald alle Eingaben gültig sind." / "Will be
  saved as soon as all inputs are valid."
- Switched off: "Ihr Check wird zurzeit nicht gespeichert." / "Your check is not
  being saved at the moment."
- Try again: "Erneut versuchen" / "Try again"
- Delete: "Check löschen und neu beginnen" / "Delete check and start again"
- Confirmation: "Ihren Check löschen?", "Ihre Eingaben, das Ergebnis und die ID
  in Ihrem Browser werden endgültig gelöscht.", "Löschen", "Behalten" / "Delete
  your check?", "Your inputs, the result and the ID in your browser will be
  deleted permanently.", "Delete", "Keep"
- Deleted: "Ihr Check ist gelöscht." / "Your check is deleted."
- Deleting failed: "Ihr Check konnte nicht gelöscht werden. Bitte versuchen Sie
  es noch einmal." / "Your check could not be deleted. Please try again."
- Source: "Gespeicherter Wert dieses Checks" / "Saved value of this check"
- Notice, German: "Nezra speichert Ihre Änderungen automatisch, damit Sie Ihren
  Check später wiederfinden: Ihre Eingaben, die Branche und das Ergebnis, ohne
  Namen und E-Mail-Adresse. Dafür legt Nezra beim ersten Speichern eine zufällige
  ID in Ihrem Browser ab. Zu dieser ID speichert der Server auch Ihre IP-Adresse
  und die Kennung Ihres Browsers. Der Check wird 12 Monate nach der letzten
  Änderung gelöscht. Die ID bleibt höchstens 400 Tage nach Ihrem letzten Besuch
  im Browser. Mit „Check löschen und neu beginnen“ löschen Sie beides sofort. Auf
  dem Server bleibt eine ID ohne Check höchstens 31 Tage."
- Notice, English: "Nezra saves your changes automatically so that you can find
  your check again later: your inputs, the industry and the result, without your
  name or email address. For this, Nezra puts a random ID into your browser when
  it saves for the first time. With this ID, the server also stores your IP
  address and the identification of your browser. The check is deleted 12 months
  after the last change. The ID stays in your browser for at most 400 days after
  your last visit. With “Delete check and start again” you delete both
  immediately. The server keeps an ID without a check for at most 31 days."

### Questions for the legal confirmation

- Does the ID need consent under § 25 TDDDG? Saving is automatic, so the visitor
  did not ask for it.
- Are the wording of the notice and the periods in it sufficient, and does the
  app also need a full privacy policy and an imprint?
- Supabase Auth stores the IP address and the browser identification (user agent)
  of each session, as task 1.2 found. The product owner decided on 2027-01-01
  that the notice names both. Is this storage permitted, and is the wording
  sufficient?

If consent turns out to be needed, saving has to wait for it. That is a new
change; decision 4 leaves one place where it would go.

## Risks / Trade-offs

- [The ID turns out to need consent] → No real save happens before the
  confirmation (decision 16).
- [Until then, the hosted app says that it does not save, while the notice
  describes saving] → Accepted for this period.
- [A later change of the formula, not of a constant, alters a restored result] →
  Stored constants cannot prevent this. The comment at the version in
  `constants.ts` says that such a change must decide about stored checks. No
  screen has saved a check with an earlier formula.
- [A vehicle class later gets another consumption] → The restored check keeps
  its own and is then marked as "angepasst". The result stays valid.
- [Closing the page within a second of a change loses this change] → Accepted.
  The page says "Gespeichert" only when it is true.
- [Safari may delete cookies that a script has set after 7 days without a visit]
  → Accepted. The check is then not found again and expires after 12 months. The
  notice says "höchstens".
- [Supabase limits anonymous sign-ins to 30 per hour and IP address] → A visitor
  behind a shared address sees the error and can try again.
- [Two tabs change the same check] → The last save wins.

## Migration Plan

1. Make sure that anonymous sign-ins are off in the hosted project.
2. Apply the migration there with `pnpm supabase db push --remote`. The version
   of the app that runs today does not write checks, so it keeps working.
3. Merge and deploy.
4. After the legal confirmation, switch on anonymous sign-ins.

To stop saving again, switch the sign-ins off: no new visitor is stored then,
but visitors with an ID can still save. To roll back the app, deploy the earlier
version; the new columns can stay.
