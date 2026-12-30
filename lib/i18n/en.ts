import type { Messages } from "./de";

export const en: Messages = {
  header: {
    title: "Is your fleet ready to roll tomorrow?",
    language: "Language",
  },
  industries: {
    heading: "Industry",
    empty: "No industries available yet.",
    notAvailable: "The industries could not be loaded. Please try again later.",
    retry: "Try again",
    retrying: "Loading …",
  },
  overwriteWarning: {
    title: "Overwrite your entries?",
    description: "The values of the new industry replace your entries for tour and vehicles.",
    confirm: "Overwrite",
    cancel: "Keep entries",
  },
  tour: {
    heading: "Tour",
    names: ["Tour 1", "Tour 2"],
    start: "Start",
    end: "End",
    addSecond: "Add second tour",
    removeSecond: "Remove second tour",
    kmPerDay: "Kilometers per day and vehicle",
    kmCoverBothTours: "For both tours together",
    workDays: "Weekdays",
    weekdays: [
      { short: "Mon", name: "Monday" },
      { short: "Tue", name: "Tuesday" },
      { short: "Wed", name: "Wednesday" },
      { short: "Thu", name: "Thursday" },
      { short: "Fri", name: "Friday" },
      { short: "Sat", name: "Saturday" },
      { short: "Sun", name: "Sunday" },
    ],
  },
  vehicles: {
    heading: "Vehicles",
    count: "Number",
    vehicleClass: "Vehicle class",
    chooseClass: "Please choose",
    consumption: "Consumption",
    adjusted: "adjusted",
    reset: "Reset to class value",
    replaced: (previous) => `Set to class value, previously ${previous}`,
  },
  errors: {
    NOT_A_NUMBER:
      "Please enter a number without a thousands separator and with at most two decimals.",
    NOT_A_WHOLE_NUMBER: "Please enter a whole number.",
    OUT_OF_RANGE: {
      kmPerDay: "Please enter 1 to 1000 kilometers.",
      workDaysPerWeek: "Please choose at least one weekday.",
      vehicleCount: "Please enter 1 to 50 vehicles.",
      consumptionKwhPer100Km: "Please enter 1 to 200 kWh/100 km.",
    },
    UNKNOWN_VEHICLE_CLASS: "Please choose a vehicle class.",
    INVALID_TOUR_COUNT: "Please enter one or two tours.",
    INVALID_TIME: "Please enter a time in 5-minute steps.",
    INVALID_WINDOW: "Start and end must differ.",
    OVERLAPPING_TOURS: "There must be a break before and after each tour.",
  },
};
