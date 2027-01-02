import type { ConstantTexts, RuleTexts, StepTexts } from "./assumptions-texts";
import type { ErrorTexts } from "./error-texts";
import type { ReasonTexts } from "./result-texts";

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

const reasons: ReasonTexts = {
  NO_CAPACITY_LEFT: () =>
    "Das Gebäude braucht bereits die gesamte Leistung des Netzanschlusses. Zum Laden bleibt nichts übrig.",
  VEHICLE_WINDOW_TOO_SHORT: ({ chargingTime, chargingWindow }) =>
    `Das Ladefenster ist zu kurz: Jedes Fahrzeug braucht ${chargingTime} zum Laden, hat aber nur ${chargingWindow} Zeit.`,
  GRID_LIMIT_EXCEEDED: ({ gridLimit }) =>
    `Die Gesamtleistung muss unter dem Limit von ${gridLimit} am Netzanschluss bleiben.`,
};

const vehicles = (count: number) => `${count}\u00a0${count === 1 ? "Fahrzeug" : "Fahrzeuge"}`;
const days = (count: number) => `${count}\u00a0${count === 1 ? "Tag" : "Tage"}`;

const constants: ConstantTexts = {
  gridLimitKw: "Limit am Netzanschluss",
  maxChargingPowerPerVehicleKw: "Ladeleistung pro Fahrzeug",
  baseLoadKw: "Grundlast des Gebäudes",
  chargingEfficiency: "Wirkungsgrad beim Laden",
};

const steps: StepTexts = {
  chargingWindow: {
    name: "Ladefenster an einem Arbeitstag",
    formula: ({ hoursPerDay, tours }) =>
      [hoursPerDay, ...tours.map((tour) => `${tour.duration} (${tour.start}–${tour.end})`)].join(" − "),
  },
  energyPerVehicle: {
    name: "Energie pro Fahrzeug und Tag",
    formula: ({ kmPerDay, consumption }) => `${kmPerDay} × ${consumption}`,
  },
  gridEnergyPerVehicle: {
    name: "Energie aus dem Netz pro Fahrzeug und Tag",
    formula: ({ energyPerVehicle, efficiency }) => `${energyPerVehicle} ÷ ${efficiency}`,
  },
  chargingTime: {
    name: "Ladezeit pro Fahrzeug",
    formula: ({ gridEnergyPerVehicle, chargingPower }) =>
      `${gridEnergyPerVehicle} ÷ ${chargingPower}`,
  },
  weeklyEnergy: {
    name: "Energie pro Woche",
    formula: ({ vehicleCount, gridEnergyPerVehicle, workDays }) =>
      `${vehicles(vehicleCount)} × ${gridEnergyPerVehicle} × ${days(workDays)}`,
  },
  weeklyChargingWindow: {
    name: "Ladefenster pro Woche",
    formula: ({ hoursPerWeek, workDays, tourDuration }) =>
      `${hoursPerWeek} − ${days(workDays)} × ${tourDuration}`,
  },
  availablePower: {
    name: "Verfügbare Leistung zum Laden",
    formula: ({ gridLimit, baseLoad }) => `${gridLimit} − ${baseLoad}`,
  },
  fleetPower: {
    name: "Ladeleistung der Flotte",
    formula: ({ weeklyEnergy, weeklyChargingWindow }) =>
      `${weeklyEnergy} ÷ ${weeklyChargingWindow}`,
  },
  totalPower: {
    name: "Gesamtleistung",
    formula: ({ baseLoad, fleetPower }) => `${baseLoad} + ${fleetPower}`,
  },
};

const rules: RuleTexts = {
  NO_CAPACITY_LEFT: {
    name: "Es bleibt Leistung zum Laden",
    compared: ({ availablePower }) => availablePower,
  },
  VEHICLE_WINDOW_TOO_SHORT: {
    name: "Jedes Fahrzeug lädt innerhalb des Ladefensters eines Arbeitstags",
    compared: ({ chargingTime, chargingWindow }) => `${chargingTime} von ${chargingWindow}`,
  },
  GRID_LIMIT_EXCEEDED: {
    name: "Der Netzanschluss reicht für die Energie einer ganzen Woche",
    compared: ({ totalPower, gridLimit }) => `${totalPower}, Limit ${gridLimit}`,
  },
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
  result: {
    heading: "Ergebnis",
    badges: { GO: "GO", NO_GO: "NO-GO", NONE: "Kein Ergebnis" },
    sentences: {
      GO: "Die Fahrzeuge können in der verfügbaren Zeit im Depot geladen werden.",
      NO_GO: "Die Fahrzeuge können so nicht im Depot geladen werden.",
      NONE: "Das Ergebnis erscheint, sobald alle Eingaben vollständig und gültig sind.",
    },
    reasons,
    gridPower: "Leistung am Netzanschluss",
    powerOfLimit: (power: string, limit: string) => `${power} von ${limit}`,
    totalPower: "Gesamtleistung",
    chargingWindow: "Ladefenster",
    chargingTime: "Ladezeit pro Fahrzeug",
    weeklyEnergy: "Energie pro Woche",
  },
  assumptions: {
    title: "Annahmen und Rechenweg",
    close: "Schließen",
    opensNewTab: "öffnet neuen Tab",
    headings: {
      assumptions: "Annahmen",
      steps: "Rechenweg",
      decision: "Entscheidung",
      notes: "So rechnen wir",
    },
    constants,
    consumption: "Verbrauch",
    classValue: (vehicleClass: string) => `Wert für ${vehicleClass}.`,
    ownValue: (vehicleClass: string, value: string) =>
      `Ihre Eingabe. Wert für ${vehicleClass}: ${value}.`,
    steps,
    rounding: "Die Werte sind gerundet. Gerechnet wird mit den genauen Werten.",
    rules,
    met: "erfüllt",
    notMet: "nicht erfüllt",
    noResult: "Die Werte erscheinen, sobald alle Eingaben vollständig und gültig sind.",
    notes: [
      "Die gesamte Zeit außerhalb der Touren zählt als Ladezeit, auch die Pause zwischen zwei Touren und Tage ohne Tour. Wenn Sie zwischen zwei Touren nicht laden können, geben Sie eine lange Tour ein.",
      "Das Ergebnis setzt ein Lastmanagement voraus. Es verteilt das Laden aller Fahrzeuge auf die ganze Woche.",
      "Ob die Batterien genug Energie speichern können, prüft der Quick Check nicht.",
    ],
  },
  saving: {
    loading: "Ihr gespeicherter Check wird geladen …",
    loadingFailed:
      "Ihr gespeicherter Check konnte nicht geladen werden. Wenn Sie jetzt etwas ändern, beginnt ein neuer Check.",
    states: {
      none: "",
      saving: "Wird gespeichert …",
      saved: "Gespeichert",
      failed: "Ihr Check konnte nicht gespeichert werden. Das Ergebnis gilt trotzdem.",
      invalid: "Wird gespeichert, sobald alle Eingaben gültig sind.",
      switchedOff: "Ihr Check wird zurzeit nicht gespeichert.",
    },
    retry: "Erneut versuchen",
    delete: "Check löschen und neu beginnen",
    deleted: "Ihr Check ist gelöscht.",
    deletingFailed:
      "Ihr Check konnte nicht gelöscht werden. Bitte versuchen Sie es noch einmal.",
    confirmation: {
      title: "Ihren Check löschen?",
      description:
        "Ihre Eingaben, das Ergebnis und die ID in Ihrem Browser werden endgültig gelöscht.",
      confirm: "Löschen",
      cancel: "Behalten",
    },
    notice:
      "Nezra speichert Ihre Änderungen automatisch, damit Sie Ihren Check später wiederfinden: Ihre Eingaben, die Branche und das Ergebnis, ohne Namen und E-Mail-Adresse. Dafür legt Nezra beim ersten Speichern eine zufällige ID in Ihrem Browser ab. Zu dieser ID speichert der Server auch Ihre IP-Adresse und die Kennung Ihres Browsers. Der Check wird 12 Monate nach der letzten Änderung gelöscht. Die ID bleibt höchstens 400 Tage nach Ihrem letzten Besuch im Browser. Mit „Check löschen und neu beginnen“ löschen Sie beides sofort. Auf dem Server bleibt eine ID ohne Check höchstens 31 Tage.",
  },
  errors,
};

/** The texts every language must have. */
export type Messages = typeof de;
