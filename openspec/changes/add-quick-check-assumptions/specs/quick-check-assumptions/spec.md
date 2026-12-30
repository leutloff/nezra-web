# Spec Delta

## Purpose

Lets fleet owners check how the Quick Check reached its answer: which values are
assumed, where they come from, and how the result follows from their inputs.

## ADDED Requirements

### Requirement: Open the explanation

The result SHALL offer "Annahmen und Rechenweg" in German or "Assumptions and
calculation" in English, which opens the explanation over the page. The visitor
MUST be able to close it with a button or the Escape key and then continue at
the same place with unchanged inputs. All of it MUST work with the keyboard and
be named for assistive technology in the chosen language.

#### Scenario: Open and close

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor opens "Annahmen und Rechenweg"
- **THEN** a dialog with this name shows the explanation
- **WHEN** they close it with the button "Schließen" or the Escape key
- **THEN** the dialog is gone and the focus is back on "Annahmen und Rechenweg"
- **AND** the form still shows the same values

#### Scenario: Explanation longer than the screen

- **WHEN** the explanation does not fit on the screen
- **THEN** the visitor can scroll within it, and title and close button stay
  reachable

### Requirement: List every assumption with its source

The explanation SHALL list the grid connection limit, the charging power per
vehicle, the base load, the charging efficiency and the consumption, each with
its value, its unit and its source. The values and sources MUST be those the
calculation uses. Publications MUST be links that leave the page and its inputs
open.

#### Scenario: Assumptions of the bakery

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor opens the explanation
- **THEN** it lists "Limit am Netzanschluss" 44 kW, "Ladeleistung pro Fahrzeug"
  11 kW, "Grundlast des Gebäudes" 4 kW, "Wirkungsgrad beim Laden" 90 % and
  "Verbrauch" 22 kWh/100 km
- **AND** each has a source that is not empty

#### Scenario: Open a publication

- **WHEN** the visitor follows the link "ADAC" at the charging efficiency
- **THEN** the study opens in a new tab

#### Scenario: Changed constant

- **GIVEN** a base load of 10 kW instead of 4 kW
- **WHEN** the explanation for a valid check is shown
- **THEN** the assumption and the steps both show a base load of 10 kW

### Requirement: Origin of the consumption

The source of the consumption SHALL name the vehicle class and the source of its
value. When the visitor entered another consumption than the value of the class,
the explanation MUST say that it is their own value and also name the value of
the class.

#### Scenario: Value of the class

- **GIVEN** the vehicle class is "Kleintransporter" with 22 kWh/100 km
- **WHEN** the visitor opens the explanation
- **THEN** the source names "Kleintransporter" and the publications "Edison" and
  "Auto Bild"

#### Scenario: Adjusted value

- **GIVEN** the vehicle class is "Kleintransporter" and the consumption was
  changed to 25 kWh/100 km
- **WHEN** the visitor opens the explanation
- **THEN** the consumption is 25 kWh/100 km with the source "Ihre Eingabe"
- **AND** the source also names 22 kWh/100 km as the value for
  "Kleintransporter"

### Requirement: Show the calculation steps

The explanation SHALL show these steps in this order, each with its name, its
formula filled with the current values, and its result: charging window, energy
per vehicle and day, energy from the grid per vehicle and day, charging time per
vehicle, power available for charging, charging power of the fleet, total power,
and energy per week.

#### Scenario: Steps of the bakery

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor opens the explanation
- **THEN** the steps are:
  1. "24 h − 8 h (04:00–12:00)" with 16 h
  2. "120 km × 22 kWh/100 km" with 26,4 kWh
  3. "26,4 kWh ÷ 90 %" with 29,33 kWh
  4. "29,33 kWh ÷ 11 kW" with 2 h 40 min
  5. "44 kW − 4 kW" with 40 kW
  6. "3 Fahrzeuge × 29,33 kWh ÷ 16 h" with 5,5 kW
  7. "4 kW + 5,5 kW" with 9,5 kW
  8. "3 Fahrzeuge × 29,33 kWh × 6 Tage" with 528 kWh

#### Scenario: Two tours

- **GIVEN** the form shows the preset values of "Pflegedienst"
- **WHEN** the visitor opens the explanation
- **THEN** the first step is "24 h − 4 h (06:00–10:00) − 4 h (16:00–20:00)" with
  16 h

#### Scenario: One vehicle and one day

- **WHEN** the explanation is shown for 1 vehicle and 1 weekday
- **THEN** the steps say "1 Fahrzeug" and "1 Tag"

### Requirement: Show which rules decide

The explanation SHALL show the decision and the three rules behind it, each with
the compared values and whether it is met: power is left for charging, the
charging time is not longer than the charging window, and the total power is
below the grid connection limit. Whether a rule is met MUST come from the
reasons of the decision and MUST NOT be recognizable by color alone.

#### Scenario: All rules met

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor opens the explanation
- **THEN** all three rules are "erfüllt" and the decision is "GO"

#### Scenario: One rule not met

- **WHEN** the explanation is shown for 1 vehicle, a tour from 06:00 to 22:00,
  300 km per day and 30 kWh/100 km
- **THEN** only the rule for the charging time is "nicht erfüllt", with 9 h 6 min
  against 8 h, and the decision is "NO-GO"

### Requirement: Values agree with the result

A value that the result also shows SHALL read the same in the explanation. The
shown base load and the shown power of the fleet MUST add up to the shown total
power. The explanation MUST say that shown values are rounded and that the
calculation uses the exact ones.

#### Scenario: Power just below the limit

- **WHEN** the explanation is shown for 4 vehicles, a tour from 08:00 to 22:00,
  299.97 km per day and 30 kWh/100 km, which needs 43.996 kW
- **THEN** the step for the total power is "4 kW + 39,9 kW" with 43,9 kW
- **AND** the rule for the limit is "erfüllt"

#### Scenario: Rounding error of the computer

- **WHEN** the power of the fleet is 29.549999999999997 kW and the total power
  33.55 kW
- **THEN** they are shown as 29,6 kW and 33,6 kW

### Requirement: Explain the rules of the calculation

The explanation SHALL state, for every check, that all time outside the tours
counts as charging time, including the break between two tours; that an owner who
cannot charge in between can enter one long tour; that the result relies on load
management, which spreads the charging over the whole charging window; and that
battery capacity is not checked.

#### Scenario: Read the rules

- **WHEN** the visitor opens the explanation for one tour or for two tours
- **THEN** it states all four points

### Requirement: Follow the inputs

The explanation SHALL always show the current inputs and their result. While any
input is missing or invalid, it MUST show neither consumption, step, rule result
nor decision, but the four constants, the rules of the calculation, and a
sentence that all inputs must be complete and valid.

#### Scenario: Changed input

- **GIVEN** the visitor opened and closed the explanation for "Bäckerei"
- **WHEN** they change the number of vehicles to 25 and open it again
- **THEN** the step for the fleet starts with "25 Fahrzeuge", the total power is
  49,8 kW and the rule for the limit is "nicht erfüllt"

#### Scenario: Invalid input

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor changes the number of vehicles to 51 and opens the
  explanation
- **THEN** it shows the four constants with their sources and says "Der
  Rechenweg erscheint, sobald alle Eingaben vollständig und gültig sind."
- **AND** it shows no step and no decision

### Requirement: Explanation in both languages

The explanation SHALL show all its texts, sources, numbers and units in the
chosen language. Names of publications are the same in both.

#### Scenario: English

- **GIVEN** the visitor switched to English and the form shows the preset values
  of "Bakery"
- **WHEN** they open "Assumptions and calculation"
- **THEN** the third step is "26.4 kWh ÷ 90%" with 29.33 kWh
- **AND** every source is in English and the button to close says "Close"
