// @vitest-environment node
import { describe, expect, test } from "vitest";

import type { StoredQuickCheck } from "../lib/backend/quick-checks";
import { quickCheckConstants, valuesOf } from "../lib/quick-check/constants";
import {
  initialState,
  quickCheckReducer,
  restoredState,
  type QuickCheckAction,
} from "./quick-check-state";
import { storedCheck } from "./testing/fake-backend";
import { bakery, butcher, careService, industries } from "./testing/open-start-page";

const savedConstants = {
  constantsVersion: "0.9.0",
  constantValues: { ...valuesOf(quickCheckConstants), baseLoadKw: 10 },
};
const stored = (change: Partial<StoredQuickCheck> = {}) =>
  storedCheck({ ...savedConstants, industryId: bakery.id, ...change });

describe("restoring a check", () => {
  test.each([
    ["one tour", [{ start: "04:00", end: "12:00" }]],
    ["two tours", careService.tours],
  ])("with %s fills all inputs", (_case, tours) => {
    const check = stored({ tours, workDays: [6, 1], kmPerDay: 80.25, consumptionKwhPer100Km: 22.5 });

    expect(restoredState(check, industries, "de")).toEqual({
      industry: bakery,
      industryId: bakery.id,
      pendingIndustry: null,
      values: {
        tours,
        kmPerDay: "80,25",
        workDays: [1, 6],
        vehicleCount: "3",
        vehicleClassId: "compact-van",
        consumption: "22,5",
      },
      visited: [],
      replacedConsumption: null,
      savedConstants,
      isChanged: false,
    });
  });

  test("uses the decimal sign of the language", () => {
    const check = stored({ consumptionKwhPer100Km: 22.5 });

    expect(restoredState(check, industries, "de").values.consumption).toBe("22,5");
    expect(restoredState(check, industries, "en").values.consumption).toBe("22.5");
  });

  test.each([
    ["an unknown industry", 999, industries],
    ["no industry", null, industries],
    ["an industry while none is stored", bakery.id, []],
  ])("with %s marks none", (_case, industryId, available) => {
    expect(restoredState(stored({ industryId }), available, "de")).toMatchObject({
      industry: null,
      industryId: null,
    });
  });
});

describe("industries that arrive later", () => {
  const restored = restoredState(stored(), null, "de");

  test("are not needed to keep the ID", () => {
    expect(restored).toMatchObject({ industry: null, industryId: bakery.id });
    expect(
      quickCheckReducer(restored, { type: "industriesLoaded", industries: null }),
    ).toMatchObject({ industry: null, industryId: bakery.id });
  });

  test("mark the one with this ID and change nothing else", () => {
    expect(quickCheckReducer(restored, { type: "industriesLoaded", industries })).toEqual({
      ...restored,
      industry: bakery,
    });
  });

  test("clear the ID if there is none with it", () => {
    expect(
      quickCheckReducer(restored, { type: "industriesLoaded", industries: [butcher] }),
    ).toEqual({ ...restored, industryId: null });
  });

  test("do not replace a restored check without an industry", () => {
    const state = restoredState(stored({ industryId: null }), null, "de");

    expect(quickCheckReducer(state, { type: "industriesLoaded", industries })).toBe(state);
  });

  test("fill an empty form, which is no change by the visitor", () => {
    expect(
      quickCheckReducer(initialState(null), { type: "industriesLoaded", industries }),
    ).toEqual(initialState(industries));
  });
});

describe("the constants of a restored check", () => {
  const restored = restoredState(stored(), industries, "de");

  test.each<QuickCheckAction>([
    { type: "tourChanged", index: 0, change: { start: "05:00" } },
    { type: "secondTourAdded" },
    { type: "secondTourRemoved" },
    { type: "kmPerDayChanged", text: "1" },
    { type: "workDayToggled", day: 7 },
    { type: "vehicleCountChanged", text: "4" },
    { type: "vehicleClassChosen", id: "small-car" },
    { type: "consumptionChanged", text: "30" },
    { type: "consumptionReset" },
    { type: "industryChosen", industry: butcher },
  ])("are dropped by $type", (action) => {
    expect(quickCheckReducer(restored, action)).toMatchObject({
      savedConstants: null,
      isChanged: true,
    });
  });

  test("are dropped by confirming that an industry overwrites the inputs", () => {
    const adjusted = restoredState(stored({ kmPerDay: 90 }), industries, "de");
    const asking = quickCheckReducer(adjusted, { type: "industryChosen", industry: butcher });
    expect(asking).toMatchObject({ pendingIndustry: butcher, savedConstants, isChanged: false });

    expect(quickCheckReducer(asking, { type: "overwriteCancelled" })).toEqual(adjusted);
    expect(quickCheckReducer(asking, { type: "overwriteConfirmed" })).toMatchObject({
      industryId: butcher.id,
      savedConstants: null,
      isChanged: true,
    });
  });

  test("stay when a field is left", () => {
    expect(quickCheckReducer(restored, { type: "fieldLeft", field: "kmPerDay" })).toEqual({
      ...restored,
      visited: ["kmPerDay"],
    });
  });
});

describe("a rejected industry", () => {
  const state = initialState([bakery]);

  test("is cleared and the values stay", () => {
    expect(quickCheckReducer(state, { type: "industryRejected", id: bakery.id })).toEqual({
      ...state,
      industry: null,
      industryId: null,
    });
  });

  test("does not clear another one chosen meanwhile", () => {
    expect(quickCheckReducer(state, { type: "industryRejected", id: butcher.id })).toBe(state);
  });
});
