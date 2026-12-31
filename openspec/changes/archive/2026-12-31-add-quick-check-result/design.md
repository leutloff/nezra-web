# Design

## Context

See the [proposal](proposal.md) for the motivation and the
[result spec](specs/quick-check-result/spec.md) for the requirements. What
shapes the approach:

- `runQuickCheck(input)` in `lib/quick-check/run-quick-check.ts` returns either
  `{ ok: true, input, result }` or `{ ok: false, errors }`. It is pure and fast,
  so it can run on every render, in the browser and on the server.
- The result holds unrounded numbers, the decision and reason codes. The
  decision allows for floating-point errors with `TOLERANCE` (1e-9), which the
  module does not export.
- `add-quick-check-form` plans a `QuickCheck` component that owns the inputs and
  calls `validateInput` on every change, and `toQuickCheckInput()`, which turns
  the inputs into the data for the calculation.
- `add-ui-foundation` plans `useLanguage()`, typed translation files and the
  shadcn default colors, including `--destructive` for errors.

- `use-weekly-charging-window` makes the total power an average over the week. A
  charging window and a charging time are still those of one work day.

Names from changes that are not implemented yet can still change.

The rounding was tried out with the real calculation and 3.9 million valid
inputs. With conventional rounding, 644 of them showed a power that contradicts
the decision, and 522 a charging time with two decimals that does. With the
rules below, none did. The rule for power was tried again with 943,250 inputs
and the total power of `use-weekly-charging-window`, also without a
contradiction.

## Goals / Non-Goals

**Goals:** All rules for display are pure functions that tests can call without
rendering. NZR-23 can add its link and NZR-24 a saved check without changing how
the result is built.

**Non-Goals:** Charts beyond the one bar, animations, new brand colors, tips on
how to turn a NO-GO into a GO, and showing a result from storage.

## Decisions

1. **One call for result and errors.** `QuickCheck` calls
   `runQuickCheck(toQuickCheckInput(values))` once per render and uses its
   errors for the form and its result for the card. This replaces the separate
   call of `validateInput`, so form and result cannot disagree. The outcome is
   derived, not stored, so there is no old result to clear.
2. **`lib/quick-check/result-view.ts` prepares the display.** One function takes
   the result, the language and the constants. It returns the formatted values,
   the fill of the bar and the position of the marker. The component only
   renders them, as the issue asks. The grid limit comes from the constants, not
   from a text or a component.
3. **Power has one decimal, with one exception.** If `GRID_LIMIT_EXCEEDED` is
   not among the reasons but the rounded power reaches the limit, the shown
   value is the limit minus 0.1. Alternatives:
   - Always rounding down is simpler, but shows 55.59 kW as 55.5 and would not
     match the calculation steps of NZR-23.
   - More decimals only move the problem.
   - "Unter 44 kW" is a second format for a rare case.
4. **Times are hours and minutes, charging time rounded up.** The window is
   always a multiple of 5 minutes, so it is exact. A charging time longer than
   the window is therefore always shown as longer, and one that fits never is.
   With two decimals, 8.003 h would read "8,00 h" next to a window of "8 h" in a
   NO-GO. The rounding subtracts the same `TOLERANCE` before rounding up, which
   `run-quick-check.ts` exports for this. Otherwise a floating-point error could
   add a minute. Owners also read "2 h 40 min" more easily than "2,67 h".
5. **`Intl.NumberFormat` with `de-DE` and `en-GB`** formats the numbers. Value
   and unit are joined by a no-break space.
6. **The bar is decoration.** The text "9,5 von 44 kW" says the same, so the bar
   is hidden from assistive technology. A `progressbar` role, as in the
   prototype, would be wrong, because nothing progresses. The scale ends at
   125 % of the limit, which puts the marker at 80 % as in the prototype.
7. **Colors come from the foundation.** GO uses `--primary`, NO-GO and a bar at
   or above the limit use `--destructive`, and no result uses the muted
   background. Its text is darker than `--muted-foreground`, which has a contrast
   of less than 4.5:1 there.
   The bar follows the reason `GRID_LIMIT_EXCEEDED` and not the decision: a red
   bar at 16.5 of 44 kW would point to the wrong cause. The gradients, the red
   `#C0392B` and the amber level of the prototype are left out, because
   `AGENTS.md` leaves other colors for later.
8. **No result keeps the shape of the card.** The badge says "Kein Ergebnis",
   the four labels stay with a dash as value, and the bar is empty. The card
   does not jump while the visitor types. Graying out the last result was
   rejected: it needs stored state, and a gray GO is still a GO at first glance.
   The sentence names no field, because the form shows an error only after the
   visitor has left the field.
9. **Only the badge is a live region.** It has `role="status"` and is always
   present, so a screen reader announces a new decision and nothing while it
   stays the same. With the reasons or values inside, every keystroke would be
   read out.
10. **Reason texts are typed by code.** The translation files hold a text for
    every `QuickCheckReason`, so a new code fails `pnpm typecheck` until both
    languages have one. Texts with values are functions of the formatted values.
    The text for the grid limit says that the power "must stay below" it,
    because exactly 44 kW is a NO-GO too.
11. **The card is a labeled section with a heading "Ergebnis" / "Result"** for
    assistive technology only, as the badge already dominates visually. It
    stands to the right of the form on wide screens and below it otherwise.

### Texts

German and English, with values in braces:

- GO: "Die Fahrzeuge können in der verfügbaren Zeit im Depot geladen werden." /
  "The vehicles can be charged at the depot in the available time."
- NO-GO: "Die Fahrzeuge können so nicht im Depot geladen werden." / "The
  vehicles cannot be charged at the depot this way."
- `VEHICLE_WINDOW_TOO_SHORT`: "Das Ladefenster ist zu kurz: Jedes Fahrzeug
  braucht {time} zum Laden, hat aber nur {window} Zeit." / "The charging window
  is too short: each vehicle needs {time} to charge but has only {window}."
- `GRID_LIMIT_EXCEEDED`: "Die Gesamtleistung muss unter dem Limit von {limit} am
  Netzanschluss bleiben." / "The total power must stay below the grid connection
  limit of {limit}."
- `NO_CAPACITY_LEFT`: "Das Gebäude braucht bereits die gesamte Leistung des
  Netzanschlusses. Zum Laden bleibt nichts übrig." / "The building already needs
  all the power of the grid connection. Nothing is left for charging."
- No result: "Kein Ergebnis" / "No result", with "Das Ergebnis erscheint, sobald
  alle Eingaben vollständig und gültig sind." / "The result appears as soon as
  all inputs are complete and valid."
- Bar: "Leistung am Netzanschluss", "{power} von {limit}" / "Power at the grid
  connection", "{power} of {limit}"
- Values: "Gesamtleistung", "Ladefenster", "Ladezeit pro Fahrzeug", "Energie pro
  Woche" / "Total power", "Charging window", "Charging time per vehicle",
  "Energy per week"

## Risks / Trade-offs

- [The names from `add-ui-foundation` and `add-quick-check-form` change during
  their implementation] → Task 1.1 compares them before any code is written.
- [A power just below the limit is shown up to 0.1 kW too low] → Accepted. The
  decision uses the exact value.
- [The result disappears for a moment while the visitor replaces a number] →
  Accepted. The issue forbids an outdated result, and the card keeps its shape.
- [A GO holds only with load management, but the card does not say so] → NZR-23
  adds the assumptions to this card.
- [A visitor cannot trigger `NO_CAPACITY_LEFT`] → The card is tested with a
  result calculated from a base load of 44 kW.
