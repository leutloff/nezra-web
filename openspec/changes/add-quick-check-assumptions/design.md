# Design

## Context

See the [proposal](proposal.md) for the motivation and the
[assumptions spec](specs/quick-check-assumptions/spec.md) for the requirements.
What shapes the approach:

- `runQuickCheck()` returns the validated `input` next to the `result`. The
  result already holds the outcome of every step, unrounded, and the reasons.
  Only the length of a single tour is missing; `validate-input.ts` exports
  `minutesBetween()` for it.
- `lib/quick-check/constants.ts` keeps `source` as one English text with web
  addresses inside it. No code outside its test reads `source`.
- `add-quick-check-result` plans `lib/quick-check/result-view.ts`, which formats
  the values of the card, and one call of `runQuickCheck` in `QuickCheck`.
- `use-weekly-charging-window` plans `weeklyChargingWindowHours` in the result
  and takes the power of the fleet from the whole week.
- `add-quick-check-form` plans the state of the form. Until NZR-24, leaving the
  page loses the inputs. Its implementation in pull request 36 already frames
  invalid fields and both times of a wrong tour in red, but not the weekdays.

Names from changes that are not merged yet can still change.

Tried out in a scratch copy:

- The shadcn `dialog` on Base UI needs no new package and does not touch other
  files. In jsdom it opens, follows changed properties while open, closes with
  Escape and gives the focus back to its button.
- Its own close buttons carry the fixed English text "Close", and it has no
  maximum height.
- With 943,250 valid inputs and the weekly calculation, rounding the power of the
  fleet on its own gave 2,138 sums that do not add up. With decision 5, none
  did.

## Goals / Non-Goals

**Goals:** The explanation cannot differ from the decision, because it gets the
same outcome and the same constants. A new constant without a text or a source
fails `pnpm typecheck`.

**Non-Goals:** A generic formula language, a link that opens the explanation
directly, and explaining the ranges behind the presets of the industries.

## Decisions

1. **A dialog, opened by a button in the result card.** The prototype does the
   same, and the page has to fit on one screen. An expanding section would push
   the result out of view, and a page of its own would lose the inputs until
   NZR-24. The dialog is modal, so inputs change only while it is closed. Its
   content is still derived on every render and never stored.
2. **`QuickCheck` passes on the outcome it already has.** The dialog gets the
   return value of the one `runQuickCheck` call and never calls it again.
3. **Sources become `{ text: { de, en }, references: { name, url }[] }`.** The
   same type serves constants and vehicle classes. Web addresses inside a text
   would be long, not clickable, and repeated per language. The texts stay in
   `constants.ts` and not in the translation files, because a source belongs to
   its value and `label` of the vehicle classes already works this way. This
   change does not raise the version, as no value changes.
4. **`lib/quick-check/assumptions-view.ts` prepares the numbers.** A pure
   function takes the outcome, the language and the constants, and returns
   formatted values per assumption, step and rule. The translation files turn
   them into formulas, as they contain words such as "Fahrzeuge". The component
   only renders. The view takes both charging windows, the energies and the
   powers from the result and calculates none of them. Without a result, the
   same function returns the constants and no values, and the component shows a
   dash for each missing one. So names and order of the rows never change.
5. **Power of the fleet is rounded like the total power.** Both use the function
   of `result-view.ts`: one decimal, and below the limit never shown as the
   limit. For the fleet, the limit is the power available for charging. The
   function also removes floating-point noise beyond nine decimals before it
   rounds. Otherwise 29.549999999999997 kW reads "29,5" next to a total of
   "33,6". More decimals in the steps were rejected: they would show another
   value than the card.
6. **Other values in the steps:** Energies per vehicle have at most two
   decimals. Constants, inputs and the available power drop trailing zeros.
   Window, charging time, total power and weekly energy reuse the texts of the
   card. The unit `ratio` is shown as a percentage. Results stand apart from the
   formula without an equals sign, because a rounded value is not equal, and
   "= < 1 kWh" would be unreadable.
7. **Rules read `reasons` instead of comparing.** Each rule belongs to one
   `QuickCheckReason`, and is not met exactly when the reason is present. So
   floating-point tolerance stays in the calculation. The texts are typed by
   code, like the reason texts of the card. Name, compared values and state are
   separate, so that a dash can replace the last two.
8. **Own close button and scrolling.** `DialogContent` is used with
   `showCloseButton={false}` and a `DialogClose` with a translated text. The
   dialog is limited to the height of the screen, and only its body scrolls.
9. **Structure for assistive technology:** a heading per section, a description
   list for the assumptions, an ordered list for the steps, and a list for the
   rules. "Erfüllt" and "nicht erfüllt" are words beside an icon. Links to
   publications open a new tab with `rel="noreferrer"` and say so.
10. **Errors stay at the field.** The dialog opens only from its button, and
    nothing listens to errors. The red frame uses `aria-invalid` and the
    `--destructive` color of the shadcn fields. `aria-invalid` is not allowed on
    a group, so the weekdays get the same frame from a class. A red background
    was rejected, because the teal background already marks a replaced
    consumption.

### Texts

German and English, with values in braces:

- Link and title: "Annahmen und Rechenweg" / "Assumptions and calculation"
- Sections: "Annahmen", "Rechenweg", "Entscheidung", "So rechnen wir" /
  "Assumptions", "Calculation", "Decision", "How we calculate"
- Assumptions: "Limit am Netzanschluss", "Ladeleistung pro Fahrzeug", "Grundlast
  des Gebäudes", "Wirkungsgrad beim Laden", "Verbrauch" / "Grid connection
  limit", "Charging power per vehicle", "Base load of the building", "Charging
  efficiency", "Consumption"
- Consumption of the class: "Wert für {class}." / "Value for {class}."
- Adjusted consumption: "Ihre Eingabe. Wert für {class}: {value}." / "Your
  input. Value for {class}: {value}."
- Steps: "Ladefenster an einem Arbeitstag", "Energie pro Fahrzeug und Tag",
  "Energie aus dem Netz pro Fahrzeug und Tag", "Ladezeit pro Fahrzeug", "Energie
  pro Woche", "Ladefenster pro Woche", "Verfügbare Leistung zum Laden",
  "Ladeleistung der Flotte", "Gesamtleistung" / "Charging window on a work day",
  "Energy per vehicle and day", "Energy from the grid per vehicle and day",
  "Charging time per vehicle", "Energy per week", "Charging window per week",
  "Power available for charging", "Charging power of the fleet", "Total power"
- Rounding: "Die Werte sind gerundet. Gerechnet wird mit den genauen Werten." /
  "The values are rounded. The calculation uses the exact values."
- Rules, each followed by its values:
  - "Es bleibt Leistung zum Laden" / "Power is left for charging": "{available}"
  - "Jedes Fahrzeug lädt innerhalb des Ladefensters eines Arbeitstags" / "Each
    vehicle charges within the charging window of a work day": "{time} von
    {window}" / "{time} of {window}"
  - "Der Netzanschluss reicht für die Energie einer ganzen Woche" / "The grid
    connection is sufficient for the energy of a whole week": "{power}, Limit
    {limit}" / "{power}, limit {limit}"
- State of a rule: "erfüllt", "nicht erfüllt" / "met", "not met"
- Charging window: "Die gesamte Zeit außerhalb der Touren zählt als Ladezeit,
  auch die Pause zwischen zwei Touren und Tage ohne Tour. Wenn Sie zwischen zwei
  Touren nicht laden können, geben Sie eine lange Tour ein." / "All time outside
  the tours counts as charging time, also the break between two tours and days
  without tours. If you cannot charge between two tours, enter one long tour."
- Load management: "Das Ergebnis setzt ein Lastmanagement voraus. Es verteilt
  das Laden aller Fahrzeuge auf die ganze Woche." / "The result relies on load
  management. It spreads the charging of all vehicles over the whole week."
- Battery: "Ob die Batterien genug Energie speichern können, prüft der Quick
  Check nicht." / "The Quick Check does not check whether the batteries can store
  enough energy."
- No result: "Kein Ergebnis" / "No result" as in the card, and "Die Werte
  erscheinen, sobald alle Eingaben vollständig und gültig sind." / "The values
  appear as soon as all inputs are complete and valid."
- Missing value: "–"
- Close and new tab: "Schließen", "öffnet neuen Tab" / "Close", "opens a new
  tab"

### Sources

References in brackets. The web addresses stay the ones in `constants.ts`.

- Grid limit, charging power and base load: "Fester Wert" / "Fixed value"
- Charging efficiency: "Annahme: Verluste von etwa 5 bis 10 % an einer Wallbox"
  / "Assumption: losses of about 5 to 10% at a wallbox" (ADAC)
- `small-car`: "Annahme: 15,9 bis 19,9 kWh/100 km im Vergleich von Kleinwagen" /
  "Assumption: 15.9 to 19.9 kWh/100 km in a comparison of small cars" (ADAC)
- `compact-van`: "Annahme: Renault Kangoo E-Tech mit 15,5 und 24,6 kWh/100 km in
  zwei Berichten" / "Assumption: Renault Kangoo E-Tech with 15.5 and 24.6
  kWh/100 km in two reports" (Edison, Auto Bild)
- `large-van`: "Annahme: Mercedes eSprinter mit 21,9 kWh/100 km, Ford E-Transit
  mit 24 bis 26 kWh/100 km in der Stadt und 30 bis 32 kWh/100 km auf der
  Autobahn" / "Assumption: Mercedes eSprinter with 21.9 kWh/100 km, Ford
  E-Transit with 24 to 26 kWh/100 km in the city and 30 to 32 kWh/100 km on the
  motorway" (auto motor und sport, electrive)
- `refrigerated-van`: "Annahme: keine Messung gefunden, geschätzt mit 4 kWh/100
  km mehr als beim Transporter" / "Assumption: no measurement found, estimated
  at 4 kWh/100 km above the large van" (no reference)

## Risks / Trade-offs

- [Names from the three changes before this one change during their
  implementation] → Task 1.1 compares them before any code is written.
- [A visitor who recalculates with the shown values gets a slightly different
  result, up to about 2 kWh per week with 50 vehicles] → Accepted. The dialog
  says that the values are rounded.
- [Publications move or change] → The text states the range that was found, so
  the source stays readable without the link.
- [A formula is long on a narrow screen] → It wraps between its parts; value and
  unit stay together.
