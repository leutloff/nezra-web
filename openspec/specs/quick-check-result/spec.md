# quick-check-result Specification

## Purpose

Answers the fleet owner's question at a glance: whether the fleet can charge at
the depot, why not if it cannot, and which values are behind the answer.

## Requirements

### Requirement: Show the decision

The start page SHALL show the decision for the current inputs as a badge with
the text "GO" or "NO-GO" and an icon, followed by one sentence that explains it
in the chosen language. The decision MUST NOT be recognizable by color alone.

#### Scenario: Fleet can charge

- **WHEN** the form describes 3 vehicles, a tour from 04:00 to 12:00, 120 km per
  day and 22 kWh/100 km
- **THEN** the badge says "GO"
- **AND** the sentence is "Die Fahrzeuge können in der verfügbaren Zeit im Depot
  geladen werden."
- **AND** no reason is shown

#### Scenario: Fleet cannot charge

- **WHEN** the form describes 10 vehicles, a tour from 07:00 to 17:00 on all 7
  days, 250 km per day and 26 kWh/100 km
- **THEN** the badge says "NO-GO"
- **AND** the sentence is "Die Fahrzeuge können so nicht im Depot geladen
  werden."

#### Scenario: Result when the page opens

- **GIVEN** the initial industries are stored
- **WHEN** a visitor opens `/`
- **THEN** the page shows the result for the preselected industry
  "Pflegedienst", which is GO

### Requirement: Name every reason

For NO-GO, the result SHALL list every reason of the decision in plain words, in
the order of the calculation. The texts MUST NOT show reason codes.

#### Scenario: Grid limit exceeded

- **WHEN** the form describes 10 vehicles, a tour from 07:00 to 17:00 on all 7
  days, 250 km per day and 26 kWh/100 km
- **THEN** the only reason is "Die Gesamtleistung muss unter dem Limit von 44 kW
  am Netzanschluss bleiben."

#### Scenario: Charging window too short

- **WHEN** the form describes 1 vehicle, a tour from 06:00 to 22:00, 300 km per
  day and 30 kWh/100 km
- **THEN** the only reason is "Das Ladefenster ist zu kurz: Jedes Fahrzeug
  braucht 9 h 6 min zum Laden, hat aber nur 8 h Zeit."

#### Scenario: Two reasons

- **WHEN** the form describes 10 vehicles, a tour from 06:00 to 22:00 on all 7
  days, 300 km per day and 30 kWh/100 km
- **THEN** the result lists first the charging window and then the grid limit

#### Scenario: No capacity left

- **GIVEN** a base load of 44 kW instead of 4 kW
- **WHEN** the result for a valid check is shown
- **THEN** one reason is "Das Gebäude braucht bereits die gesamte Leistung des
  Netzanschlusses. Zum Laden bleibt nichts übrig."

### Requirement: Power against the grid limit

The result SHALL show the total power and the grid limit as text and as a bar
with a marker at the limit. The bar MUST stay left of the marker below the limit
and reach it at the limit. Its scale ends at 125 % of the limit; more power
fills the whole bar. Only a power that is not below the limit MUST be shown in
the warning color.

#### Scenario: Power below the limit

- **WHEN** the total power is 9.5 kW
- **THEN** the text is "9,5 von 44 kW" and the bar ends left of the marker

#### Scenario: Power at the limit

- **WHEN** the total power is exactly 44 kW
- **THEN** the text is "44,0 von 44 kW", the bar ends at the marker and has the
  warning color

#### Scenario: Power beyond the scale

- **WHEN** the total power is 129 kW
- **THEN** the text is "129,0 von 44 kW" and the bar is full but not wider than
  its track

#### Scenario: NO-GO for another reason

- **WHEN** the decision is NO-GO only because the charging window is too short,
  with a total power of 16.5 kW
- **THEN** the bar does not have the warning color

### Requirement: Four values

The result SHALL show total power, charging window, charging time per vehicle
and energy per week, each with a label and a unit, for GO and for NO-GO. Numbers
MUST use the format of the chosen language.

#### Scenario: Typical bakery

- **WHEN** the form shows the preset values of "Bäckerei"
- **THEN** the values are "Gesamtleistung" 8,4 kW, "Ladefenster" 16 h, "Ladezeit
  pro Fahrzeug" 2 h 40 min and "Energie pro Woche" 528 kWh

#### Scenario: Large numbers in both languages

- **WHEN** the energy per week is 3611.11 kWh
- **THEN** the result shows "3.611 kWh" in German and "3,611 kWh" in English

### Requirement: Rounding never contradicts the decision

Power SHALL be rounded to one decimal, but a power below the limit MUST NOT be
shown as the limit; it is shown as the next lower value instead. Times are shown
in hours and minutes, and the charging time MUST be rounded up to the next full
minute. The energy per week is rounded to whole kWh, and less than 1 kWh is
shown as "< 1 kWh".

#### Scenario: Power just below the limit

- **WHEN** the form describes 4 vehicles, a tour from 08:00 to 22:00 on all 7
  days, 299.97 km per day and 30 kWh/100 km, which needs 43.996 kW
- **THEN** the decision is GO and the total power is shown as "43,9 kW"

#### Scenario: Charging time just above the window

- **WHEN** the form describes 1 vehicle, a tour from 06:00 to 22:00, 264.1 km
  per day and 30 kWh/100 km, which needs 8.003 hours
- **THEN** the decision is NO-GO, the charging time is shown as "8 h 1 min" and
  the charging window as "8 h"

#### Scenario: Charging time equals the window

- **WHEN** the same form describes 264 km per day
- **THEN** the decision is GO, and charging time and charging window are both
  shown as "8 h"

#### Scenario: Very small fleet energy

- **WHEN** the energy per week is 0.01 kWh
- **THEN** it is shown as "< 1 kWh"

### Requirement: Live update

The result SHALL follow every change of the inputs without a button and without
loading the page again. Assistive technology MUST announce a changed decision
without a change of focus, but not every changed value.

#### Scenario: From GO to NO-GO

- **GIVEN** the form shows the preset values of "Bäckerei" and the result is GO
- **WHEN** the visitor changes the number of vehicles to 28
- **THEN** the result is NO-GO with a total power of "45,1 kW"
- **AND** the visitor did not have to leave the field

#### Scenario: Weekdays

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor removes Saturday
- **THEN** the energy per week is 440 kWh and the total power is 7,4 kW
- **AND** charging window and charging time per vehicle stay the same

#### Scenario: Another industry

- **GIVEN** the result for "Bäckerei" is shown
- **WHEN** the visitor chooses "Metzgerei"
- **THEN** the result shows a total power of "7,3 kW"

#### Scenario: Announce only a changed decision

- **GIVEN** the result is GO
- **WHEN** the visitor changes the kilometers and the result stays GO
- **THEN** the announced text does not change

### Requirement: No result for incomplete or invalid input

While any input is missing or invalid, the result SHALL show "Kein Ergebnis" in
German or "No result" in English, a sentence that all inputs must be complete
and valid, and a dash in place of every number that depends on the inputs. It
MUST NOT show a decision, a reason or a value then, also not one of an earlier
result. It MUST NOT open a dialog.

#### Scenario: Invalid input

- **GIVEN** the form shows the preset values of "Bäckerei" and the result is GO
- **WHEN** the visitor changes the number of vehicles to 51
- **THEN** the result shows "Kein Ergebnis" instead of GO, and a dash for each of
  the four values
- **AND** this happens even before the visitor leaves the field

#### Scenario: Input corrected

- **GIVEN** the result shows "Kein Ergebnis" because of 51 vehicles
- **WHEN** the visitor changes the number of vehicles to 3
- **THEN** the result is GO with a total power of "8,4 kW"

#### Scenario: Second tour without times

- **GIVEN** the form shows one tour and a result
- **WHEN** the visitor adds a second tour
- **THEN** the result shows "Kein Ergebnis" until both of its times are valid

#### Scenario: Form without industries

- **GIVEN** the industries cannot be loaded
- **WHEN** a visitor opens `/`
- **THEN** the result shows "Kein Ergebnis"
- **WHEN** the visitor fills in all inputs with valid values
- **THEN** the result shows a decision

### Requirement: Result in both languages

Switching the language SHALL keep the result and show its texts, numbers and
units in the new language.

#### Scenario: Switch to English

- **GIVEN** the form describes 1 vehicle, a tour from 06:00 to 22:00 on all 7
  days, 300 km per day and 30 kWh/100 km
- **WHEN** the visitor switches to English
- **THEN** the badge still says "NO-GO"
- **AND** the reason is "The charging window is too short: each vehicle needs
  9 h 6 min to charge but has only 8 h."
- **AND** the total power is shown as "16.5 kW"
