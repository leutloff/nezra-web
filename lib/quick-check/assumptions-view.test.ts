// @vitest-environment node
import { describe, expect, test } from "vitest";

import { messages, type Language } from "../i18n/language";
import { toAssumptionsView } from "./assumptions-view";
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
const careService = {
  tours: [
    { start: "06:00", end: "10:00" },
    { start: "16:00", end: "20:00" },
  ],
  kmPerDay: 80,
  workDaysPerWeek: 7,
  vehicleCount: 5,
  vehicleClassId: "small-car",
  consumptionKwhPer100Km: 16,
};

const plain = (text: string) => text.replaceAll("\u00a0", " ");

function withBaseLoad(value: number) {
  return { ...quickCheckConstants, baseLoadKw: { ...quickCheckConstants.baseLoadKw, value } };
}

/** The explanation as the visitor reads it, with normal spaces. */
function explain(
  change: object,
  language: Language = "de",
  constants = quickCheckConstants,
  resultChange: Partial<QuickCheckResult> = {},
) {
  const calculated = runQuickCheck({ ...bakery, ...change }, constants);
  const outcome = calculated.ok
    ? { ...calculated, result: { ...calculated.result, ...resultChange } }
    : calculated;
  const view = toAssumptionsView(outcome, language, constants);
  const texts = messages[language].assumptions;
  const { values } = view;
  return {
    view,
    outcome,
    constants: view.constants.map(({ id, value }) => [texts.constants[id], plain(value)]),
    steps: view.steps.map((id) =>
      values ? [plain(texts.steps[id].formula(values)), plain(values[id])] : null,
    ),
    stepNames: view.steps.map((id) => texts.steps[id].name),
    rules: view.rules.map(({ id, isMet }) => [
      texts.rules[id].name,
      values && plain(texts.rules[id].compared(values)),
      isMet,
    ]),
  };
}

const POWER_LEFT = "Es bleibt Leistung zum Laden";
const VEHICLE = "Jedes Fahrzeug lädt innerhalb des Ladefensters eines Arbeitstags";
const WEEK = "Der Netzanschluss reicht für die Energie einer ganzen Woche";

describe("origin of the consumption", () => {
  test.each([
    ["de", "Kleintransporter", "22 kWh/100 km", "25,5 kWh/100 km"],
    ["en", "Compact van", "22 kWh/100 km", "25.5 kWh/100 km"],
  ] as const)("value of the class and adjusted value (%s)", (language, name, value, own) => {
    const ofClass = explain({}, language).view.consumption!;
    expect(ofClass).toMatchObject({ vehicleClass: name, isAdjusted: false });
    expect(plain(ofClass.value)).toBe(value);
    expect(ofClass.source.references.map((reference) => reference.name)).toEqual([
      "Edison",
      "Auto Bild",
    ]);

    const adjusted = explain({ consumptionKwhPer100Km: 25.5 }, language).view.consumption!;
    expect(adjusted).toMatchObject({ vehicleClass: name, isAdjusted: true });
    expect([adjusted.value, adjusted.classValue].map(plain)).toEqual([own, value]);
    expect(adjusted.source).toEqual(ofClass.source);
  });
});

describe("calculation steps", () => {
  test("of the bakery in German", () => {
    const { steps, stepNames } = explain({});
    expect(steps).toEqual([
      ["24 h − 8 h (04:00–12:00)", "16 h"],
      ["120 km × 22 kWh/100 km", "26,4 kWh"],
      ["26,4 kWh ÷ 90 %", "29,33 kWh"],
      ["29,33 kWh ÷ 11 kW", "2 h 40 min"],
      ["3 Fahrzeuge × 29,33 kWh × 6 Tage", "528 kWh"],
      ["168 h − 6 Tage × 8 h", "120 h"],
      ["44 kW − 4 kW", "40 kW"],
      ["528 kWh ÷ 120 h", "4,4 kW"],
      ["4 kW + 4,4 kW", "8,4 kW"],
    ]);
    expect(stepNames).toEqual([
      "Ladefenster an einem Arbeitstag",
      "Energie pro Fahrzeug und Tag",
      "Energie aus dem Netz pro Fahrzeug und Tag",
      "Ladezeit pro Fahrzeug",
      "Energie pro Woche",
      "Ladefenster pro Woche",
      "Verfügbare Leistung zum Laden",
      "Ladeleistung der Flotte",
      "Gesamtleistung",
    ]);
  });

  test("of the bakery in English", () => {
    const { steps, stepNames } = explain({}, "en");
    expect(steps).toEqual([
      ["24 h − 8 h (04:00–12:00)", "16 h"],
      ["120 km × 22 kWh/100 km", "26.4 kWh"],
      ["26.4 kWh ÷ 90%", "29.33 kWh"],
      ["29.33 kWh ÷ 11 kW", "2 h 40 min"],
      ["3 vehicles × 29.33 kWh × 6 days", "528 kWh"],
      ["168 h − 6 days × 8 h", "120 h"],
      ["44 kW − 4 kW", "40 kW"],
      ["528 kWh ÷ 120 h", "4.4 kW"],
      ["4 kW + 4.4 kW", "8.4 kW"],
    ]);
    expect(stepNames[2]).toBe("Energy from the grid per vehicle and day");
  });

  test("with two tours", () => {
    const { steps } = explain(careService);
    expect(steps[0]).toEqual(["24 h − 4 h (06:00–10:00) − 4 h (16:00–20:00)", "16 h"]);
    expect(steps[5]).toEqual(["168 h − 7 Tage × 8 h", "112 h"]);
  });

  test.each([
    ["de", "1 Fahrzeug × 29,33 kWh × 1 Tag", "168 h − 1 Tag × 8 h"],
    ["en", "1 vehicle × 29.33 kWh × 1 day", "168 h − 1 day × 8 h"],
  ] as const)("with one vehicle and one day (%s)", (language, energy, window) => {
    const { steps } = explain({ vehicleCount: 1, workDaysPerWeek: 1 }, language);
    expect([steps[4]?.[0], steps[5]?.[0]]).toEqual([energy, window]);
  });

  test("value and unit stay on one line", () => {
    const { view } = explain({});
    expect(messages.de.assumptions.steps.energyPerVehicle.formula(view.values!)).toBe(
      "120\u00a0km × 22\u00a0kWh/100\u00a0km",
    );
  });
});

describe("which rules decide", () => {
  test.each([
    ["de", "2 h 40 min von 16 h", "8,4 kW, Limit 44 kW"],
    ["en", "2 h 40 min of 16 h", "8.4 kW, limit 44 kW"],
  ] as const)("all rules met (%s)", (language, vehicle, week) => {
    const { rules, view } = explain({}, language);
    expect(view.decision).toBe("GO");
    expect(rules.map(([, compared, isMet]) => [compared, isMet])).toEqual([
      ["40 kW", true],
      [vehicle, true],
      [week, true],
    ]);
  });

  test("days without tours make the difference", () => {
    const fleet = {
      vehicleCount: 10,
      tours: [{ start: "07:00", end: "17:00" }],
      kmPerDay: 200,
      consumptionKwhPer100Km: 26,
    };
    expect(explain({ ...fleet, workDaysPerWeek: 7 }).rules[2][2]).toBe(false);
    expect(explain({ ...fleet, workDaysPerWeek: 5 }).rules[2]).toEqual([
      WEEK,
      "28,5 kW, Limit 44 kW",
      true,
    ]);
  });

  test("one rule not met", () => {
    const { rules, view } = explain({
      vehicleCount: 1,
      tours: [{ start: "06:00", end: "22:00" }],
      kmPerDay: 300,
      consumptionKwhPer100Km: 30,
    });
    expect(view.decision).toBe("NO_GO");
    expect(rules.map(([name, , isMet]) => [name, isMet])).toEqual([
      [POWER_LEFT, true],
      [VEHICLE, false],
      [WEEK, true],
    ]);
    expect(rules[1][1]).toBe("9 h 6 min von 8 h");
  });
});

describe("changed base load", () => {
  test("10 kW appears in the assumption and in the steps", () => {
    const { constants, steps } = explain({}, "de", withBaseLoad(10));
    expect(constants[2]).toEqual(["Grundlast des Gebäudes", "10 kW"]);
    expect(steps[6]).toEqual(["44 kW − 10 kW", "34 kW"]);
    expect(steps[8]).toEqual(["10 kW + 4,4 kW", "14,4 kW"]);
  });

  test("44 kW fails two rules", () => {
    const { rules, steps } = explain({}, "de", withBaseLoad(44));
    expect(steps[6]).toEqual(["44 kW − 44 kW", "0 kW"]);
    expect(rules).toEqual([
      [POWER_LEFT, "0 kW", false],
      [VEHICLE, "2 h 40 min von 16 h", true],
      [WEEK, "48,4 kW, Limit 44 kW", false],
    ]);
  });
});

/** The end of a tour from midnight and its hours. */
const TOURS = [
  ["06:00", 6],
  ["08:00", 8],
  ["09:35", 9 + 35 / 60],
  ["18:00", 18],
] as const;

describe("values agree with the result", () => {
  test.each([
    ["de", "4 kW + 39,9 kW", "43,9 kW"],
    ["en", "4 kW + 39.9 kW", "43.9 kW"],
  ] as const)("power just below the limit (%s)", (language, formula, total) => {
    const { steps, rules } = explain(
      {
        vehicleCount: 4,
        tours: [{ start: "08:00", end: "22:00" }],
        kmPerDay: 299.97,
        consumptionKwhPer100Km: 30,
        workDaysPerWeek: 7,
      },
      language,
    );
    expect(steps[8]).toEqual([formula, total]);
    expect(rules[2][2]).toBe(true);
  });

  test("rounding error of the computer", () => {
    const { steps } = explain({}, "de", quickCheckConstants, {
      requiredFleetPowerKw: 29.549999999999997,
      totalPowerKw: 33.55,
    });
    expect(steps[8]).toEqual(["4 kW + 29,6 kW", "33,6 kW"]);
  });

  test("the values of the card read the same", () => {
    for (const language of ["de", "en"] as const) {
      const { view, outcome } = explain(careService, language);
      if (!outcome.ok) throw new Error("unexpected errors");
      const { totalPower, gridLimit, chargingWindow, chargingTime, weeklyEnergy } = toResultView(
        outcome.result,
        language,
      );
      expect(view.values).toMatchObject({
        totalPower,
        gridLimit,
        chargingWindow,
        chargingTime,
        weeklyEnergy,
      });
    }
  });

  test("base load and power of the fleet add up to the total power, also next to the limit", () => {
    const tenths = (shown: string) => Math.round(parseFloat(shown.replaceAll(",", "")) * 10);
    const mismatches: object[] = [];
    let checked = 0;
    for (const vehicleCount of [1, 4, 23, 50]) {
      for (const workDaysPerWeek of [1, 5, 7]) {
        for (const [end, tourHours] of TOURS) {
          for (const consumptionKwhPer100Km of [16, 22, 26.5, 30, 142.5]) {
            const weekHours = 168 - workDaysPerWeek * tourHours;
            const kmPerKw =
              weekHours / ((vehicleCount * workDaysPerWeek * consumptionKwhPer100Km) / 100 / 0.9);
            const nextToLimit = [39.94, 39.95, 39.96, 39.99, 40, 40.04, 40.05].map(
              (kw) => Math.round(kmPerKw * kw * 100) / 100,
            );
            for (const kmPerDay of [1, 24, 45, 87.5, 133, 299.97, 360, 1000, ...nextToLimit]) {
              if (kmPerDay < 1 || kmPerDay > 1000) continue;
              const input = {
                ...bakery,
                tours: [{ start: "00:00", end }],
                vehicleCount,
                workDaysPerWeek,
                consumptionKwhPer100Km,
                kmPerDay,
              };
              const values = toAssumptionsView(runQuickCheck(input), "en").values!;
              const { baseLoad, fleetPower, totalPower } = values;
              if (tenths(baseLoad) + tenths(fleetPower) !== tenths(totalPower)) {
                mismatches.push({ input, baseLoad, fleetPower, totalPower });
              }
              checked++;
            }
          }
        }
      }
    }
    expect(mismatches).toEqual([]);
    expect(checked).toBeGreaterThan(1000);
  });
});

test.each(["de", "en"] as const)("invalid input gives only the constants (%s)", (language) => {
  const valid = explain({}, language);
  const invalid = explain({ vehicleCount: 51 }, language);

  expect(invalid.view.constants).toEqual(valid.view.constants);
  expect(invalid.constants.map(([, value]) => value)).toEqual([
    "44 kW",
    "11 kW",
    "4 kW",
    language === "de" ? "90 %" : "90%",
  ]);
  expect(invalid.view).toMatchObject({ consumption: null, values: null, decision: "NONE" });
  expect(invalid.steps).toEqual(Array(9).fill(null));
  expect(invalid.stepNames).toEqual(valid.stepNames);
  expect(invalid.rules.map(([, compared, isMet]) => [compared, isMet])).toEqual(
    Array(3).fill([null, null]),
  );
});
