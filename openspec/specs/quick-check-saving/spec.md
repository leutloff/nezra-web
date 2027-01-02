# quick-check-saving Specification

## Purpose

Lets visitors leave the Quick Check and find it again without registering, tells
them what is stored for that, and lets them delete it.

## Requirements

### Requirement: Save automatically

The Quick Check SHALL save the inputs once they are valid and have not changed
for one second. Further changes MUST update the same check. Opening the page
MUST NOT save anything or create an identity. Choosing an industry counts as a
change.

#### Scenario: First change

- **GIVEN** a new visitor sees the preset values of "Pflegedienst"
- **WHEN** they choose "Bäckerei" and wait
- **THEN** one check with the values of "Bäckerei" is stored

#### Scenario: Only looking

- **WHEN** a new visitor opens `/` and changes nothing
- **THEN** no check is stored and the browser holds no identity

#### Scenario: Several changes in a row

- **WHEN** the visitor types "1", "12" and "120" as kilometers without a pause of
  one second
- **THEN** only the check with 120 km is saved

#### Scenario: Change after saving

- **GIVEN** the check was saved with 3 vehicles
- **WHEN** the visitor changes the number to 4 and waits
- **THEN** the visitor still has one check, now with 4 vehicles

#### Scenario: Change while saving

- **GIVEN** a save with 3 vehicles is still running
- **WHEN** the visitor changes the number to 4
- **THEN** the visitor has one check in the end, with 4 vehicles

### Requirement: Save only valid inputs

While an input is missing or invalid, the Quick Check MUST NOT save, and the
stored check keeps its last valid values. After a change it SHALL say that it
saves as soon as all inputs are valid.

#### Scenario: Invalid input

- **GIVEN** the check was saved with 3 vehicles
- **WHEN** the visitor changes the number to 51 and waits
- **THEN** the stored check still has 3 vehicles
- **AND** the page says "Wird gespeichert, sobald alle Eingaben gültig sind."

#### Scenario: Empty form

- **GIVEN** the industries cannot be loaded
- **WHEN** a new visitor opens `/`
- **THEN** the page says nothing about saving except the privacy notice

### Requirement: Show whether the check is saved

The Quick Check SHALL show while it saves, that the check is saved, and that
saving failed. Assistive technology MUST learn about it without a change of
focus.

#### Scenario: Successful save

- **WHEN** a changed check is being saved
- **THEN** the page says "Wird gespeichert …" and afterwards "Gespeichert"

### Requirement: Failed save

When saving fails, the inputs and the result SHALL stay visible, and the page
SHALL offer to try again. The next change MUST lead to another attempt too. The
message MUST NOT reveal the cause.

#### Scenario: Backend unreachable

- **GIVEN** the form shows a GO and the backend does not respond
- **WHEN** the visitor makes a valid change
- **THEN** the page shows the result for the changed inputs
- **AND** says "Ihr Check konnte nicht gespeichert werden. Das Ergebnis gilt
  trotzdem."

#### Scenario: Try again

- **GIVEN** saving failed and the backend responds again
- **WHEN** the visitor uses "Erneut versuchen"
- **THEN** the current inputs are saved and the page says "Gespeichert"

#### Scenario: Return to the same inputs

- **GIVEN** saving 3 vehicles failed and the backend responds again
- **WHEN** the visitor clears the number and enters 3 again
- **THEN** the check is saved with 3 vehicles

#### Scenario: Answer lost

- **GIVEN** the backend stored a new check, but its answer was lost
- **WHEN** the visitor tries again or changes an input
- **THEN** the visitor has one check with the current inputs

#### Scenario: Sign-in without an answer

- **GIVEN** the request for a new identity got no answer and saving failed
- **WHEN** the backend responds again and the visitor tries again
- **THEN** a new request is sent and the check is saved

#### Scenario: Check deleted elsewhere

- **GIVEN** the visitor deleted their check in another tab
- **WHEN** they change an input in this tab
- **THEN** the inputs are saved as a new check without an error

#### Scenario: Industry deleted meanwhile

- **GIVEN** an admin deleted the chosen industry after the page was opened
- **WHEN** the visitor changes an input
- **THEN** the check is saved without an industry, and none is marked as chosen
- **AND** all values stay as the visitor entered them

### Requirement: Saving not available

When the backend accepts no new visitors, the Quick Check SHALL work without
saving. It MUST say that the check is not saved at the moment, and MUST NOT show
this as an error or offer to try again.

#### Scenario: New visitors switched off

- **GIVEN** the backend accepts no new anonymous identities
- **WHEN** a new visitor changes an input
- **THEN** the result follows the change
- **AND** the page says "Ihr Check wird zurzeit nicht gespeichert."

### Requirement: Restore the last check

When a visitor with a saved check opens the page, the form SHALL show the inputs
of their most recently changed check and mark its industry. A check without an
industry, or whose industry no longer exists, MUST be restored with no industry
marked. Decimals MUST use the format of the chosen language.

#### Scenario: Reload

- **GIVEN** the visitor chose "Bäckerei", changed the consumption to "22,5", and
  the check was saved
- **WHEN** they reload the page
- **THEN** "Bäckerei" is marked, the consumption is "22,5", and all other inputs
  and the result are as before

#### Scenario: Two tours

- **GIVEN** a saved check with tours from 06:00 to 10:00 and from 16:00 to 20:00
- **WHEN** the visitor reloads the page
- **THEN** the form shows both tours

#### Scenario: Change after a reload

- **GIVEN** the visitor reloaded the page and sees their check
- **WHEN** they change an input and wait
- **THEN** the same check is updated and no second one is stored

#### Scenario: Check without an industry

- **GIVEN** a saved check with 90 km per day and without an industry
- **WHEN** the visitor reloads the page and industries are available
- **THEN** the form shows 90 km per day and no industry is marked
- **WHEN** they choose "Bäckerei"
- **THEN** the form asks before it overwrites the values

#### Scenario: Industries not available

- **GIVEN** a saved check for "Bäckerei", and the industries cannot be loaded
- **WHEN** the visitor reloads the page, changes the kilometers and waits
- **THEN** the stored check has the new kilometers and still belongs to
  "Bäckerei"

### Requirement: Show that a check is loading

While a saved check is loading, the page SHALL say so in place of the form and
the result, so that nobody sees or edits other values first. A visitor without an
identity MUST see the form at once.

#### Scenario: Returning visitor

- **GIVEN** a visitor with a saved check
- **WHEN** they open the page and the check is not loaded yet
- **THEN** the page says "Ihr gespeicherter Check wird geladen …" and shows
  neither a form nor a decision

#### Scenario: New visitor

- **WHEN** a visitor without an identity opens the page
- **THEN** the page shows the form without a loading message

### Requirement: Failed loading

When the saved check cannot be loaded, the page SHALL say so, show the form as
for a new visitor, and offer to try again until the visitor changes an input.
Changes MUST then be saved as a new check and MUST NOT alter the one that could
not be loaded.

#### Scenario: Load again

- **GIVEN** the saved check could not be loaded
- **WHEN** the visitor uses "Erneut versuchen" and the backend responds
- **THEN** the form shows the saved check

#### Scenario: Start a new check instead

- **GIVEN** the saved check could not be loaded
- **WHEN** the visitor changes an input and the backend responds again
- **THEN** a new check is stored and the earlier one is unchanged
- **AND** the message about loading is gone

### Requirement: Restored result stays valid

A restored check SHALL be shown with the values of the constants it was
calculated with, in the result and in its explanation. Where such a value
differs from the current constant, its source MUST say that it is the saved
value of this check. As soon as the visitor changes an input, the current
constants apply.

#### Scenario: Constants changed since saving

- **GIVEN** a check with the preset values of "Bäckerei", saved with a base load
  of 4 kW, and a base load of 10 kW today
- **WHEN** the visitor opens the page
- **THEN** the result is GO with a total power of 8,4 kW
- **AND** the explanation shows a base load of 4 kW with the source
  "Gespeicherter Wert dieses Checks"

#### Scenario: Restored check changed

- **GIVEN** the restored check of the previous scenario
- **WHEN** the visitor changes the number of vehicles from 3 to 4
- **THEN** the total power is 15,9 kW, calculated with a base load of 10 kW

#### Scenario: Constants unchanged

- **GIVEN** a check saved with the current constants
- **WHEN** the visitor opens the page and the explanation
- **THEN** values and sources are the same as before the reload

### Requirement: Delete and start again

Once a check is saved, or may be saved because the answer to a save was lost, the
page SHALL offer to delete it. After a confirmation, all data of the visitor is
deleted, the form starts as for a new visitor, and the page says that the check
is deleted. Nothing is saved again before the next change.

#### Scenario: Confirm

- **GIVEN** a visitor with a saved check for "Bäckerei"
- **WHEN** they use "Check löschen und neu beginnen" and confirm
- **THEN** the form shows the preset values of "Pflegedienst"
- **AND** the page says "Ihr Check ist gelöscht."
- **WHEN** they reload the page
- **THEN** no check is restored

#### Scenario: Cancel

- **WHEN** the visitor cancels the confirmation, with the button or the Escape
  key
- **THEN** the check and all inputs stay unchanged

#### Scenario: Delete right after a change

- **GIVEN** the visitor just changed an input and it is not saved yet, or a save
  is still running
- **WHEN** they delete the check
- **THEN** no check is stored afterwards

#### Scenario: Deleting fails

- **GIVEN** the backend does not respond
- **WHEN** the visitor confirms the deletion
- **THEN** the page says that the check could not be deleted, and the inputs
  stay
- **AND** the visitor can try again

#### Scenario: Change during a deletion that fails halfway

- **GIVEN** the visitor changes an input while the deletion is running
- **WHEN** the checks are deleted, but the identity cannot be removed
- **THEN** no check is stored before the next change

#### Scenario: Delete after a lost answer

- **GIVEN** the backend stored the first check, but its answer was lost
- **WHEN** the visitor deletes the check
- **THEN** no check of the visitor is stored any more

#### Scenario: Nothing saved

- **WHEN** a new visitor has not changed anything
- **THEN** the page does not offer to delete a check

### Requirement: Privacy notice

The page SHALL always show a short notice, without a click and before anything is
stored. It MUST say that changes are saved automatically and why, what is stored,
that a random ID is kept in the browser, that the server stores the IP address
and the browser identification with this ID, how long check and ID are kept, and
how to delete them. It MUST NOT ask for consent.

#### Scenario: Read the notice

- **WHEN** a new visitor opens `/`
- **THEN** the notice names the inputs, the industry and the result as stored,
  and says that name and email address are not
- **AND** it says that the server stores the IP address and the browser
  identification with the ID
- **AND** it says that the check is deleted 12 months after the last change, and
  that the ID stays in the browser for at most 400 days after the last visit
- **AND** it names "Check löschen und neu beginnen" as the way to delete both,
  and that the server keeps an ID without a check for at most 31 days

### Requirement: Saving in both languages

All texts about loading, saving, deleting and privacy SHALL exist in German and
English. Switching the language MUST NOT save, load or delete anything.

#### Scenario: Switch to English

- **GIVEN** the page says "Gespeichert"
- **WHEN** the visitor switches to English
- **THEN** it says "Saved", and the notice and the button to delete are in
  English
- **AND** the time of the last change of the stored check is the same as before
