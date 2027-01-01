// @vitest-environment node
import { describe, expect, test } from "vitest";

import {
  quickCheckConstants,
  valuesOf,
  withSavedValues,
  type Source,
  type VehicleClass,
} from "./constants";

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
  });

  test("a source with a publication names it apart from the text", () => {
    expect(constants.chargingEfficiency.source.references).toEqual([
      { name: "ADAC", url: expect.stringMatching(/^https:\/\/www\.adac\.de\//) },
    ]);
  });

  test("every source is complete in both languages", () => {
    for (const { source } of [...Object.values(constants), ...vehicleClasses]) {
      for (const text of [source.text.de, source.text.en]) {
        expect(text.trim()).not.toBe("");
        expect(text).not.toMatch(/PLACEHOLDER|Product requirement|https?:|www\./);
      }
      for (const { name, url } of source.references) {
        expect(name.trim()).not.toBe("");
        expect(new URL(url).protocol).toBe("https:");
      }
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
      expect(source.text.de).toMatch(/^Annahme: \S/);
      expect(source.text.en).toMatch(/^Assumption: \S/);
    }
  });

  test("TC8: the type checker rejects an incomplete or unknown class", () => {
    const label = { de: "Test", en: "Test" };
    const source: Source = { text: label, references: [] };
    // @ts-expect-error The consumption is missing.
    const incomplete: VehicleClass = { id: "small-car", label, source };
    const unknown: VehicleClass = {
      // @ts-expect-error The ID is unknown.
      id: "spaceship",
      label,
      consumptionKwhPer100Km: 16,
      source,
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

describe("the constants of a stored check", () => {
  const current = { constantsVersion: version, constantValues: valuesOf(quickCheckConstants) };

  test("are the current ones while nothing has changed", () => {
    expect(withSavedValues(quickCheckConstants, current)).toEqual(quickCheckConstants);
  });

  test("keep their version and values, and only different values get their own source", () => {
    const saved = withSavedValues(quickCheckConstants, {
      constantsVersion: "0.9.0",
      constantValues: { ...current.constantValues, baseLoadKw: 10, chargingEfficiency: 0.8 },
    });

    const source = {
      text: { de: "Gespeicherter Wert dieses Checks", en: "Saved value of this check" },
      references: [],
    };
    expect(saved).toEqual({
      ...quickCheckConstants,
      version: "0.9.0",
      baseLoadKw: { value: 10, unit: "kW", source },
      chargingEfficiency: { value: 0.8, unit: "ratio", source },
    });
  });
});
