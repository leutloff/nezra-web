import type { Language } from "../i18n/language";
import {
  quickCheckConstants,
  type Constant,
  type QuickCheckConstants,
  type Reference,
  type Source,
} from "./constants";
import { LOCALES, formatMinutes, formatPower, toResultView, withUnit } from "./result-view";
import type { QuickCheckOutcome, QuickCheckReason, QuickCheckResult } from "./run-quick-check";
import { minutesBetween, type QuickCheckInput } from "./validate-input";

/** The keys of all constants with a value, so that a new one needs a text. */
export type ConstantId = {
  [Key in keyof QuickCheckConstants]: QuickCheckConstants[Key] extends Constant ? Key : never;
}[keyof QuickCheckConstants];

export type StepId =
  | "chargingWindow"
  | "energyPerVehicle"
  | "gridEnergyPerVehicle"
  | "chargingTime"
  | "weeklyEnergy"
  | "weeklyChargingWindow"
  | "availablePower"
  | "fleetPower"
  | "totalPower";

const STEPS: readonly StepId[] = [
  "chargingWindow",
  "energyPerVehicle",
  "gridEnergyPerVehicle",
  "chargingTime",
  "weeklyEnergy",
  "weeklyChargingWindow",
  "availablePower",
  "fleetPower",
  "totalPower",
];

/** Each rule for GO belongs to the reason that is present when it is not met. */
const RULES: readonly QuickCheckReason[] = [
  "NO_CAPACITY_LEFT",
  "VEHICLE_WINDOW_TOO_SHORT",
  "GRID_LIMIT_EXCEEDED",
];

/** The formatted values that formulas and rules can name: inputs, constants and all results. */
export interface AssumptionValues extends Record<StepId, string> {
  hoursPerDay: string;
  hoursPerWeek: string;
  tours: { duration: string; start: string; end: string }[];
  /** Of all tours of a work day. */
  tourDuration: string;
  kmPerDay: string;
  consumption: string;
  vehicleCount: number;
  workDays: number;
  gridLimit: string;
  baseLoad: string;
  chargingPower: string;
  efficiency: string;
}

/** A source in the chosen language. */
export interface SourceView {
  text: string;
  references: readonly Reference[];
}

export interface ConsumptionView {
  value: string;
  vehicleClass: string;
  /** The value of the vehicle class. */
  classValue: string;
  /** Whether the visitor entered another value than the one of the class. */
  isAdjusted: boolean;
  /** The source of the value of the class. */
  source: SourceView;
}

/** The explanation of an outcome. Without a result, only the constants have values. */
export interface AssumptionsView {
  constants: { id: ConstantId; value: string; source: SourceView }[];
  consumption: ConsumptionView | null;
  values: AssumptionValues | null;
  steps: readonly StepId[];
  /** `isMet` is `null` without a result. */
  rules: { id: QuickCheckReason; isMet: boolean | null }[];
  decision: QuickCheckResult["decision"] | "NONE";
}

const formats = { de: numberFormats("de"), en: numberFormats("en") };

function numberFormats(language: Language) {
  const locale = LOCALES[language];
  return {
    number: new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }),
    percent: new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }),
  };
}

/** Prepares the explanation of `outcome`, which must come from the same `constants`. */
export function toAssumptionsView(
  outcome: QuickCheckOutcome,
  language: Language,
  constants: QuickCheckConstants = quickCheckConstants,
): AssumptionsView {
  const result = outcome.ok ? outcome.result : null;
  // The keys are the rows of the list, in this order.
  const constantValues: Record<ConstantId, string> = {
    gridLimitKw: formatConstant(constants.gridLimitKw, language),
    maxChargingPowerPerVehicleKw: formatConstant(constants.maxChargingPowerPerVehicleKw, language),
    baseLoadKw: formatConstant(constants.baseLoadKw, language),
    chargingEfficiency: formatConstant(constants.chargingEfficiency, language),
  };

  return {
    constants: (Object.keys(constantValues) as ConstantId[]).map((id) => ({
      id,
      value: constantValues[id],
      source: toSourceView(constants[id].source, language),
    })),
    consumption: outcome.ok ? toConsumptionView(outcome.input, language, constants) : null,
    values: outcome.ok
      ? toValues(outcome.input, outcome.result, constantValues, language, constants)
      : null,
    steps: STEPS,
    rules: RULES.map((id) => ({ id, isMet: result && !result.reasons.includes(id) })),
    decision: result?.decision ?? "NONE",
  };
}

function toValues(
  input: QuickCheckInput,
  result: QuickCheckResult,
  constantValues: Record<ConstantId, string>,
  language: Language,
  constants: QuickCheckConstants,
): AssumptionValues {
  const card = toResultView(result, language, constants);
  const tourMinutes = input.tours.map(({ start, end }) => minutesBetween(start, end));
  const format = (value: number, unit: string) =>
    withUnit(formats[language].number.format(value), unit);
  const fleetPower = formatPower(
    result.requiredFleetPowerKw,
    result.availableChargingPowerKw,
    result.reasons.includes("GRID_LIMIT_EXCEEDED"),
    language,
  );

  return {
    hoursPerDay: withUnit("24", "h"),
    hoursPerWeek: withUnit("168", "h"),
    tours: input.tours.map((tour, index) => ({
      ...tour,
      duration: formatMinutes(tourMinutes[index]),
    })),
    tourDuration: formatMinutes(tourMinutes.reduce((sum, minutes) => sum + minutes, 0)),
    kmPerDay: format(input.kmPerDay, "km"),
    consumption: formatConsumption(input.consumptionKwhPer100Km, language),
    vehicleCount: input.vehicleCount,
    workDays: input.workDaysPerWeek,
    gridLimit: constantValues.gridLimitKw,
    baseLoad: constantValues.baseLoadKw,
    chargingPower: constantValues.maxChargingPowerPerVehicleKw,
    efficiency: constantValues.chargingEfficiency,

    chargingWindow: card.chargingWindow,
    energyPerVehicle: format(result.energyPerVehicleKwh, "kWh"),
    gridEnergyPerVehicle: format(result.gridEnergyPerVehicleKwh, "kWh"),
    chargingTime: card.chargingTime,
    weeklyEnergy: card.weeklyEnergy,
    weeklyChargingWindow: formatMinutes(Math.round(result.weeklyChargingWindowHours * 60)),
    availablePower: format(result.availableChargingPowerKw, "kW"),
    fleetPower: withUnit(fleetPower, "kW"),
    totalPower: card.totalPower,
  };
}

function toConsumptionView(
  { vehicleClassId, consumptionKwhPer100Km }: QuickCheckInput,
  language: Language,
  constants: QuickCheckConstants,
): ConsumptionView {
  // The validation accepts only known classes.
  const vehicleClass = constants.vehicleClasses.find(({ id }) => id === vehicleClassId)!;
  return {
    value: formatConsumption(consumptionKwhPer100Km, language),
    vehicleClass: vehicleClass.label[language],
    classValue: formatConsumption(vehicleClass.consumptionKwhPer100Km, language),
    isAdjusted: consumptionKwhPer100Km !== vehicleClass.consumptionKwhPer100Km,
    source: toSourceView(vehicleClass.source, language),
  };
}

function toSourceView({ text, references }: Source, language: Language): SourceView {
  return { text: text[language], references };
}

function formatConstant({ value, unit }: Constant, language: Language): string {
  const { number, percent } = formats[language];
  return unit === "ratio" ? percent.format(value) : withUnit(number.format(value), unit);
}

function formatConsumption(value: number, language: Language): string {
  return withUnit(formats[language].number.format(value), "kWh/100\u00a0km");
}
