import { randomUUID } from "node:crypto";

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from "vitest";

import { connectAdmin, deleteVisitors, signInVisitor } from "../testing/visitors";
import {
  createQuickCheck,
  deleteQuickCheck,
  readLatestQuickCheck,
  updateQuickCheck,
  type QuickCheckValues,
  type StoredQuickCheck,
} from "./quick-checks";

const FIRST_TOUR = { start: "06:00", end: "10:00" };
const SECOND_TOUR = { start: "16:00", end: "20:00" };

const admin = connectAdmin();
let visitor: Awaited<ReturnType<typeof signInVisitor>>;
/** An industry of its own: other tests expect the four initial ones. */
let industryId: number;
let values: QuickCheckValues;

const signal = () => AbortSignal.timeout(5_000);
const create = (change: Partial<QuickCheckValues> = {}) =>
  createQuickCheck(visitor.client, randomUUID(), { ...values, ...change }, signal());
const readLatest = () => readLatestQuickCheck(visitor.client, signal());
const update = (id: string, change: Partial<QuickCheckValues>) =>
  updateQuickCheck(visitor.client, id, { ...values, ...change }, signal());
const remove = (id: string) => deleteQuickCheck(visitor.client, id, signal());

beforeAll(async () => {
  visitor = await signInVisitor();
});

afterAll(async () => {
  await deleteVisitors(visitor.id);
});

beforeEach(async () => {
  const { data } = await admin
    .from("industries")
    .insert({
      name_de: `Test ${randomUUID()}`,
      name_en: `Test ${randomUUID()}`,
      tour_start: "06:00",
      tour_end: "10:00",
      km_per_day: 1,
      work_days: [1],
      vehicle_count: 1,
      vehicle_class: "small-car",
      source: "Test",
    })
    .select("id")
    .single()
    .throwOnError();
  industryId = data.id;
  values = {
    industryId,
    tours: [FIRST_TOUR],
    kmPerDay: 80.25,
    workDays: [1, 3, 7],
    vehicleCount: 5,
    vehicleClassId: "small-car",
    consumptionKwhPer100Km: 16.1,
    decision: "GO",
    reasons: [],
    totalPowerKw: 4 + 40 / 9,
    constantsVersion: "1.0.0",
    constantValues: {
      gridLimitKw: 44,
      maxChargingPowerPerVehicleKw: 11,
      baseLoadKw: 4,
      chargingEfficiency: 0.9,
    },
  };
});

afterEach(async () => {
  await admin.from("quick_checks").delete().eq("owner_id", visitor.id).throwOnError();
  await admin.from("industries").delete().eq("id", industryId).throwOnError();
});

function valuesOf(check: StoredQuickCheck | null) {
  expect(check).not.toBeNull();
  const { id, ownerId, createdAt, updatedAt, ...rest } = check!;
  expect([id, ownerId, createdAt, updatedAt].every(Boolean)).toBe(true);
  return rest;
}

describe("a stored check comes back unchanged", () => {
  test.each<[string, Partial<QuickCheckValues>]>([
    ["with one tour, weekdays and decimals", {}],
    ["with two tours", { tours: [FIRST_TOUR, SECOND_TOUR] }],
    ["with a second tour across midnight", { tours: [FIRST_TOUR, { start: "22:00", end: "02:00" }] }],
    ["with reasons", { decision: "NO_GO", reasons: ["VEHICLE_WINDOW_TOO_SHORT", "GRID_LIMIT_EXCEEDED"] }],
  ])("%s", async (_case, change) => {
    const created = await create(change);

    expect(valuesOf(created)).toEqual({
      ...values,
      ...change,
      // Supabase returns numbers with 15 significant digits.
      totalPowerKw: expect.closeTo(values.totalPowerKw, 12),
    });
    expect(created.ownerId).toBe(visitor.id);
    expect(await readLatest()).toEqual(created);
  });
});

describe("the latest check", () => {
  test("is the most recently changed one", async () => {
    const a = await create({ vehicleCount: 1 });
    const b = await create({ vehicleCount: 2 });
    expect((await readLatest())?.id).toBe(b.id);

    const updated = await update(a.id, { vehicleCount: 3, totalPowerKw: 6 });

    expect(await readLatest()).toEqual(updated);
    expect(updated).toMatchObject({ id: a.id, vehicleCount: 3, totalPowerKw: 6 });
  });

  test("does not exist after the only check was deleted", async () => {
    const { id } = await create();

    expect(await remove(id)).toBe(true);

    expect(await readLatest()).toBeNull();
  });
});

describe("an update", () => {
  test("replaces all values and keeps ID, owner and creation time", async () => {
    const before = await create();
    const change: QuickCheckValues = {
      industryId,
      tours: [{ start: "08:00", end: "18:00" }],
      kmPerDay: 180,
      workDays: [2],
      vehicleCount: 30,
      vehicleClassId: "compact-van",
      consumptionKwhPer100Km: 20,
      decision: "NO_GO",
      reasons: ["GRID_LIMIT_EXCEEDED"],
      totalPowerKw: 89.7,
      constantsVersion: "2.0.0",
      constantValues: {
        gridLimitKw: 43.5,
        maxChargingPowerPerVehicleKw: 7.4,
        baseLoadKw: 0,
        chargingEfficiency: 1,
      },
    };

    const after = await update(before.id, change);

    expect(after).toEqual({
      id: before.id,
      ownerId: before.ownerId,
      createdAt: before.createdAt,
      updatedAt: expect.any(String),
      ...change,
    });
    expect(Date.parse(after!.updatedAt)).toBeGreaterThan(Date.parse(before.updatedAt));
  });

  test("adds and removes the second tour", async () => {
    const { id } = await create();

    await update(id, { tours: [FIRST_TOUR, SECOND_TOUR] });
    expect((await readLatest())?.tours).toEqual([FIRST_TOUR, SECOND_TOUR]);

    await update(id, { tours: [{ start: "06:00", end: "20:00" }] });
    expect((await readLatest())?.tours).toEqual([{ start: "06:00", end: "20:00" }]);
  });

  test("of only the second tour renews the time of the last change", async () => {
    const before = await create();

    const after = await update(before.id, { tours: [FIRST_TOUR, SECOND_TOUR] });

    expect(Date.parse(after!.updatedAt)).toBeGreaterThan(Date.parse(before.updatedAt));
  });

  test("of a deleted check returns null and stores nothing", async () => {
    const { id } = await create();
    await remove(id);

    expect(await update(id, {})).toBeNull();
    expect(await readLatest()).toBeNull();
  });
});

describe("a deletion", () => {
  test("removes only the given check", async () => {
    const a = await create();
    const b = await create();

    expect(await remove(a.id)).toBe(true);

    const { data } = await admin.from("quick_checks").select("id").eq("owner_id", visitor.id);
    expect(data).toEqual([{ id: b.id }]);
    expect(await readLatest()).toEqual(b);
  });

  test("of a check that does not exist returns false", async () => {
    expect(await remove(randomUUID())).toBe(false);
  });
});

test("checks survive the deletion of their industry, otherwise unchanged", async () => {
  const older = await create();
  const latest = await create({ industryId: null });

  await admin.from("industries").delete().eq("id", industryId).throwOnError();

  // Losing the industry is no change by the visitor, so the order stays.
  expect(await readLatest()).toEqual(latest);
  await remove(latest.id);
  expect(await readLatest()).toEqual({ ...older, industryId: null });
});
