import { quickCheckConstants, type QuickCheckConstants } from "./constants";
import {
  MINUTES_PER_DAY,
  minutesBetween,
  validateInput,
  type QuickCheckError,
  type QuickCheckInput,
  type Tour,
} from "./validate-input";

export type QuickCheckReason =
  | "NO_CAPACITY_LEFT"
  | "VEHICLE_WINDOW_TOO_SHORT"
  | "GRID_LIMIT_EXCEEDED";

/** All numbers are unrounded. */
export interface QuickCheckResult {
  decision: "GO" | "NO_GO";
  /** Every failed rule, empty for `GO`. */
  reasons: QuickCheckReason[];
  /** Of one work day. */
  chargingWindowHours: number;
  /** Of a whole week, including days without tours. */
  weeklyChargingWindowHours: number;
  energyPerVehicleKwh: number;
  gridEnergyPerVehicleKwh: number;
  chargingHoursPerVehicle: number;
  availableChargingPowerKw: number;
  requiredFleetPowerKw: number;
  totalPowerKw: number;
  weeklyEnergyKwh: number;
  constantsVersion: string;
}

export type QuickCheckOutcome =
  | { ok: true; input: QuickCheckInput; result: QuickCheckResult }
  | { ok: false; errors: QuickCheckError[] };

const DAYS_PER_WEEK = 7;

/** Keeps floating-point errors from changing the decision at an exact limit. */
export const TOLERANCE = 1e-9;

/** Validates `input` and decides whether the fleet can charge within the grid limit. */
export function runQuickCheck(
  input: unknown,
  constants: QuickCheckConstants = quickCheckConstants,
): QuickCheckOutcome {
  const validation = validateInput(input, constants);
  if (!validation.ok) return validation;
  return { ok: true, input: validation.input, result: calculate(validation.input, constants) };
}

function calculate(input: QuickCheckInput, constants: QuickCheckConstants): QuickCheckResult {
  const gridLimitKw = constants.gridLimitKw.value;
  const baseLoadKw = constants.baseLoadKw.value;

  const tourMinutes = tourMinutesPerDay(input.tours);
  const chargingWindowHours = (MINUTES_PER_DAY - tourMinutes) / 60;
  const weeklyChargingWindowHours =
    (DAYS_PER_WEEK * MINUTES_PER_DAY - input.workDaysPerWeek * tourMinutes) / 60;
  const energyPerVehicleKwh = (input.kmPerDay * input.consumptionKwhPer100Km) / 100;
  const gridEnergyPerVehicleKwh = energyPerVehicleKwh / constants.chargingEfficiency.value;
  const chargingHoursPerVehicle =
    gridEnergyPerVehicleKwh / constants.maxChargingPowerPerVehicleKw.value;

  const weeklyEnergyKwh = input.vehicleCount * gridEnergyPerVehicleKwh * input.workDaysPerWeek;
  const availableChargingPowerKw = gridLimitKw - baseLoadKw;
  // Load management spreads the charging over all hours of the week outside the tours.
  const requiredFleetPowerKw = weeklyEnergyKwh / weeklyChargingWindowHours;
  const totalPowerKw = baseLoadKw + requiredFleetPowerKw;

  const reasons: QuickCheckReason[] = [];
  if (availableChargingPowerKw <= 0) reasons.push("NO_CAPACITY_LEFT");
  if (chargingHoursPerVehicle > chargingWindowHours + TOLERANCE) {
    reasons.push("VEHICLE_WINDOW_TOO_SHORT");
  }
  if (totalPowerKw >= gridLimitKw - TOLERANCE) reasons.push("GRID_LIMIT_EXCEEDED");

  return {
    decision: reasons.length === 0 ? "GO" : "NO_GO",
    reasons,
    chargingWindowHours,
    weeklyChargingWindowHours,
    energyPerVehicleKwh,
    gridEnergyPerVehicleKwh,
    chargingHoursPerVehicle,
    availableChargingPowerKw,
    requiredFleetPowerKw,
    totalPowerKw,
    weeklyEnergyKwh,
    constantsVersion: constants.version,
  };
}

/** The duration of all tours of a work day. */
function tourMinutesPerDay(tours: Tour[]): number {
  return tours.reduce((sum, { start, end }) => sum + minutesBetween(start, end), 0);
}
