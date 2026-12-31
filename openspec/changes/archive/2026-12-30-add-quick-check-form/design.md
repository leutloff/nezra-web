# Design

## Context

See the [proposal](proposal.md) for motivation and settled decisions, and the
[form spec](specs/quick-check-form/spec.md) for requirements. What shapes the
approach:

- `validateInput(data: unknown)` in `lib/quick-check/validate-input.ts` returns
  one `{ field, code }` per invalid field, such as `tours.1` with
  `OVERLAPPING_TOURS`. It accepts times only as `06:00` in 5-minute steps, and
  `workDaysPerWeek` as a number.
- The Server Actions of NZR-19 take the same input, plus `industryId` and with
  `workDays` as ISO days in place of `workDaysPerWeek`.
- `listIndustries()` returns `null` on failure and an empty list when nothing is
  stored. The database guarantees valid presets.
- `add-ui-foundation` provides `useLanguage()`, the translation files and
  shadcn/ui on Base UI.

Tried out in the scratch copy of `add-ui-foundation`, in Chromium and jsdom:

- `router.refresh()` loads the industries again and keeps what the visitor
  typed.
- `<input type="time" step="300">` still lets a visitor type 04:03 and then has
  exactly this value. A partly filled time has the value `""`.
- The shadcn components `alert-dialog`, `field`, `input` and `native-select`
  can be operated in the existing test setup, including cancel and confirm.

## Goals / Non-Goals

**Goals:** All rules of the form are pure functions that tests can call without
rendering. NZR-22 can show a live result, and NZR-24 can save and restore the
form, without changing how the form works.

**Non-Goals:** A form library, a generic list of tours, saving inputs in the
browser until NZR-24, and icons for industries. The prototype has icons, but the
table has no column for them, and an admin can add industries.

## Decisions

1. **The form keeps what the visitor typed as text.** `FormValues` holds
   `tours`, `kmPerDay`, `vehicleCount` and `consumption` as strings, `workDays`
   as sorted ISO days, and `vehicleClassId`, which may be empty.
   `toQuickCheckInput()` turns this into the input of `validateInput`. Numbers
   in the state would lose invalid input such as "12a", which the visitor must
   be able to see and correct.
2. **Number fields are text fields with `inputMode="decimal"`** or `"numeric"`
   for the vehicles. In a field of type `number`, the browser's language and not
   the page's decides whether "22,5" is valid, and invalid text reads as empty.
   `parseNumber()` accepts an optional minus, digits, and a comma or point with
   one or two decimals. "1.000" is therefore an error, not 1 km. Negative
   numbers parse, so they get the message about the limits.
3. **Times use the browser's time field with a step of 5 minutes.** It offers a
   picker and keyboard input for free. Whether it shows 24 hours depends on the
   browser, not on the page. Two select boxes per time would avoid that but need
   four more controls per tour. The step does not stop a visitor from typing
   04:03, so `validateInput` stays responsible.
4. **`validateInput` is the only source of errors.** The form runs it on every
   change and shows an error only for fields the visitor has left, and for
   weekdays after a change. The two errors that concern a whole tour
   (`INVALID_WINDOW`, `OVERLAPPING_TOURS`) appear once one of the tour times was
   left. Filling from an industry clears this memory, and so does adding or
   removing the second tour for the times of that tour.
5. **`lib/quick-check/form-values.ts` holds the logic, a reducer the state.**
   The module has `emptyFormValues`, `fromIndustry()`, `toQuickCheckInput()`,
   `parseNumber()` and `isEdited()`. A `QuickCheck` component owns the chosen
   industry, the values and the visited fields, and renders the three cards.
   NZR-22 adds the result beside them and calls `runQuickCheck` with the same
   input. A form library would add a second validation model next to
   `validateInput`.
6. **"Edited" is a comparison, not a flag.** `isEdited()` compares the current
   inputs with the preset of the chosen industry, or with the empty form if none
   is chosen. Numbers are compared after parsing, so "120,0" equals 120. A flag
   would warn although the visitor had already undone the change.
7. **The warning is a shadcn alert dialog.** The new industry is stored as
   pending until the visitor confirms. Cancel, the initial focus and Escape all
   lead to keeping the values.
8. **Industries are buttons with `aria-pressed`.** Radio buttons would change
   the selection with every arrow key and open the warning on the way to
   another industry. Weekdays are buttons too, with the short name visible and
   the full name for assistive technology.
9. **The vehicle class is a native select.** It has four options, works with
   every input device, and needs no portal. Without industries, it starts with
   an empty option "Bitte wählen".
10. **The badge compares with the class value and appears for any difference**,
    also for invalid text, so that the reset is available exactly when it helps.
    Without a vehicle class there is neither badge nor reset.
11. **`Industry` gets the names the calculation already uses:** `tours`,
    `kmPerDay`, `workDays`, `vehicleCount` and `vehicleClassId`. The code that
    turns four time columns into `tours` moves from
    `lib/backend/supabase/quick-checks.ts` into
    `lib/backend/supabase/tours.ts`, and both modules use it. `source` is not
    read, because no screen shows it.
12. **Trying again uses `router.refresh()`.** The page is rendered again on the
    server and the form receives the new list as a property. If nothing is
    chosen and the form is still empty, it takes the first industry; otherwise
    it keeps the values and chooses none. A Server Action for reading would be a
    second way to load the same data. The button is disabled while loading and
    says so. An empty list gets no button, because trying again would not help.
13. **Error texts are typed by code.** The translation files hold a text for
    every `QuickCheckErrorCode`, and for `OUT_OF_RANGE` one per number field
    that names its limits. A new code therefore fails `pnpm typecheck` until
    both languages have a text. No weekday arrives as `OUT_OF_RANGE` for
    `workDaysPerWeek` and gets its own text.
14. **A replaced consumption gets a quiet, lasting notice at the field.** A
    light teal background catches the eye, and the line below says what was
    lost: "Auf Klassenwert gesetzt, vorher 25". Details:
    - A dialog or a toast would interrupt or appear far from the field. Bold
      text or color alone would show that something changed, but not what, and
      would miss visitors who do not see the difference.
    - There is no timer and no animation. The notice waits until the visitor
      looks at the field, needs no click, and leaves with the next edit or reset
      of the consumption or with a new industry.
    - The state holds the replaced text, or nothing. A further class change
      keeps it, because arrow keys in a closed select can pass through several
      classes, and the visitor's own value is still the one they lost.
    - It appears only when a number was replaced by a different one. An empty or
      invalid field contains nothing worth naming. Without a previous class, any
      number the visitor entered counts as adjusted.
    - The text sits in an element with `role="status"` that is always present,
      so screen readers announce it without moving the focus.
    - The background uses the base color with low opacity, so no new brand color
      is needed.

## Risks / Trade-offs

- [The limits appear in the error texts and in `validateInput`] → A test checks
  that each text for `OUT_OF_RANGE` names limits that `validateInput` accepts,
  and that it rejects the next value outside them.
- [An English browser shows times with AM and PM on the German page] → Accepted
  for the MVP; the value is the same.
- [A refresh loses the inputs until NZR-24] → No result can be saved before
  either. The proposal names it.
- [Without industries, a check cannot be saved, because
  `createQuickCheck` needs an industry] → NZR-24 has to handle this state. Its
  issue needs a note.
- [An admin changes a preset while a visitor has the page open] → The form keeps
  the values it loaded. The next page load shows the new ones.

## Open Questions

- What does saving do for a check without an industry? NZR-24 decides. The form
  exposes that no industry is chosen, which supports any answer.
