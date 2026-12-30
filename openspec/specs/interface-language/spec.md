# interface-language Specification

## Purpose

Lets visitors use Nezra in German or English: which language the interface
starts with, how a visitor switches it, and that no text is missing in either
language.

## Requirements

### Requirement: German by default

The interface SHALL be in German until a visitor chooses another language. The
language settings of the browser MUST NOT change this.

#### Scenario: First visit

- **GIVEN** a browser that prefers English and has never opened Nezra
- **WHEN** the visitor opens `/`
- **THEN** the page is in German
- **AND** the document declares German as its language

### Requirement: Switch the language

The header SHALL offer a switch between German and English that marks the
current language, also for assistive technology. Switching MUST change all
interface texts and the declared language of the document without loading the
page again.

#### Scenario: Switch to English

- **GIVEN** the page is in German
- **WHEN** the visitor chooses "EN"
- **THEN** all interface texts are in English
- **AND** the document declares English as its language
- **AND** the switch marks English as the current language
- **AND** the page was not loaded again

#### Scenario: Switch back to German

- **GIVEN** the visitor has switched to English
- **WHEN** they choose "DE"
- **THEN** all interface texts are in German

#### Scenario: Switch with the keyboard

- **GIVEN** the page is in German
- **WHEN** the visitor moves the focus to "EN" with the Tab key and presses
  Enter
- **THEN** all interface texts are in English

### Requirement: Remember the language

The app SHALL keep the chosen language for later visits in the same browser, for
one year after the last switch. It MUST NOT store a language before the visitor
uses the switch. A stored value that is not a supported language MUST lead to
German.

#### Scenario: Refresh after switching

- **GIVEN** the visitor has switched to English
- **WHEN** they refresh the page
- **THEN** the server already sends the page in English

#### Scenario: Visit without switching

- **GIVEN** a browser that has never opened Nezra
- **WHEN** the visitor opens `/` and does not use the switch
- **THEN** the app has stored no language in the browser

#### Scenario: Unknown stored language

- **GIVEN** the stored language is "fr"
- **WHEN** the visitor opens `/`
- **THEN** the page is in German

### Requirement: Every text in both languages

Every text a visitor sees SHALL exist in German and in English. The interface
texts MUST come from one translation file per language. Product names and the
wordmark are the same in both.

#### Scenario: Detect a missing translation

- **GIVEN** a text exists in the German translation file but not in the English
  one
- **WHEN** a developer runs `pnpm typecheck`
- **THEN** the command names the missing text and exits with a nonzero status
