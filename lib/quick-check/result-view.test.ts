// @vitest-environment node
import { describe, expect, test } from "vitest";

import { quickCheckConstants } from "./constants";
import { toResultView } from "./result-view";
import { runQuickCheck, type QuickCheckResult } from "./run-quick-check";

const bakery = {
  tours: [{ start: "04:00", end: "12:00" }],
  kmPerDay: 120,
  workDaysPerWeek: 6,
  vehicleCount: 3,
  vehicleClassId: "compact-van",
  consumptionKwhPer100Km: 22,
};

function calculate(change: object = {}): QuickCheckResult {
  const outcome = runQuickCheck({ ...bakery, ...change });
  if (!outcome.ok) throw new Error(`unexpected errors: ${JSON.stringify(outcome.errors)}`);
  return outcome.result;
}

/** All texts in both languages, with normal spaces. */
function texts(result: QuickCheckResult | null) {
  const inLanguage = (language: "de" | "en") => {
    const { power, totalPower, gridLimit, chargingWindow, chargingTime, weeklyEnergy } =
      toResultView(result, language);
    return Object.fromEntries(
      Object.entries({ power, totalPower, gridLimit, chargingWindow, chargingTime, weeklyEnergy })
        .map(([key, text]) => [key, text.replaceAll("\u00a0", " ")]),
    );
  };
  return { de: inLanguage("de"), en: inLanguage("en") };
}

const bar = (result: QuickCheckResult | null) => toResultView(result, "de").bar;

/** A result with another total power, and the reason that belongs to it. */
const withPower = (totalPowerKw: number): QuickCheckResult => ({
  ...calculate(),
  totalPowerKw,
  reasons: totalPowerKw >= 44 ? ["GRID_LIMIT_EXCEEDED"] : [],
});

describe("power against the grid limit", () => {
  test("below the limit", () => {
    const result = withPower(9.5);
    expect(texts(result)).toMatchObject({
      de: { power: "9,5", gridLimit: "44 kW" },
      en: { power: "9.5", gridLimit: "44 kW" },
    });
    expect(bar(result).fillPercent).toBeCloseTo((9.5 / 55) * 100, 10);
    expect(bar(result)).toMatchObject({ markerPercent: 80, isLimitExceeded: false });
  });

  test("at the limit, also with a rounding error", () => {
    const fleet = { vehicleCount: 10, kmPerDay: 180, consumptionKwhPer100Km: 26 };
    const result = calculate({
      ...fleet,
      tours: [{ start: "07:00", end: "18:00" }],
      workDaysPerWeek: 7,
    });
    expect(result.totalPowerKw).toBeLessThan(44);

    for (const atLimit of [result, withPower(44)]) {
      expect(texts(atLimit)).toMatchObject({ de: { power: "44,0" }, en: { power: "44.0" } });
      expect(bar(atLimit)).toEqual({ fillPercent: 80, markerPercent: 80, isLimitExceeded: true });
    }
  });

  test("beyond the scale", () => {
    expect(texts(withPower(129))).toMatchObject({ de: { power: "129,0" }, en: { power: "129.0" } });
    expect(bar(withPower(129)).fillPercent).toBe(100);
  });

  test("NO-GO for another reason", () => {
    const result = calculate({
      vehicleCount: 1,
      tours: [{ start: "06:00", end: "22:00" }],
      kmPerDay: 300,
      consumptionKwhPer100Km: 30,
      workDaysPerWeek: 7,
    });
    expect(result.decision).toBe("NO_GO");
    expect(texts(result).de.totalPower).toBe("16,5 kW");
    expect(bar(result).isLimitExceeded).toBe(false);
  });

  test("the limit comes from the constants", () => {
    const gridLimitKw = { ...quickCheckConstants.gridLimitKw, value: 50 };
    const view = toResultView(calculate(), "de", { ...quickCheckConstants, gridLimitKw });
    expect(view.gridLimit).toBe("50\u00a0kW");
  });
});

describe("four values", () => {
  test("typical bakery", () => {
    const values = { chargingWindow: "16 h", chargingTime: "2 h 40 min", weeklyEnergy: "528 kWh" };
    expect(texts(calculate())).toMatchObject({
      de: { ...values, totalPower: "8,4 kW" },
      en: { ...values, totalPower: "8.4 kW" },
    });
  });

  test("large numbers", () => {
    expect(texts({ ...calculate(), weeklyEnergyKwh: 3611.11 })).toMatchObject({
      de: { weeklyEnergy: "3.611 kWh" },
      en: { weeklyEnergy: "3,611 kWh" },
    });
  });

  test("value and unit stay on one line", () => {
    const { totalPower, chargingTime } = toResultView(calculate(), "de");
    expect([totalPower, chargingTime]).toEqual(["8,4\u00a0kW", "2\u00a0h 40\u00a0min"]);
  });

  test("without a result, only the limit is a number", () => {
    const dashes = {
      power: "–",
      totalPower: "–",
      gridLimit: "44 kW",
      chargingWindow: "–",
      chargingTime: "–",
      weeklyEnergy: "–",
    };
    expect(texts(null)).toEqual({ de: dashes, en: dashes });
    expect(bar(null)).toEqual({ fillPercent: 0, markerPercent: 80, isLimitExceeded: false });
  });
});

describe("rounding never contradicts the decision", () => {
  test("power just below the limit", () => {
    const result = calculate({
      vehicleCount: 4,
      tours: [{ start: "08:00", end: "22:00" }],
      kmPerDay: 299.97,
      consumptionKwhPer100Km: 30,
      workDaysPerWeek: 7,
    });
    expect(result.decision).toBe("GO");
    expect(result.totalPowerKw).toBeCloseTo(43.996, 3);
    expect(texts(result)).toMatchObject({
      de: { totalPower: "43,9 kW" },
      en: { totalPower: "43.9 kW" },
    });
    expect(bar(result).fillPercent).toBeLessThan(80);
  });

  test.each([
    ["just above the window", 264.1, "NO_GO", "8 h 1 min"],
    ["equal to the window", 264, "GO", "8 h"],
  ])("charging time %s", (_name, kmPerDay, decision, chargingTime) => {
    const result = calculate({
      vehicleCount: 1,
      tours: [{ start: "06:00", end: "22:00" }],
      kmPerDay,
      consumptionKwhPer100Km: 30,
    });
    expect(result.decision).toBe(decision);
    const values = { chargingTime, chargingWindow: "8 h" };
    expect(texts(result)).toMatchObject({ de: values, en: values });
  });

  test("less than 1 kWh and less than an hour", () => {
    const result = { ...calculate(), weeklyEnergyKwh: 0.01, chargingHoursPerVehicle: 0.001 };
    const values = { weeklyEnergy: "< 1 kWh", chargingTime: "1 min" };
    expect(texts(result)).toMatchObject({ de: values, en: values });
  });

  test("for windows from 5 minutes to 23 hours 55 minutes, also right at the limits", () => {
    const contradictions: object[] = [];
    let checked = 0;
    for (let tourMinutes = 5; tourMinutes < 24 * 60; tourMinutes += 5) {
      const end = `${twoDigits(Math.floor(tourMinutes / 60))}:${twoDigits(tourMinutes % 60)}`;
      const windowHours = (24 * 60 - tourMinutes) / 60;
      for (const vehicleCount of [1, 4, 23, 50]) {
        for (const workDaysPerWeek of [1, 5, 7]) {
          for (const consumptionKwhPer100Km of [16, 26.5, 142.5]) {
            const weekHours = 168 - (workDaysPerWeek * tourMinutes) / 60;
            // The kilometers that need exactly the grid limit and exactly the window.
            const kwhPerKm = consumptionKwhPer100Km / 100 / 0.9;
            const kmAtLimit = (40 * weekHours) / (vehicleCount * workDaysPerWeek * kwhPerKm);
            const kmAtWindow = (11 * windowHours) / kwhPerKm;
            const nearby = [kmAtLimit, kmAtWindow].flatMap((km) => {
              const down = Math.floor(km * 100) / 100;
              return [down, Math.round((down + 0.01) * 100) / 100];
            });
            for (const kmPerDay of [1, 87.5, 1000, ...nearby]) {
              if (kmPerDay < 1 || kmPerDay > 1000) continue;
              const input = {
                tours: [{ start: "00:00", end }],
                vehicleCount,
                workDaysPerWeek,
                consumptionKwhPer100Km,
                kmPerDay,
              };
              const result = calculate(input);
              const view = toResultView(result, "en");
              const isLimitShown = Number(view.power.replaceAll(",", "")) >= 44;
              const isShownTooLong = minutes(view.chargingTime) > minutes(view.chargingWindow);
              if (
                isLimitShown !== result.reasons.includes("GRID_LIMIT_EXCEEDED") ||
                isShownTooLong !== result.reasons.includes("VEHICLE_WINDOW_TOO_SHORT")
              ) {
                contradictions.push({ input, view });
              }
              checked++;
            }
          }
        }
      }
    }
    expect(contradictions).toEqual([]);
    expect(checked).toBeGreaterThan(30_000);
  });
});

const twoDigits = (value: number) => String(value).padStart(2, "0");

/** The minutes in a shown time such as "2 h 40 min". */
function minutes(shown: string): number {
  const hours = /(\d+)\sh/.exec(shown)?.[1] ?? 0;
  const rest = /(\d+)\smin/.exec(shown)?.[1] ?? 0;
  return Number(hours) * 60 + Number(rest);
}
