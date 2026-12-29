// @vitest-environment node
import { describe, expect, test } from "vitest";

import { validateInput } from "./validate-input";

const valid = {
  tours: [{ start: "04:00", end: "12:00" }],
  kmPerDay: 120,
  workDaysPerWeek: 6,
  vehicleCount: 3,
  vehicleClassId: "compact-van",
  consumptionKwhPer100Km: 22,
};

function errorsFor(change: object) {
  const validation = validateInput({ ...valid, ...change });
  expect(validation).not.toHaveProperty("input");
  return validation.ok ? [] : validation.errors;
}

function tour(start: unknown, end: unknown) {
  return { start, end };
}

describe("reject invalid input", () => {
  test.each([
    ["vehicleCount", 0, "OUT_OF_RANGE"],
    ["vehicleCount", 51, "OUT_OF_RANGE"],
    ["vehicleCount", 2.5, "NOT_A_WHOLE_NUMBER"],
    ["kmPerDay", 0, "OUT_OF_RANGE"],
    ["kmPerDay", 1001, "OUT_OF_RANGE"],
    ["workDaysPerWeek", 0, "OUT_OF_RANGE"],
    ["workDaysPerWeek", 8, "OUT_OF_RANGE"],
    ["workDaysPerWeek", 2.5, "NOT_A_WHOLE_NUMBER"],
    ["consumptionKwhPer100Km", 0, "OUT_OF_RANGE"],
    ["consumptionKwhPer100Km", 201, "OUT_OF_RANGE"],
  ])("numbers outside the limits (TC7): %s %d", (field, value, code) => {
    expect(errorsFor({ [field]: value })).toEqual([{ field, code }]);
  });

  test.each([
    ["vehicleCount", 1],
    ["vehicleCount", 50],
    ["kmPerDay", 1],
    ["kmPerDay", 1000],
    ["workDaysPerWeek", 1],
    ["workDaysPerWeek", 7],
    ["consumptionKwhPer100Km", 1],
    ["consumptionKwhPer100Km", 200],
  ])("numbers at the limits: %s %d", (field, value) => {
    const input = { ...valid, [field]: value };
    expect(validateInput(input)).toEqual({ ok: true, input });
  });

  test.each(["spaceship", undefined, 1])("unknown vehicle class (TC7): %s", (vehicleClassId) => {
    expect(errorsFor({ vehicleClassId })).toEqual([
      { field: "vehicleClassId", code: "UNKNOWN_VEHICLE_CLASS" },
    ]);
  });

  test.each([undefined, null, "120", Infinity, NaN])("not a number: %s", (kmPerDay) => {
    expect(errorsFor({ kmPerDay })).toEqual([{ field: "kmPerDay", code: "NOT_A_NUMBER" }]);
  });
});

describe("reject invalid tours", () => {
  test.each(["25:00", "24:00", "04:03", "4 am", "4:00", "04:00\n", 400, undefined])(
    "invalid time (TC7): %j",
    (time) => {
      expect(errorsFor({ tours: [tour(time, "12:00")] })).toEqual([
        { field: "tours.0.start", code: "INVALID_TIME" },
      ]);
      expect(errorsFor({ tours: [tour("04:00", "06:00"), tour("08:00", time)] })).toEqual([
        { field: "tours.1.end", code: "INVALID_TIME" },
      ]);
    },
  );

  test("the first and the last time of a day are valid", () => {
    expect(validateInput({ ...valid, tours: [tour("00:00", "23:55")] }).ok).toBe(true);
  });

  test("start equals end (TC6)", () => {
    expect(errorsFor({ tours: [tour("08:00", "08:00")] })).toEqual([
      { field: "tours.0", code: "INVALID_WINDOW" },
    ]);
    expect(errorsFor({ tours: [tour("06:00", "10:00"), tour("12:00", "12:00")] })).toEqual([
      { field: "tours.1", code: "INVALID_WINDOW" },
    ]);
  });

  test.each([
    ["09:00", "12:00"],
    ["10:00", "12:00"],
    ["16:00", "07:00"],
    ["16:00", "06:00"],
  ])("tours without a break: 06:00 to 10:00 and %s to %s", (start, end) => {
    expect(errorsFor({ tours: [tour("06:00", "10:00"), tour(start, end)] })).toEqual([
      { field: "tours.1", code: "OVERLAPPING_TOURS" },
    ]);
  });

  test.each([
    [[tour("06:00", "10:00"), tour("22:00", "02:00")]],
    [[tour("22:00", "02:00"), tour("06:00", "10:00")]],
  ])("one of two tours may cross midnight", (tours) => {
    expect(validateInput({ ...valid, tours }).ok).toBe(true);
  });

  test.each([
    [[]],
    [[tour("01:00", "02:00"), tour("03:00", "04:00"), tour("05:00", "06:00")]],
    [undefined],
    ["04:00"],
  ])("wrong number of tours: %j", (tours) => {
    expect(errorsFor({ tours })).toEqual([{ field: "tours", code: "INVALID_TOUR_COUNT" }]);
  });

  test("an entry that is not a tour has two invalid times", () => {
    expect(errorsFor({ tours: [null] })).toEqual([
      { field: "tours.0.start", code: "INVALID_TIME" },
      { field: "tours.0.end", code: "INVALID_TIME" },
    ]);
  });
});

describe("errors for every field", () => {
  test("two invalid fields", () => {
    const errors = errorsFor({ vehicleCount: 0, kmPerDay: 1001 });
    expect(errors).toHaveLength(2);
    expect(errors).toEqual(
      expect.arrayContaining([
        { field: "vehicleCount", code: "OUT_OF_RANGE" },
        { field: "kmPerDay", code: "OUT_OF_RANGE" },
      ]),
    );
  });

  test.each([null, undefined, "text", {}])("%j gives an error for every field", (data) => {
    expect(validateInput(data)).toEqual({
      ok: false,
      errors: [
        { field: "tours", code: "INVALID_TOUR_COUNT" },
        { field: "kmPerDay", code: "NOT_A_NUMBER" },
        { field: "workDaysPerWeek", code: "NOT_A_NUMBER" },
        { field: "vehicleCount", code: "NOT_A_NUMBER" },
        { field: "vehicleClassId", code: "UNKNOWN_VEHICLE_CLASS" },
        { field: "consumptionKwhPer100Km", code: "NOT_A_NUMBER" },
      ],
    });
  });
});

test("valid input keeps only the known fields", () => {
  const data = { ...valid, extra: 1, tours: [{ ...valid.tours[0], extra: 1 }] };
  expect(validateInput(data)).toEqual({ ok: true, input: valid });
});
