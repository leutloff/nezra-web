import type { ConstantTexts, RuleTexts, StepTexts } from "./assumptions-texts";
import type { Messages } from "./de";

const vehicles = (count: number) => `${count}\u00a0${count === 1 ? "vehicle" : "vehicles"}`;
const days = (count: number) => `${count}\u00a0${count === 1 ? "day" : "days"}`;

const constants: ConstantTexts = {
  gridLimitKw: "Grid connection limit",
  maxChargingPowerPerVehicleKw: "Charging power per vehicle",
  baseLoadKw: "Base load of the building",
  chargingEfficiency: "Charging efficiency",
};

const steps: StepTexts = {
  chargingWindow: {
    name: "Charging window on a work day",
    formula: ({ hoursPerDay, tours }) =>
      [hoursPerDay, ...tours.map((tour) => `${tour.duration} (${tour.start}–${tour.end})`)].join(" − "),
  },
  energyPerVehicle: {
    name: "Energy per vehicle and day",
    formula: ({ kmPerDay, consumption }) => `${kmPerDay} × ${consumption}`,
  },
  gridEnergyPerVehicle: {
    name: "Energy from the grid per vehicle and day",
    formula: ({ energyPerVehicle, efficiency }) => `${energyPerVehicle} ÷ ${efficiency}`,
  },
  chargingTime: {
    name: "Charging time per vehicle",
    formula: ({ gridEnergyPerVehicle, chargingPower }) =>
      `${gridEnergyPerVehicle} ÷ ${chargingPower}`,
  },
  weeklyEnergy: {
    name: "Energy per week",
    formula: ({ vehicleCount, gridEnergyPerVehicle, workDays }) =>
      `${vehicles(vehicleCount)} × ${gridEnergyPerVehicle} × ${days(workDays)}`,
  },
  weeklyChargingWindow: {
    name: "Charging window per week",
    formula: ({ hoursPerWeek, workDays, tourDuration }) =>
      `${hoursPerWeek} − ${days(workDays)} × ${tourDuration}`,
  },
  availablePower: {
    name: "Power available for charging",
    formula: ({ gridLimit, baseLoad }) => `${gridLimit} − ${baseLoad}`,
  },
  fleetPower: {
    name: "Charging power of the fleet",
    formula: ({ weeklyEnergy, weeklyChargingWindow }) =>
      `${weeklyEnergy} ÷ ${weeklyChargingWindow}`,
  },
  totalPower: {
    name: "Total power",
    formula: ({ baseLoad, fleetPower }) => `${baseLoad} + ${fleetPower}`,
  },
};

const rules: RuleTexts = {
  NO_CAPACITY_LEFT: {
    name: "Power is left for charging",
    compared: ({ availablePower }) => availablePower,
  },
  VEHICLE_WINDOW_TOO_SHORT: {
    name: "Each vehicle charges within the charging window of a work day",
    compared: ({ chargingTime, chargingWindow }) => `${chargingTime} of ${chargingWindow}`,
  },
  GRID_LIMIT_EXCEEDED: {
    name: "The grid connection is sufficient for the energy of a whole week",
    compared: ({ totalPower, gridLimit }) => `${totalPower}, limit ${gridLimit}`,
  },
};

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
  result: {
    heading: "Result",
    badges: { GO: "GO", NO_GO: "NO-GO", NONE: "No result" },
    sentences: {
      GO: "The vehicles can be charged at the depot in the available time.",
      NO_GO: "The vehicles cannot be charged at the depot this way.",
      NONE: "The result appears as soon as all inputs are complete and valid.",
    },
    reasons: {
      NO_CAPACITY_LEFT: () =>
        "The building already needs all the power of the grid connection. Nothing is left for charging.",
      VEHICLE_WINDOW_TOO_SHORT: ({ chargingTime, chargingWindow }) =>
        `The charging window is too short: each vehicle needs ${chargingTime} to charge but has only ${chargingWindow}.`,
      GRID_LIMIT_EXCEEDED: ({ gridLimit }) =>
        `The total power must stay below the grid connection limit of ${gridLimit}.`,
    },
    gridPower: "Power at the grid connection",
    powerOfLimit: (power, limit) => `${power} of ${limit}`,
    totalPower: "Total power",
    chargingWindow: "Charging window",
    chargingTime: "Charging time per vehicle",
    weeklyEnergy: "Energy per week",
  },
  assumptions: {
    title: "Assumptions and calculation",
    close: "Close",
    opensNewTab: "opens a new tab",
    headings: {
      assumptions: "Assumptions",
      steps: "Calculation",
      decision: "Decision",
      notes: "How we calculate",
    },
    constants,
    consumption: "Consumption",
    classValue: (vehicleClass) => `Value for ${vehicleClass}.`,
    ownValue: (vehicleClass, value) => `Your input. Value for ${vehicleClass}: ${value}.`,
    steps,
    rounding: "The values are rounded. The calculation uses the exact values.",
    rules,
    met: "met",
    notMet: "not met",
    noResult: "The values appear as soon as all inputs are complete and valid.",
    notes: [
      "All time outside the tours counts as charging time, also the break between two tours and days without tours. If you cannot charge between two tours, enter one long tour.",
      "The result relies on load management. It spreads the charging of all vehicles over the whole week.",
      "The Quick Check does not check whether the batteries can store enough energy.",
    ],
  },
  saving: {
    loading: "Loading your saved check …",
    loadingFailed:
      "Your saved check could not be loaded. If you change something now, a new check begins.",
    states: {
      none: "",
      saving: "Saving …",
      saved: "Saved",
      failed: "Your check could not be saved. The result is still valid.",
      invalid: "Will be saved as soon as all inputs are valid.",
      switchedOff: "Your check is not being saved at the moment.",
    },
    retry: "Try again",
    delete: "Delete check and start again",
    deleted: "Your check is deleted.",
    deletingFailed: "Your check could not be deleted. Please try again.",
    confirmation: {
      title: "Delete your check?",
      description:
        "Your inputs, the result and the ID in your browser will be deleted permanently.",
      confirm: "Delete",
      cancel: "Keep",
    },
    notice:
      "Nezra saves your changes automatically so that you can find your check again later: your inputs, the industry and the result, without your name or email address. For this, Nezra puts a random ID into your browser when it saves for the first time. With this ID, the server also stores your IP address and the identification of your browser. The check is deleted 12 months after the last change. The ID stays in your browser for at most 400 days after your last visit. With “Delete check and start again” you delete both immediately. The server keeps an ID without a check for at most 31 days.",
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
