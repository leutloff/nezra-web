# quick-check-form Specification

## Purpose

Lets a fleet owner describe their fleet for the Quick Check: an industry fills
in typical values, and the visitor adjusts tour and vehicles to their business.

## Requirements

### Requirement: Fill the form from an industry

Choosing an industry SHALL fill all inputs with its preset values: tours,
kilometers per day, weekdays, number of vehicles and vehicle class. The
consumption MUST get the value of that vehicle class. The form SHALL mark the
chosen industry, also for assistive technology.

#### Scenario: Choose the bakery

- **GIVEN** the form shows the unchanged values of "Pflegedienst"
- **WHEN** the visitor chooses "Bäckerei"
- **THEN** the form shows one tour from 04:00 to 12:00, 120 km, Monday to
  Saturday, 3 vehicles, "Kleintransporter" and 22 kWh/100 km
- **AND** "Bäckerei" is marked as chosen

#### Scenario: Choose an industry with two tours

- **GIVEN** the form shows the unchanged values of "Bäckerei"
- **WHEN** the visitor chooses "Pflegedienst"
- **THEN** the form shows a first tour from 06:00 to 10:00 and a second tour
  from 16:00 to 20:00

### Requirement: Preselected industry

When the page opens with stored industries and no saved check is restored, the
first industry SHALL be chosen and fill the form.

#### Scenario: Open the page

- **GIVEN** the initial industries are stored
- **WHEN** a visitor without a saved check opens `/`
- **THEN** "Pflegedienst" is marked as chosen
- **AND** the form shows its preset values and no error

#### Scenario: Open the page with a saved check

- **GIVEN** the initial industries are stored
- **WHEN** a visitor with a saved check for "Bäckerei" opens `/`
- **THEN** "Bäckerei" is marked as chosen and "Pflegedienst" is not

### Requirement: Tour inputs

The form SHALL offer the start and end of the tour as times in 5-minute steps,
the kilometers per day and vehicle, and each day of the week as a separate
choice. A tour MAY cross midnight. With two tours, the form MUST say that the
kilometers cover both.

#### Scenario: Change the weekdays

- **GIVEN** the form shows the preset values of "Handwerk", Monday to Friday
- **WHEN** the visitor adds Saturday and removes Monday
- **THEN** exactly Tuesday to Saturday are chosen

#### Scenario: Tour across midnight

- **GIVEN** the form shows one tour
- **WHEN** the visitor enters a tour from 22:00 to 02:00
- **THEN** the form shows no error for the tour

### Requirement: Optional second tour

The form SHALL let the visitor add a second tour when there is one, and remove
it when there are two. A new second tour MUST start with empty times, because
the form has no typical values for it. The form MUST NOT offer a third tour.

#### Scenario: Add a second tour

- **GIVEN** the form shows one tour from 04:00 to 12:00
- **WHEN** the visitor adds a second tour
- **THEN** the form shows empty times for the second tour and no error
- **AND** the first tour is unchanged
- **AND** the form offers to remove the second tour, but not to add another

#### Scenario: Remove the second tour

- **GIVEN** the form shows tours from 06:00 to 10:00 and from 16:00 to 20:00
- **WHEN** the visitor removes the second tour
- **THEN** the form shows only the tour from 06:00 to 10:00
- **AND** the form offers to add a second tour

### Requirement: Vehicle inputs

The form SHALL offer the number of vehicles, the vehicle class with all classes
by their names in the chosen language, and the consumption in kWh/100 km.
Choosing another vehicle class MUST set the consumption to the value of that
class.

#### Scenario: Change the vehicle class

- **GIVEN** the vehicle class is "Kleintransporter" and the consumption was
  changed to 25 kWh/100 km
- **WHEN** the visitor chooses "Transporter"
- **THEN** the consumption is 26 kWh/100 km
- **AND** the badge "angepasst" is not shown

### Requirement: Notice about a replaced consumption

When choosing a vehicle class replaces a consumption that differs from the value
of the previous class, the form SHALL highlight the field and show a notice next
to it that names the replaced value. The notice MUST NOT rely on color alone,
need a confirmation or move the focus. Assistive technology MUST announce it. It
stays until the visitor edits or resets the consumption or changes the industry.

#### Scenario: Adjusted value replaced

- **GIVEN** the vehicle class is "Kleintransporter" and the consumption was
  changed to 25 kWh/100 km
- **WHEN** the visitor chooses "Transporter"
- **THEN** the consumption is 26 and its field is highlighted
- **AND** a notice next to it says "Auf Klassenwert gesetzt, vorher 25"
- **AND** the focus stays on the vehicle class

#### Scenario: Class value replaced

- **GIVEN** the vehicle class is "Kleintransporter" with 22 kWh/100 km
- **WHEN** the visitor chooses "Transporter"
- **THEN** the consumption is 26, without a highlight or a notice

#### Scenario: Several class changes in a row

- **GIVEN** the notice names the previous value 25
- **WHEN** the visitor chooses "Kühltransporter"
- **THEN** the consumption is 30 and the notice still names 25

#### Scenario: Continue after the notice

- **GIVEN** the field is highlighted and shows the notice
- **WHEN** the visitor edits the consumption
- **THEN** highlight and notice disappear

#### Scenario: Value stays the same

- **GIVEN** the vehicle class is "Kleintransporter" and the consumption was
  changed to 26 kWh/100 km
- **WHEN** the visitor chooses "Transporter"
- **THEN** the consumption is still 26, without a highlight or a notice

#### Scenario: Notice in English

- **GIVEN** the notice names the previous value 25 in German
- **WHEN** the visitor switches to English
- **THEN** the notice says "Set to class value, previously 25"

### Requirement: Adjusted consumption

When the consumption differs from the value of the vehicle class, the form SHALL
show the badge "angepasst" in German or "adjusted" in English and a button that
resets the consumption to the value of the class.

#### Scenario: Adjust and reset

- **GIVEN** the vehicle class is "Kleintransporter" with 22 kWh/100 km
- **WHEN** the visitor changes the consumption to 25
- **THEN** the badge "angepasst" and the reset button appear
- **WHEN** the visitor uses the reset button
- **THEN** the consumption is 22 and badge and button disappear

#### Scenario: Reset an invalid consumption

- **GIVEN** the vehicle class is "Kleintransporter" and the visitor cleared the
  consumption
- **WHEN** the visitor uses the reset button
- **THEN** the consumption is 22 and the form shows no error for it

### Requirement: Number format

Number fields SHALL accept a comma or a point before the decimals, in both
languages. Text that is not a number with at most two decimals MUST be reported
as an error and never read as another number.

#### Scenario: Decimal comma and decimal point

- **GIVEN** the form is in either language
- **WHEN** the visitor enters a consumption of "22,5" or "22.5"
- **THEN** the form reads 22.5 kWh/100 km and shows no error

#### Scenario: Thousands separator

- **GIVEN** the form is in German
- **WHEN** the visitor enters "1.000" kilometers per day and leaves the field
- **THEN** the field shows an error
- **AND** the form does not read the value as 1 km

### Requirement: Errors next to the field

The form SHALL show an error for every invalid input next to its field, in the
chosen language and linked to the field for assistive technology. It MUST keep
what the visitor typed. An error appears once the visitor has left the field or
changed the weekdays, and disappears as soon as the value is valid.

#### Scenario: Value outside the limits

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor changes the number of vehicles to 51 and leaves the field
- **THEN** an error next to the field names the limits 1 and 50
- **AND** the field still shows 51
- **WHEN** the visitor changes the number to 50
- **THEN** the error disappears

#### Scenario: Time outside the 5-minute steps

- **GIVEN** the form shows one tour from 04:00 to 12:00
- **WHEN** the visitor changes the start to 04:03 and leaves the field
- **THEN** an error next to the start asks for a time in 5-minute steps

#### Scenario: Start equals end

- **GIVEN** the form shows one tour from 04:00 to 12:00
- **WHEN** the visitor changes the end to 04:00 and leaves the field
- **THEN** an error next to the tour says that start and end must differ

#### Scenario: Tours without a break

- **GIVEN** the form shows tours from 06:00 to 10:00 and from 16:00 to 20:00
- **WHEN** the visitor changes the start of the second tour to 09:00 and leaves
  the field
- **THEN** an error next to the second tour asks for a break between the tours

#### Scenario: No weekday

- **GIVEN** only Monday is chosen
- **WHEN** the visitor removes Monday
- **THEN** no weekday is chosen
- **AND** an error next to the weekdays asks for at least one

### Requirement: Confirm before overwriting

When the visitor chooses another industry and the inputs differ from the preset
values of the current one, the form SHALL ask before it overwrites them. When
the inputs do not differ, it MUST NOT ask. Choosing the current industry again
MUST NOT change anything.

#### Scenario: Confirm the change

- **GIVEN** "Bäckerei" is chosen and the visitor changed the kilometers to 90
- **WHEN** the visitor chooses "Metzgerei" and confirms the warning
- **THEN** "Metzgerei" is chosen and the form shows all its preset values

#### Scenario: Cancel the change

- **GIVEN** "Bäckerei" is chosen and the visitor changed the kilometers to 90
- **WHEN** the visitor chooses "Metzgerei" and cancels the warning, with the
  button or the Escape key
- **THEN** "Bäckerei" is still chosen
- **AND** the form still shows 90 km and all other values as before

#### Scenario: Nothing edited

- **GIVEN** "Bäckerei" is chosen and the visitor changed the kilometers to 90
  and back to 120
- **WHEN** the visitor chooses "Metzgerei"
- **THEN** the form shows its preset values without a warning

#### Scenario: Choose the current industry again

- **GIVEN** "Bäckerei" is chosen and the visitor changed the kilometers to 90
- **WHEN** the visitor chooses "Bäckerei"
- **THEN** the form still shows 90 km and no warning

### Requirement: Switching the language keeps the inputs

Switching the language SHALL keep the chosen industry and all inputs, also
invalid ones, and show labels, vehicle classes and errors in the new language.

#### Scenario: Switch with edited and invalid values

- **GIVEN** the visitor chose "Bäckerei", changed the consumption to "22,5" and
  the number of vehicles to 51, and sees the error for the vehicles in German
- **WHEN** they switch to English
- **THEN** "Bakery" is chosen, and the fields still show "22,5" and "51"
- **AND** the badge "adjusted" and the error are in English

### Requirement: Form without industries

When no industries are available, the form SHALL offer empty inputs for tour and
vehicles that the visitor can fill in. Empty inputs MUST NOT show an error
before the visitor has left them. When industries become available later,
choosing one MUST ask before it overwrites entered values.

#### Scenario: Industries could not be loaded

- **GIVEN** the industries cannot be loaded
- **WHEN** a visitor opens `/`
- **THEN** the form shows one tour, no weekday, no vehicle class and empty
  fields, without an error
- **AND** choosing the class "Kleinwagen" sets the consumption to 16 kWh/100 km

#### Scenario: Choose an industry after entering values

- **GIVEN** the visitor entered 80 km while the industries were not available,
  and then loaded them successfully
- **WHEN** they choose "Bäckerei"
- **THEN** the form asks before it overwrites the values

### Requirement: Mark the field with the error

Every field whose error is shown SHALL have a red frame in addition to the error
text next to it. For an error of a whole tour, both of its times MUST be marked,
and for missing weekdays the group of weekdays. The mark disappears together
with the error. An invalid input MUST NOT open a dialog or move the focus.

#### Scenario: Too many vehicles

- **GIVEN** the form shows the preset values of "Bäckerei"
- **WHEN** the visitor changes the number of vehicles to 51 and leaves the field
- **THEN** only the field for the number of vehicles has a red frame
- **AND** no dialog is open and the focus is where the visitor moved it
- **WHEN** the visitor changes the number to 50
- **THEN** no field has a red frame

#### Scenario: Error of a tour

- **WHEN** the visitor sets the end of a tour to the same time as its start and
  leaves the field
- **THEN** start and end of this tour both have a red frame

#### Scenario: Frame around the weekdays

- **GIVEN** only Monday is chosen
- **WHEN** the visitor removes Monday
- **THEN** the group of weekdays has a red frame
