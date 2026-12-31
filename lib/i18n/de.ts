import type { ErrorTexts } from "./error-texts";

const errors: ErrorTexts = {
  NOT_A_NUMBER:
    "Bitte geben Sie eine Zahl ein, ohne Tausenderpunkt und mit höchstens zwei Nachkommastellen.",
  NOT_A_WHOLE_NUMBER: "Bitte geben Sie eine ganze Zahl ein.",
  OUT_OF_RANGE: {
    kmPerDay: "Bitte geben Sie 1 bis 1000 Kilometer ein.",
    workDaysPerWeek: "Bitte wählen Sie mindestens einen Wochentag.",
    vehicleCount: "Bitte geben Sie 1 bis 50 Fahrzeuge ein.",
    consumptionKwhPer100Km: "Bitte geben Sie 1 bis 200 kWh/100 km ein.",
  },
  UNKNOWN_VEHICLE_CLASS: "Bitte wählen Sie eine Fahrzeugklasse.",
  INVALID_TOUR_COUNT: "Bitte geben Sie eine oder zwei Touren ein.",
  INVALID_TIME: "Bitte geben Sie eine Uhrzeit in 5-Minuten-Schritten ein.",
  INVALID_WINDOW: "Beginn und Ende müssen sich unterscheiden.",
  OVERLAPPING_TOURS: "Zwischen den Touren muss jeweils eine Pause liegen.",
};

export const de = {
  header: {
    title: "Ist Ihre Flotte am nächsten Tag startklar?",
    language: "Sprache",
  },
  industries: {
    heading: "Branche",
    empty: "Noch keine Branchen vorhanden.",
    notAvailable:
      "Die Branchen konnten nicht geladen werden. Bitte versuchen Sie es später noch einmal.",
    retry: "Erneut versuchen",
    retrying: "Wird geladen …",
  },
  overwriteWarning: {
    title: "Ihre Eingaben überschreiben?",
    description:
      "Die Werte der neuen Branche ersetzen Ihre Eingaben zu Tour und Fahrzeugen.",
    confirm: "Überschreiben",
    cancel: "Eingaben behalten",
  },
  tour: {
    heading: "Tour",
    names: ["1. Tour", "2. Tour"],
    start: "Beginn",
    end: "Ende",
    addSecond: "Zweite Tour hinzufügen",
    removeSecond: "Zweite Tour entfernen",
    kmPerDay: "Kilometer pro Tag und Fahrzeug",
    kmCoverBothTours: "Für beide Touren zusammen",
    workDays: "Wochentage",
    /** From Monday to Sunday. */
    weekdays: [
      { short: "Mo", name: "Montag" },
      { short: "Di", name: "Dienstag" },
      { short: "Mi", name: "Mittwoch" },
      { short: "Do", name: "Donnerstag" },
      { short: "Fr", name: "Freitag" },
      { short: "Sa", name: "Samstag" },
      { short: "So", name: "Sonntag" },
    ],
  },
  vehicles: {
    heading: "Fahrzeuge",
    count: "Anzahl",
    vehicleClass: "Fahrzeugklasse",
    chooseClass: "Bitte wählen",
    consumption: "Verbrauch",
    adjusted: "angepasst",
    reset: "Auf Klassenwert zurücksetzen",
    replaced: (previous: string) => `Auf Klassenwert gesetzt, vorher ${previous}`,
  },
  errors,
};

/** The texts every language must have. */
export type Messages = typeof de;
