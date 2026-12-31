import { describe, expect, test } from "vitest";

import {
  emptyFormValues,
  fromIndustry,
  isConsumptionAdjusted,
  isEdited,
  parseNumber,
  toQuickCheckInput,
  type FormValues,
  type IndustryPreset,
} from "./form-values";
import { validateInput } from "./validate-input";

const bakery: IndustryPreset = {
  tours: [{ start: "04:00", end: "12:00" }],
  kmPerDay: 120,
  workDays: [1, 2, 3, 4, 5, 6],
  vehicleCount: 3,
  vehicleClassId: "compact-van",
};

const careService: IndustryPreset = {
  tours: [
    { start: "06:00", end: "10:00" },
    { start: "16:00", end: "20:00" },
  ],
  kmPerDay: 80,
  workDays: [7, 1, 2, 3, 4, 5, 6],
  vehicleCount: 5,
  vehicleClassId: "small-car",
};

test.each([
  ["22", 22],
  ["22,5", 22.5],
  ["22.5", 22.5],
  ["22,55", 22.55],
  [" 22 ", 22],
  ["-5", -5],
  ["1.000", null],
  ["1,000", null],
  ["22,", null],
  ["1e3", null],
  ["12a", null],
  ["", null],
])("parseNumber reads %j as %j", (text, number) => {
  expect(parseNumber(text)).toBe(number);
});

describe("fromIndustry", () => {
  test("fills all values with one tour", () => {
    expect(fromIndustry(bakery)).toEqual({
      tours: [{ start: "04:00", end: "12:00" }],
      kmPerDay: "120",
      workDays: [1, 2, 3, 4, 5, 6],
      vehicleCount: "3",
      vehicleClassId: "compact-van",
      consumption: "22",
    });
  });

  test("fills all values with two tours and sorts the weekdays", () => {
    expect(fromIndustry(careService)).toEqual({
      tours: careService.tours,
      kmPerDay: "80",
      workDays: [1, 2, 3, 4, 5, 6, 7],
      vehicleCount: "5",
      vehicleClassId: "small-car",
      consumption: "16",
    });
  });
});

describe("toQuickCheckInput", () => {
  test("turns text into the numbers that validateInput accepts", () => {
    const values = { ...fromIndustry(bakery), consumption: "22,5" };

    expect(validateInput(toQuickCheckInput(values))).toEqual({
      ok: true,
      input: {
        tours: bakery.tours,
        kmPerDay: 120,
        workDaysPerWeek: 6,
        vehicleCount: 3,
        vehicleClassId: "compact-van",
        consumptionKwhPer100Km: 22.5,
      },
    });
  });

  test("leaves invalid text to validateInput", () => {
    const values = { ...fromIndustry(bakery), kmPerDay: "1.000", vehicleCount: "-5" };

    expect(validateInput(toQuickCheckInput(values))).toEqual({
      ok: false,
      errors: [
        { field: "kmPerDay", code: "NOT_A_NUMBER" },
        { field: "vehicleCount", code: "OUT_OF_RANGE" },
      ],
    });
  });
});

describe("isEdited", () => {
  test.each<[string, Partial<FormValues>, boolean]>([
    ["no change", {}, false],
    ["an undone change", { kmPerDay: "120", workDays: [1, 2, 3, 4, 5, 6] }, false],
    ["another way to write the number", { kmPerDay: "120,0" }, false],
    ["other kilometers", { kmPerDay: "90" }, true],
    ["invalid text", { kmPerDay: "120a" }, true],
    ["an empty field", { vehicleCount: "" }, true],
    ["another time", { tours: [{ start: "04:00", end: "12:05" }] }, true],
    ["a second tour", { tours: [...bakery.tours, { start: "", end: "" }] }, true],
    ["another weekday", { workDays: [1, 2, 3, 4, 5, 7] }, true],
    ["another class", { vehicleClassId: "large-van" }, true],
    ["another consumption", { consumption: "25" }, true],
  ])("%s", (_case, change, edited) => {
    expect(isEdited({ ...fromIndustry(bakery), ...change }, bakery)).toBe(edited);
  });

  test("compares with the empty form if no industry is chosen", () => {
    expect(isEdited(emptyFormValues, null)).toBe(false);
    expect(isEdited({ ...emptyFormValues, kmPerDay: "80" }, null)).toBe(true);
    expect(isEdited({ ...emptyFormValues, kmPerDay: "a" }, null)).toBe(true);
    expect(isEdited(fromIndustry(bakery), null)).toBe(true);
  });
});

test.each<[Partial<FormValues>, boolean]>([
  [{}, false],
  [{ consumption: "22,0" }, false],
  [{ consumption: "25" }, true],
  [{ consumption: "" }, true],
  [{ consumption: "25", vehicleClassId: "" }, false],
])("isConsumptionAdjusted for %j is %j", (change, adjusted) => {
  expect(isConsumptionAdjusted({ ...fromIndustry(bakery), ...change })).toBe(adjusted);
});
