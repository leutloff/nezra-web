import { describe, expect, test } from "vitest";

import { validateInput } from "../quick-check/validate-input";
import type { NumberField } from "./error-texts";
import { messages } from "./language";

const valid = {
  tours: [{ start: "04:00", end: "12:00" }],
  kmPerDay: 120,
  workDaysPerWeek: 6,
  vehicleCount: 3,
  vehicleClassId: "compact-van",
  consumptionKwhPer100Km: 22,
};

function errorsWith(field: NumberField, value: number) {
  const validation = validateInput({ ...valid, [field]: value });
  return validation.ok ? [] : validation.errors;
}

describe.each(["de", "en"] as const)("the texts for OUT_OF_RANGE (%s)", (language) => {
  const texts = messages[language].errors.OUT_OF_RANGE;

  test.each([
    ["kmPerDay", 0.01],
    ["vehicleCount", 1],
    ["consumptionKwhPer100Km", 0.01],
  ] as const)("name the limits of %s", (field, step) => {
    // Only the first two numbers are limits: the unit is "kWh/100 km".
    const [min, max] = (texts[field].match(/\d+/g) ?? []).map(Number);
    const outOfRange = [{ field, code: "OUT_OF_RANGE" }];

    expect(errorsWith(field, min)).toEqual([]);
    expect(errorsWith(field, max)).toEqual([]);
    expect(errorsWith(field, min - step)).toEqual(outOfRange);
    expect(errorsWith(field, max + step)).toEqual(outOfRange);
  });
});

test("no weekday is OUT_OF_RANGE, and one is enough", () => {
  expect(errorsWith("workDaysPerWeek", 0)).toEqual([
    { field: "workDaysPerWeek", code: "OUT_OF_RANGE" },
  ]);
  expect(errorsWith("workDaysPerWeek", 1)).toEqual([]);
});
