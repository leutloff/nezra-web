import { randomUUID } from "node:crypto";

import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, inject, test } from "vitest";

import type { Tables, TablesInsert, TablesUpdate } from "./supabase/database.types";
import {
  connect,
  connectAdmin,
  deleteVisitors,
  signInVisitor,
  type TestClient,
} from "./testing/visitors";

// These tests bypass the app: only the database can reject the requests.

type Row = Tables<"quick_checks">;
type Visitor = Awaited<ReturnType<typeof signInVisitor>>;

const NOT_ALLOWED = "42501";

const values: TablesInsert<"quick_checks"> = {
  tour_start: "06:00",
  tour_end: "10:00",
  km_per_day: 80,
  work_days: [1, 2, 3, 4, 5],
  vehicle_count: 5,
  vehicle_class: "small-car",
  consumption_kwh_per_100_km: 16,
  decision: "GO",
  reasons: [],
  total_power_kw: 7.5,
  constants_version: "1.0.0",
  grid_limit_kw: 44,
  max_charging_power_per_vehicle_kw: 11,
  base_load_kw: 4,
  charging_efficiency: 0.9,
};

const admin = connectAdmin();
let a: Visitor;
let b: Visitor;
let checkOfA: Row;

beforeAll(async () => {
  [a, b] = await Promise.all([signInVisitor(), signInVisitor()]);
});

afterAll(async () => {
  await deleteVisitors(a.id, b.id);
});

beforeEach(async () => {
  checkOfA = await insert(a.client);
});

afterEach(async () => {
  const { error } = await admin.from("quick_checks").delete().in("owner_id", [a.id, b.id]);
  if (error) throw error;
});

async function insert(client: TestClient): Promise<Row> {
  const { data, error } = await client.from("quick_checks").insert(values).select().single();
  if (error) throw error;
  return data;
}

async function checksOf(...owners: Visitor[]): Promise<Row[]> {
  const { data, error } = await admin
    .from("quick_checks")
    .select()
    .in("owner_id", owners.map(({ id }) => id));
  if (error) throw error;
  return data;
}

async function expectOnlyTheUnchangedCheckOfA() {
  expect(await checksOf(a, b)).toEqual([checkOfA]);
}

test("two anonymous visitors have different IDs and no name or email address", () => {
  expect(a.id).not.toBe(b.id);
  for (const { user } of [a, b]) {
    expect(user.is_anonymous).toBe(true);
    expect(user.email ?? "").toBe("");
    expect(user.phone ?? "").toBe("");
    expect(user.user_metadata).toEqual({});
  }
});

test("a check belongs to the visitor who inserts it", () => {
  expect(checkOfA.owner_id).toBe(a.id);
});

describe("visitor B", () => {
  test("cannot read A's check", async () => {
    const all = await b.client.from("quick_checks").select();
    const byId = await b.client.from("quick_checks").select().eq("id", checkOfA.id);

    expect(all).toMatchObject({ data: [], error: null });
    expect(byId).toMatchObject({ data: [], error: null });
  });

  // Without `select()`, the request does not need the read policy to answer.
  test("cannot change A's check", async () => {
    const { count, error } = await b.client
      .from("quick_checks")
      .update({ vehicle_count: 1 }, { count: "exact" })
      .eq("id", checkOfA.id);

    expect({ count, error }).toEqual({ count: 0, error: null });
    await expectOnlyTheUnchangedCheckOfA();
  });

  test("cannot delete A's check", async () => {
    const { count, error } = await b.client
      .from("quick_checks")
      .delete({ count: "exact" })
      .eq("id", checkOfA.id);

    expect({ count, error }).toEqual({ count: 0, error: null });
    await expectOnlyTheUnchangedCheckOfA();
  });

  test("cannot insert a check for A", async () => {
    const { error } = await b.client.from("quick_checks").insert({ ...values, owner_id: a.id });

    expect(error?.code).toBe(NOT_ALLOWED);
    await expectOnlyTheUnchangedCheckOfA();
  });

  test("cannot give their own check to A", async () => {
    const own = await insert(b.client);

    const { error } = await b.client
      .from("quick_checks")
      .update({ owner_id: a.id })
      .eq("id", own.id);

    expect(error?.code).toBe(NOT_ALLOWED);
    expect(await checksOf(b)).toEqual([own]);
  });
});

test("a request without an identity cannot access checks", async () => {
  const table = () => connect(inject("localBackend").publishableKey).from("quick_checks");

  const answers = [
    await table().select(),
    await table().insert(values),
    await table().update({ vehicle_count: 1 }).eq("id", checkOfA.id),
    await table().delete().eq("id", checkOfA.id),
  ];

  expect(answers.map(({ error }) => error?.code)).toEqual(Array(4).fill(NOT_ALLOWED));
  await expectOnlyTheUnchangedCheckOfA();
});

describe("visitors cannot set", () => {
  test.each<[string, TablesUpdate<"quick_checks">]>([
    ["id", { id: randomUUID() }],
    ["created_at", { created_at: "2020-01-01T00:00:00Z" }],
    ["updated_at", { updated_at: "2099-01-01T00:00:00Z" }],
  ])("%s", async (_column, change) => {
    const inserted = await a.client.from("quick_checks").insert({ ...values, ...change });
    const updated = await a.client.from("quick_checks").update(change).eq("id", checkOfA.id);

    expect(inserted.error?.code).toBe(NOT_ALLOWED);
    expect(updated.error?.code).toBe(NOT_ALLOWED);
    await expectOnlyTheUnchangedCheckOfA();
  });
});

const TIME_STEPS = "tour_times_in_5_minute_steps_before_24_00";
const SECOND_TIME_STEPS = "second_tour_times_in_5_minute_steps_before_24_00";
const WORK_DAYS = "work_days_from_1_to_7_without_duplicates";
const START_AND_END = "second_tour_has_start_and_end";
const BREAKS = "second_tour_leaves_breaks_around_first_tour";
const NOT_NULL = "violates not-null constraint";

function secondTour(start: string, end: string): TablesUpdate<"quick_checks"> {
  return { second_tour_start: start, second_tour_end: end };
}

describe("the database rejects", () => {
  test.each<[string, TablesUpdate<"quick_checks">, string]>([
    ["0.99 km", { km_per_day: 0.99 }, "km_per_day_from_1_to_1000"],
    ["1000.01 km", { km_per_day: 1000.01 }, "km_per_day_from_1_to_1000"],
    ["80.125 km", { km_per_day: 80.125 }, "km_per_day_has_at_most_2_decimals"],
    ["no vehicle", { vehicle_count: 0 }, "vehicle_count_from_1_to_50"],
    ["51 vehicles", { vehicle_count: 51 }, "vehicle_count_from_1_to_50"],
    ["0.99 kWh", { consumption_kwh_per_100_km: 0.99 }, "consumption_from_1_to_200"],
    ["200.01 kWh", { consumption_kwh_per_100_km: 200.01 }, "consumption_from_1_to_200"],
    [
      "16.001 kWh",
      { consumption_kwh_per_100_km: 16.001 },
      "consumption_has_at_most_2_decimals",
    ],
    ["a class it does not know", { vehicle_class: "truck" as never }, "enum vehicle_class"],
    ["a start of 06:03", { tour_start: "06:03" }, TIME_STEPS],
    ["an end of 10:00:01", { tour_end: "10:00:01" }, TIME_STEPS],
    ["a start of 24:00", { tour_start: "24:00" }, TIME_STEPS],
    ["an end of 24:00", { tour_end: "24:00" }, TIME_STEPS],
    ["a start equal to the end", { tour_start: "10:00" }, "tour_start_differs_from_end"],
    ["no work day", { work_days: [] }, WORK_DAYS],
    ["a repeated work day", { work_days: [1, 1] }, WORK_DAYS],
    ["work day 0", { work_days: [0] }, WORK_DAYS],
    ["work day 8", { work_days: [8] }, WORK_DAYS],
    ["an empty work day", { work_days: [1, null as never] }, WORK_DAYS],
    ["another decision", { decision: "MAYBE", reasons: ["X"] }, "decision_is_go_or_no_go"],
    ["GO with a reason", { reasons: ["X"] }, "decision_is_go_exactly_without_reasons"],
    ["NO_GO without a reason", { decision: "NO_GO" }, "decision_is_go_exactly_without_reasons"],
    ["no total power", { total_power_kw: null as never }, NOT_NULL],
    ["no version", { constants_version: null as never }, NOT_NULL],
    ["only a second start", { second_tour_start: "16:00" }, START_AND_END],
    ["only a second end", { second_tour_end: "20:00" }, START_AND_END],
    ["a second start of 16:03", secondTour("16:03", "20:00"), SECOND_TIME_STEPS],
    ["a second end of 16:03", secondTour("15:00", "16:03"), SECOND_TIME_STEPS],
    ["a second start of 24:00", secondTour("24:00", "02:00"), SECOND_TIME_STEPS],
    ["a second end of 24:00", secondTour("16:00", "24:00"), SECOND_TIME_STEPS],
    ["a second tour from 09:00 to 12:00", secondTour("09:00", "12:00"), BREAKS],
    ["a second tour from 10:00 to 12:00", secondTour("10:00", "12:00"), BREAKS],
    ["a second tour from 16:00 to 06:00", secondTour("16:00", "06:00"), BREAKS],
    ["a second tour from 16:00 to 07:00", secondTour("16:00", "07:00"), BREAKS],
  ])("%s", async (_case, change, rule) => {
    const inserted = await a.client.from("quick_checks").insert({ ...values, ...change });
    const updated = await a.client.from("quick_checks").update(change).eq("id", checkOfA.id);

    expect(inserted.error?.message).toContain(rule);
    expect(updated.error?.message).toContain(rule);
    await expectOnlyTheUnchangedCheckOfA();
  });
});

describe("the database rejects as constant", () => {
  const LIMITS = {
    grid_limit_kw: "grid_limit_is_positive",
    max_charging_power_per_vehicle_kw: "max_charging_power_is_positive",
    base_load_kw: "base_load_is_not_negative",
    charging_efficiency: "charging_efficiency_is_at_most_1",
  };
  const columns = Object.keys(LIMITS) as (keyof typeof LIMITS)[];

  // JSON has no NaN and no Infinity, but the database reads them from a text.
  const cases = columns.flatMap((column) => [
    ...(column === "base_load_kw" ? [] : [[column, 0] as const]),
    ...(column === "charging_efficiency" ? [[column, 1.01] as const] : []),
    [column, -1] as const,
    [column, "NaN"] as const,
    [column, "Infinity"] as const,
    [column, "-Infinity"] as const,
    [column, null] as const,
  ]);

  test.each(cases)("%s = %s", async (column, value) => {
    const change = { [column]: value } as TablesUpdate<"quick_checks">;
    const rule = value === null ? NOT_NULL : LIMITS[column];

    const inserted = await a.client.from("quick_checks").insert({ ...values, ...change });
    const updated = await a.client.from("quick_checks").update(change).eq("id", checkOfA.id);

    expect(inserted.error?.message).toContain(rule);
    expect(updated.error?.message).toContain(rule);
    await expectOnlyTheUnchangedCheckOfA();
  });
});

test("a change of only a constant renews the time of the last change", async () => {
  const { data } = await a.client
    .from("quick_checks")
    .update({ base_load_kw: 5 })
    .eq("id", checkOfA.id)
    .select()
    .single()
    .throwOnError();

  expect(Date.parse(data.updated_at)).toBeGreaterThan(Date.parse(checkOfA.updated_at));
});

describe("the database accepts", () => {
  test.each<[string, TablesUpdate<"quick_checks">]>([
    ["no base load and no losses", { base_load_kw: 0, charging_efficiency: 1 }],
    ["no second tour", { second_tour_start: null, second_tour_end: null }],
    ["a second tour from 16:00 to 20:00", secondTour("16:00:00", "20:00:00")],
    ["a second tour from 22:00 to 02:00", secondTour("22:00:00", "02:00:00")],
    [
      "the lowest limits",
      { km_per_day: 1, vehicle_count: 1, consumption_kwh_per_100_km: 1, work_days: [7] },
    ],
    [
      "the highest limits",
      {
        km_per_day: 1000,
        vehicle_count: 50,
        consumption_kwh_per_100_km: 200,
        work_days: [1, 2, 3, 4, 5, 6, 7],
      },
    ],
  ])("%s", async (_case, change) => {
    const { data, error } = await a.client
      .from("quick_checks")
      .update(change)
      .eq("id", checkOfA.id)
      .select();

    expect(error).toBeNull();
    expect(data).toMatchObject([change]);
  });
});
