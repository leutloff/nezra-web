// @vitest-environment node
import { describe, expect, test } from "vitest";

import { quickCheckConstants } from "./constants";
import { runQuickCheck, type QuickCheckResult } from "./run-quick-check";

const bakery = {
  tours: [{ start: "04:00", end: "12:00" }],
  kmPerDay: 120,
  workDaysPerWeek: 6,
  vehicleCount: 3,
  vehicleClassId: "compact-van",
  consumptionKwhPer100Km: 22,
};

function calculate(change: object = {}, constants = quickCheckConstants): QuickCheckResult {
  const outcome = runQuickCheck({ ...bakery, ...change }, constants);
  if (!outcome.ok) throw new Error(`unexpected errors: ${JSON.stringify(outcome.errors)}`);
  return outcome.result;
}

function check(
  vehicleCount: number,
  start: string,
  end: string,
  kmPerDay: number,
  consumptionKwhPer100Km: number,
  workDaysPerWeek = 7,
) {
  return calculate({
    vehicleCount,
    tours: [{ start, end }],
    kmPerDay,
    consumptionKwhPer100Km,
    workDaysPerWeek,
  });
}

function expectValues(result: QuickCheckResult, values: Partial<Record<keyof QuickCheckResult, number>>) {
  for (const [key, value] of Object.entries(values)) {
    expect(result[key as keyof QuickCheckResult], key).toBeCloseTo(value, 2);
  }
}

describe("charging window", () => {
  test.each([
    ["tour during the day (TC6)", [["06:00", "21:00"]], 9],
    ["tour that starts at night (TC6)", [["02:00", "10:00"]], 16],
    ["tour across midnight", [["22:00", "06:00"]], 16],
    ["two tours", [["06:00", "10:00"], ["16:00", "20:00"]], 16],
    ["second tour across midnight", [["06:00", "10:00"], ["22:00", "02:00"]], 16],
  ])("%s", (_name, times, hours) => {
    const tours = times.map(([start, end]) => ({ start, end }));
    expect(calculate({ tours }).chargingWindowHours).toBe(hours);
  });

  test("of the week for a tour across midnight before a free day", () => {
    const tours = [{ start: "22:00", end: "06:00" }];
    expect(calculate({ tours, workDaysPerWeek: 5 }).weeklyChargingWindowHours).toBe(128);
  });
});

describe("energy, charging time and power", () => {
  test("typical bakery, a small fleet far below the limit (TC1)", () => {
    const result = calculate();
    expectValues(result, {
      chargingWindowHours: 16,
      weeklyChargingWindowHours: 120,
      energyPerVehicleKwh: 26.4,
      gridEnergyPerVehicleKwh: 29.33,
      chargingHoursPerVehicle: 2.67,
      availableChargingPowerKw: 40,
      requiredFleetPowerKw: 4.4,
      totalPowerKw: 8.4,
    });
    expect(result).toMatchObject({ decision: "GO", reasons: [] });
  });

  test("the values are not rounded", () => {
    expect(calculate().gridEnergyPerVehicleKwh).toBeCloseTo(88 / 3, 10);
  });

  test("consumption differs from the vehicle class", () => {
    const result = calculate({ consumptionKwhPer100Km: 30, kmPerDay: 100 });
    expectValues(result, { energyPerVehicleKwh: 30 });
  });

  test("care service with two tours", () => {
    const result = calculate({
      vehicleCount: 5,
      tours: [
        { start: "06:00", end: "10:00" },
        { start: "16:00", end: "20:00" },
      ],
      kmPerDay: 80,
      workDaysPerWeek: 7,
      vehicleClassId: "small-car",
      consumptionKwhPer100Km: 16,
    });
    expectValues(result, { totalPowerKw: 8.44 });
    expect(result.decision).toBe("GO");
  });

  test("chargers together exceed the grid limit", () => {
    const result = check(6, "07:00", "17:00", 60, 26, 5);
    expectValues(result, { totalPowerKw: 8.41 });
    expect(result.decision).toBe("GO");
  });
});

test("a different number of work days changes the week, not the single vehicle", () => {
  const sixDays = calculate({ workDaysPerWeek: 6 });
  const fiveDays = calculate({ workDaysPerWeek: 5 });

  expectValues(sixDays, { weeklyEnergyKwh: 528, totalPowerKw: 8.4 });
  expectValues(fiveDays, { weeklyEnergyKwh: 440, totalPowerKw: 7.44 });
  for (const key of [
    "chargingWindowHours",
    "energyPerVehicleKwh",
    "gridEnergyPerVehicleKwh",
    "chargingHoursPerVehicle",
  ] as const) {
    expect(fiveDays[key], key).toBe(sixDays[key]);
  }
});

describe("GO or NO-GO decision", () => {
  test("large fleet (TC2)", () => {
    const result = check(10, "07:00", "17:00", 250, 26);
    expectValues(result, {
      chargingWindowHours: 14,
      gridEnergyPerVehicleKwh: 72.22,
      chargingHoursPerVehicle: 6.57,
      requiredFleetPowerKw: 51.59,
      totalPowerKw: 55.59,
    });
    expect(result).toMatchObject({ decision: "NO_GO", reasons: ["GRID_LIMIT_EXCEEDED"] });
  });

  test("free days make the difference", () => {
    const sevenDays = check(10, "07:00", "17:00", 200, 26, 7);
    expectValues(sevenDays, { totalPowerKw: 45.27 });
    expect(sevenDays).toMatchObject({ decision: "NO_GO", reasons: ["GRID_LIMIT_EXCEEDED"] });

    const fiveDays = check(10, "07:00", "17:00", 200, 26, 5);
    expectValues(fiveDays, { totalPowerKw: 28.48 });
    expect(fiveDays).toMatchObject({ decision: "GO", reasons: [] });
  });

  test("short window (TC3)", () => {
    const result = check(1, "06:00", "22:00", 300, 30);
    expectValues(result, {
      chargingWindowHours: 8,
      gridEnergyPerVehicleKwh: 100,
      chargingHoursPerVehicle: 9.09,
      totalPowerKw: 16.5,
    });
    expect(result).toMatchObject({ decision: "NO_GO", reasons: ["VEHICLE_WINDOW_TOO_SHORT"] });
  });

  test("no capacity left (TC5)", () => {
    const baseLoadKw = { ...quickCheckConstants.baseLoadKw, value: 44 };
    const result = calculate({}, { ...quickCheckConstants, baseLoadKw });
    expect(result).toMatchObject({
      availableChargingPowerKw: 0,
      decision: "NO_GO",
      reasons: ["NO_CAPACITY_LEFT", "GRID_LIMIT_EXCEEDED"],
    });
  });

  test("several failed rules", () => {
    expect(check(10, "06:00", "22:00", 300, 30)).toMatchObject({
      decision: "NO_GO",
      reasons: ["VEHICLE_WINDOW_TOO_SHORT", "GRID_LIMIT_EXCEEDED"],
    });
  });
});

describe("exact limits", () => {
  test("exactly at the grid limit (TC4a)", () => {
    const result = check(4, "08:00", "22:00", 300, 30);
    expectValues(result, {
      chargingWindowHours: 10,
      gridEnergyPerVehicleKwh: 100,
      chargingHoursPerVehicle: 9.09,
      requiredFleetPowerKw: 40,
      totalPowerKw: 44,
    });
    expect(result).toMatchObject({ decision: "NO_GO", reasons: ["GRID_LIMIT_EXCEEDED"] });
  });

  test("just below the grid limit (TC4b)", () => {
    const result = check(4, "08:00", "22:00", 299, 30);
    expectValues(result, {
      gridEnergyPerVehicleKwh: 99.67,
      requiredFleetPowerKw: 39.87,
      totalPowerKw: 43.87,
    });
    expect(result).toMatchObject({ decision: "GO", reasons: [] });
  });

  test("grid limit reached with a rounding error", () => {
    const result = check(10, "07:00", "18:00", 180, 26);
    expect(result.totalPowerKw).toBeLessThan(44);
    expect(result).toMatchObject({ decision: "NO_GO", reasons: ["GRID_LIMIT_EXCEEDED"] });
  });

  test("charging time equals the window", () => {
    const result = check(1, "12:00", "10:25", 11, 142.5);
    expect(result.chargingHoursPerVehicle).toBeGreaterThan(result.chargingWindowHours);
    expect(result).toMatchObject({ decision: "GO", reasons: [] });
  });
});

describe("outcome", () => {
  test("version in the result", () => {
    expect(calculate().constantsVersion).toBe(quickCheckConstants.version);
    expect(calculate({}, { ...quickCheckConstants, version: "test" }).constantsVersion).toBe("test");
  });

  test("valid input is returned with only the known fields", () => {
    expect(runQuickCheck({ ...bakery, extra: 1 })).toMatchObject({ ok: true, input: bakery });
    expect(runQuickCheck({ ...bakery, extra: 1 })).not.toHaveProperty("input.extra");
  });

  test("invalid input returns only errors", () => {
    expect(runQuickCheck({ ...bakery, vehicleCount: 0 })).toEqual({
      ok: false,
      errors: [{ field: "vehicleCount", code: "OUT_OF_RANGE" }],
    });
  });
});
