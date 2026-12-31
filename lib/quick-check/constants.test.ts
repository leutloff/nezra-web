// @vitest-environment node
import { describe, expect, test } from "vitest";

import { quickCheckConstants, type VehicleClass } from "./constants";

const { version, vehicleClasses, ...constants } = quickCheckConstants;

describe("constants with their source", () => {
  test("read the constants", () => {
    expect(Object.keys(constants)).toHaveLength(4);
    expect(constants).toMatchObject({
      gridLimitKw: { value: 44, unit: "kW" },
      maxChargingPowerPerVehicleKw: { value: 11, unit: "kW" },
      baseLoadKw: { value: 4, unit: "kW" },
      chargingEfficiency: { value: 0.9, unit: "ratio" },
    });
    for (const { source } of Object.values(constants)) {
      expect(source.trim()).not.toBe("");
      expect(source).not.toContain("PLACEHOLDER");
    }
  });
});

describe("vehicle classes", () => {
  test("read the vehicle classes", () => {
    expect(
      vehicleClasses.map(({ id, label, consumptionKwhPer100Km }) => [
        id,
        label.de,
        label.en,
        consumptionKwhPer100Km,
      ]),
    ).toEqual([
      ["small-car", "Kleinwagen", "Small car", 16],
      ["compact-van", "Kleintransporter", "Compact van", 22],
      ["large-van", "Transporter", "Large van", 26],
      ["refrigerated-van", "Kühltransporter", "Refrigerated van", 30],
    ]);
    for (const { source } of vehicleClasses) {
      expect(source).toMatch(/^Assumption: \S/);
      expect(source).not.toContain("PLACEHOLDER");
    }
  });

  test("TC8: the type checker rejects an incomplete or unknown class", () => {
    const label = { de: "Test", en: "Test" };
    // @ts-expect-error The consumption is missing.
    const incomplete: VehicleClass = { id: "small-car", label, source: "Test" };
    const unknown: VehicleClass = {
      // @ts-expect-error The ID is unknown.
      id: "spaceship",
      label,
      consumptionKwhPer100Km: 16,
      source: "Test",
    };
    // `pnpm typecheck` does the check; an unused @ts-expect-error fails there.
    expect([incomplete, unknown]).toHaveLength(2);
  });
});

test("values change only together with the version", () => {
  // If this fails because a value changed, raise `version` in constants.ts
  // and update this copy. Stored checks name the version they were made with.
  expect({
    version,
    constants: Object.fromEntries(Object.entries(constants).map(([key, { value }]) => [key, value])),
    consumption: Object.fromEntries(
      vehicleClasses.map(({ id, consumptionKwhPer100Km }) => [id, consumptionKwhPer100Km]),
    ),
  }).toEqual({
    version: "2.0.0",
    constants: {
      gridLimitKw: 44,
      maxChargingPowerPerVehicleKw: 11,
      baseLoadKw: 4,
      chargingEfficiency: 0.9,
    },
    consumption: {
      "small-car": 16,
      "compact-van": 22,
      "large-van": 26,
      "refrigerated-van": 30,
    },
  });
});
