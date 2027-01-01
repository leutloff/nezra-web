// @vitest-environment jsdom
import { randomUUID } from "node:crypto";

import { afterEach, beforeEach, describe, expect, inject, test, vi } from "vitest";

import type { StoredQuickCheck } from "../lib/backend/quick-checks";
import { connectAdmin } from "../lib/backend/testing/visitors";
import { ensureVisitor, forgetVisitor } from "../lib/backend/visitor";
import { quickCheckConstants, withSavedValues } from "../lib/quick-check/constants";
import { runQuickCheck } from "../lib/quick-check/run-quick-check";
import {
  createQuickCheck,
  deleteAllQuickChecks,
  deleteQuickCheck,
  readLatestQuickCheck,
  updateQuickCheck,
} from "./quick-check-actions";

// The browser's cookies are the cookies of the request, as in the real app.
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => browserCookies(),
    set: (name: string, value: string, options: { maxAge?: number } = {}) => {
      document.cookie = `${name}=${value}; path=/; max-age=${options.maxAge ?? 3600}`;
    },
  }),
}));

const FIRST_TOUR = { start: "06:00", end: "10:00" };
const SECOND_TOUR = { start: "16:00", end: "20:00" };

const CONSTANT_VALUES = {
  gridLimitKw: 44,
  maxChargingPowerPerVehicleKw: 11,
  baseLoadKw: 4,
  chargingEfficiency: 0.9,
};

const admin = connectAdmin();
let existingUsers: Set<string>;
let bakeryId: number;
let careServiceId: number;
let bakery: Record<string, unknown>;
let careService: Record<string, unknown>;

beforeEach(async () => {
  const { url, publishableKey } = inject("localBackend");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", publishableKey);
  existingUsers = new Set((await users()).map(({ id }) => id));
  bakeryId = await industryId("Bakery");
  careServiceId = await industryId("Care service");
  bakery = {
    industryId: bakeryId,
    tours: [{ start: "08:00", end: "18:00" }],
    kmPerDay: 180,
    workDays: [1, 2, 3, 4, 5],
    vehicleCount: 2,
    vehicleClassId: "compact-van",
    consumptionKwhPer100Km: 20,
  };
  careService = {
    industryId: careServiceId,
    tours: [FIRST_TOUR, SECOND_TOUR],
    kmPerDay: 80,
    workDays: [1, 2, 3, 4, 5, 6, 7],
    vehicleCount: 5,
    vehicleClassId: "small-car",
    consumptionKwhPer100Km: 16,
  };
});

afterEach(async () => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  switchBrowser("");
  for (const { id } of await newUsers()) await admin.auth.admin.deleteUser(id);
});

function browserCookies() {
  return document.cookie
    .split("; ")
    .filter(Boolean)
    .map((cookie) => {
      const separator = cookie.indexOf("=");
      return { name: cookie.slice(0, separator), value: cookie.slice(separator + 1) };
    });
}

/** Replaces all cookies and returns the ones of the previous browser. */
function switchBrowser(cookies: string): string {
  const previous = document.cookie;
  for (const { name } of browserCookies()) document.cookie = `${name}=; path=/; max-age=0`;
  for (const cookie of cookies.split("; ").filter(Boolean)) {
    document.cookie = `${cookie}; path=/; max-age=3600`;
  }
  return previous;
}

async function users() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  return data.users;
}

async function newUsers() {
  return (await users()).filter(({ id }) => !existingUsers.has(id));
}

async function industryId(name: string): Promise<number> {
  const { data } = await admin
    .from("industries")
    .select("id")
    .eq("name_en", name)
    .single()
    .throwOnError();
  return data.id;
}

/** Saves like the screen will do: with an identity, created if needed. */
async function save(inputs: unknown, creationKey: string = randomUUID()) {
  expect(await ensureVisitor()).toEqual({ ok: true });
  return createQuickCheck(creationKey, inputs);
}

async function saved(inputs: unknown): Promise<StoredQuickCheck> {
  const answer = await save(inputs);
  if (!answer.ok) throw new Error(`The save failed: ${JSON.stringify(answer)}`);
  return answer.quickCheck;
}

async function latest(): Promise<StoredQuickCheck | null> {
  const answer = await readLatestQuickCheck();
  if (!answer.ok) throw new Error(`Reading failed: ${answer.error}`);
  return answer.quickCheck;
}

describe("the visitor identity", () => {
  test("is created by the first save, anonymous and without an email address", async () => {
    const check = await saved(bakery);

    const created = await newUsers();
    expect(created).toHaveLength(1);
    expect(created[0]).toMatchObject({ id: check.ownerId, is_anonymous: true, user_metadata: {} });
    expect(created[0].email ?? "").toBe("");
  });

  test("is reused by a second save", async () => {
    const first = await saved(bakery);
    const second = await saved(careService);

    expect(second.ownerId).toBe(first.ownerId);
    expect(second.id).not.toBe(first.id);
    expect(await newUsers()).toHaveLength(1);
  });

  test("is created only once by two saves at the same time", async () => {
    await Promise.all([ensureVisitor(), ensureVisitor()]);

    expect(await newUsers()).toHaveLength(1);
  });

  test("is not created by reading, which finds no check", async () => {
    expect(await readLatestQuickCheck()).toEqual({ ok: true, quickCheck: null });

    expect(await newUsers()).toEqual([]);
    expect(document.cookie).toBe("");
  });

  test("is required to create, update and delete", async () => {
    const noVisitor = { ok: false, error: "no_visitor" };

    expect(await createQuickCheck(randomUUID(), bakery)).toEqual(noVisitor);
    expect(await updateQuickCheck(randomUUID(), bakery)).toEqual(noVisitor);
    expect(await deleteQuickCheck(randomUUID())).toEqual(noVisitor);
    expect(await newUsers()).toEqual([]);
  });

  test("that the cleanup removed leads to no_visitor", async () => {
    const { id, ownerId } = await saved(bakery);
    await admin.auth.admin.deleteUser(ownerId);

    expect(await createQuickCheck(randomUUID(), bakery)).toEqual({ ok: false, error: "no_visitor" });
    expect((await deleteQuickCheck(id)).ok).toBe(false);
    expect(await latest()).toBeNull();
  });
});

describe("a stored check", () => {
  test("for a bakery with one tour is GO", async () => {
    const check = await saved(bakery);

    expect(check).toMatchObject({
      ...bakery,
      decision: "GO",
      reasons: [],
      constantsVersion: quickCheckConstants.version,
      constantValues: CONSTANT_VALUES,
    });
    expect(check.totalPowerKw).toBeCloseTo(7.39, 2);
    expect(await latest()).toEqual(check);
  });

  test("for a care service with two tours is GO", async () => {
    const check = await saved(careService);

    expect(check).toMatchObject({ ...careService, decision: "GO", reasons: [] });
    expect(check.totalPowerKw).toBeCloseTo(8.44, 2);
    expect(await latest()).toEqual(check);
  });

  test("can have a second tour across midnight", async () => {
    const tours = [FIRST_TOUR, { start: "22:00", end: "02:00" }];

    expect((await saved({ ...careService, tours })).tours).toEqual(tours);
  });

  test.each([
    ["a GO", 5, () => bakery],
    ["a NO-GO", 5, () => ({ ...bakery, vehicleCount: 30 })],
    ["two tours", 7, () => careService],
  ])("with %s holds the calculated result", async (_case, workDaysPerWeek, inputs) => {
    const outcome = runQuickCheck({ ...inputs(), workDaysPerWeek });
    if (!outcome.ok) throw new Error("The inputs are invalid.");

    const check = await saved(inputs());

    expect(check.decision).toBe(outcome.result.decision);
    expect(check.reasons).toEqual(outcome.result.reasons);
    expect(check.totalPowerKw).toBeCloseTo(outcome.result.totalPowerKw, 10);
    expect(check.constantsVersion).toBe(outcome.result.constantsVersion);
  });

  test("ignores a submitted result, constants, owner and ID", async () => {
    const id = randomUUID();
    const check = await saved({
      ...bakery,
      vehicleCount: 30,
      id,
      ownerId: randomUUID(),
      decision: "GO",
      reasons: [],
      totalPowerKw: 1,
      constantsVersion: "9.9.9",
      constantValues: { ...CONSTANT_VALUES, gridLimitKw: 100 },
      gridLimitKw: 100,
    });

    expect(check).toMatchObject({
      decision: "NO_GO",
      reasons: ["GRID_LIMIT_EXCEEDED"],
      constantsVersion: quickCheckConstants.version,
      constantValues: CONSTANT_VALUES,
    });
    expect(check.totalPowerKw).toBeGreaterThan(44);
    expect(check.id).not.toBe(id);
    expect((await newUsers()).map((user) => user.id)).toEqual([check.ownerId]);
  });

  test("keeps the result of earlier constants until it is updated", async () => {
    const { id } = await saved(bakery);
    const constantValues = {
      gridLimitKw: 30,
      maxChargingPowerPerVehicleKw: 7.4,
      baseLoadKw: 30.5,
      chargingEfficiency: 0.8,
    };
    const earlierConstants = withSavedValues(quickCheckConstants, {
      constantsVersion: "0.9.0",
      constantValues,
    });
    const outcome = runQuickCheck({ ...bakery, workDaysPerWeek: 5 }, earlierConstants);
    if (!outcome.ok) throw new Error("The inputs are invalid.");
    const { decision, reasons, totalPowerKw } = outcome.result;
    expect(decision).toBe("NO_GO");
    await admin
      .from("quick_checks")
      .update({
        decision,
        reasons,
        total_power_kw: totalPowerKw,
        constants_version: "0.9.0",
        grid_limit_kw: 30,
        max_charging_power_per_vehicle_kw: 7.4,
        base_load_kw: 30.5,
        charging_efficiency: 0.8,
      })
      .eq("id", id)
      .throwOnError();

    const stored = await latest();
    expect(stored).toMatchObject({
      decision,
      reasons,
      totalPowerKw: expect.closeTo(totalPowerKw, 10),
      constantsVersion: "0.9.0",
      constantValues,
    });
    // The stored values are enough to get the stored result again.
    expect(
      runQuickCheck(
        { ...bakery, workDaysPerWeek: 5 },
        withSavedValues(quickCheckConstants, stored!),
      ),
    ).toEqual(outcome);

    expect(await updateQuickCheck(id, bakery)).toMatchObject({
      ok: true,
      quickCheck: {
        decision: "GO",
        reasons: [],
        totalPowerKw: expect.closeTo(7.39, 2),
        constantsVersion: quickCheckConstants.version,
        constantValues: CONSTANT_VALUES,
      },
    });
  });
});

describe("an update", () => {
  test("changes inputs, result and time of the last change only", async () => {
    const before = await saved(bakery);

    const answer = await updateQuickCheck(before.id, { ...bakery, vehicleCount: 30 });

    const after = await latest();
    expect(answer).toEqual({ ok: true, quickCheck: after });
    expect(after).toMatchObject({
      id: before.id,
      ownerId: before.ownerId,
      createdAt: before.createdAt,
      vehicleCount: 30,
      decision: "NO_GO",
      reasons: ["GRID_LIMIT_EXCEEDED"],
    });
    expect(Date.parse(after!.updatedAt)).toBeGreaterThan(Date.parse(before.updatedAt));
  });

  test("adds and removes the second tour and recalculates the power", async () => {
    const { id } = await saved({ ...careService, tours: [FIRST_TOUR] });

    await updateQuickCheck(id, careService);
    expect(await latest()).toMatchObject({
      id,
      tours: [FIRST_TOUR, SECOND_TOUR],
      totalPowerKw: expect.closeTo(8.44, 2),
    });

    await updateQuickCheck(id, { ...careService, tours: [{ start: "06:00", end: "20:00" }] });
    expect(await latest()).toMatchObject({
      id,
      tours: [{ start: "06:00", end: "20:00" }],
      totalPowerKw: expect.closeTo(11.11, 2),
    });
  });

  test("makes the check the latest one", async () => {
    const a = await saved(bakery);
    const b = await saved(careService);
    expect((await latest())?.id).toBe(b.id);

    await updateQuickCheck(a.id, { ...bakery, vehicleCount: 3 });

    expect(await latest()).toMatchObject({ id: a.id, vehicleCount: 3 });
  });
});

describe("invalid input", () => {
  const invalidWorkDays = { field: "workDays", code: "INVALID_WORK_DAYS" };

  /** The case must fail on create and on update without storing anything. */
  async function expectRejected(change: Record<string, unknown>, failure: object) {
    expect(await save({ ...bakery, ...change })).toEqual({ ok: false, ...failure });
    expect(await latest()).toBeNull();

    const before = await saved(bakery);
    expect(await updateQuickCheck(before.id, { ...bakery, ...change })).toEqual({
      ok: false,
      ...failure,
    });
    expect(await latest()).toEqual(before);
  }

  test.each<[string, Record<string, unknown>, object[]]>([
    ["no vehicle", { vehicleCount: 0 }, [{ field: "vehicleCount", code: "OUT_OF_RANGE" }]],
    [
      "overlapping tours",
      { tours: [FIRST_TOUR, { start: "09:00", end: "12:00" }] },
      [{ field: "tours.1", code: "OVERLAPPING_TOURS" }],
    ],
    ["no weekday", { workDays: [] }, [invalidWorkDays]],
    ["a repeated weekday", { workDays: [1, 1] }, [invalidWorkDays]],
    ["an unknown weekday", { workDays: [8] }, [invalidWorkDays]],
    ["weekdays that are no list", { workDays: 5 }, [invalidWorkDays]],
    [
      "no weekday and another error",
      { workDays: [], workDaysPerWeek: 5, vehicleCount: 51 },
      [invalidWorkDays, { field: "vehicleCount", code: "OUT_OF_RANGE" }],
    ],
  ])("%s", async (_case, change, errors) => {
    await expectRejected(change, { error: "invalid_input", errors });
  });

  test.each([
    ["that does not exist", 999_999_999],
    ["that is left out", undefined],
    ["that is no number", "1"],
  ])("an industry %s", async (_case, id) => {
    await expectRejected({ industryId: id }, { error: "unknown_industry" });
  });

  test("that is no object", async () => {
    expect(await save(null)).toMatchObject({ ok: false, error: "invalid_input" });
    expect(await latest()).toBeNull();
  });
});

describe("not_found", () => {
  const notFound = { ok: false, error: "not_found" };

  test("answers visitor B for A's check exactly like for a random ID", async () => {
    const checkOfA = await saved(bakery);
    const browserOfA = switchBrowser("");
    await ensureVisitor();
    expect(await newUsers()).toHaveLength(2);

    for (const id of [checkOfA.id, randomUUID()]) {
      expect(await updateQuickCheck(id, careService)).toEqual(notFound);
      expect(await deleteQuickCheck(id)).toEqual(notFound);
    }
    expect(await latest()).toBeNull();

    switchBrowser(browserOfA);
    expect(await latest()).toEqual(checkOfA);
  });

  test("answers for an ID that is no UUID", async () => {
    await ensureVisitor();

    expect(await updateQuickCheck("1", bakery)).toEqual(notFound);
    expect(await deleteQuickCheck({ id: 1 })).toEqual(notFound);
  });

  test("answers for a deleted check, and the update stores nothing", async () => {
    const { id } = await saved(bakery);
    expect(await deleteQuickCheck(id)).toEqual({ ok: true });

    expect(await updateQuickCheck(id, bakery)).toEqual(notFound);
    expect(await deleteQuickCheck(id)).toEqual(notFound);
    expect(await latest()).toBeNull();
  });
});

test("deleting one of two checks keeps the other", async () => {
  const a = await saved(bakery);
  const b = await saved(careService);

  expect(await deleteQuickCheck(b.id)).toEqual({ ok: true });

  expect(await latest()).toEqual(a);
});

describe("a check without an industry", () => {
  test("is stored with all inputs and its result", async () => {
    const check = await saved({ ...bakery, industryId: null });

    expect(check).toMatchObject({ ...bakery, industryId: null, decision: "GO", reasons: [] });
    expect(check.totalPowerKw).toBeCloseTo(7.39, 2);
    expect(await latest()).toEqual(check);
  });

  test("can be updated after its industry was deleted", async () => {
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
    const { id } = await saved({ ...bakery, industryId: data.id });
    await admin.from("industries").delete().eq("id", data.id).throwOnError();

    await updateQuickCheck(id, { ...bakery, industryId: null, vehicleCount: 4 });

    expect(await latest()).toMatchObject({ id, industryId: null, vehicleCount: 4 });
  });

  test("can get an industry and lose it again", async () => {
    const { id } = await saved({ ...bakery, industryId: null });

    await updateQuickCheck(id, bakery);
    expect(await latest()).toMatchObject({ id, industryId: bakeryId });

    await updateQuickCheck(id, { ...bakery, industryId: null });
    expect(await latest()).toMatchObject({ id, industryId: null });
  });
});

describe("deleting all data of a visitor", () => {
  test("removes all own checks and the identity, but no check of others", async () => {
    const first = await saved(bakery);
    await saved(careService);
    const browserOfA = switchBrowser("");
    const checkOfB = await saved(bakery);
    const browserOfB = switchBrowser(browserOfA);

    expect(await deleteAllQuickChecks()).toEqual({ ok: true });
    expect(await forgetVisitor()).toEqual({ ok: true });

    const { data } = await admin.from("quick_checks").select("id").eq("owner_id", first.ownerId);
    expect(data).toEqual([]);
    expect(document.cookie).toBe("");
    switchBrowser(browserOfB);
    expect(await latest()).toEqual(checkOfB);
  });

  test("lets the next save create a new identity", async () => {
    const before = await saved(bakery);
    await deleteAllQuickChecks();
    await forgetVisitor();
    expect(await latest()).toBeNull();

    const after = await saved(bakery);

    expect(after.ownerId).not.toBe(before.ownerId);
    expect(await latest()).toEqual(after);
  });

  test("succeeds without an identity and creates none", async () => {
    expect(await deleteAllQuickChecks()).toEqual({ ok: true });
    expect(await forgetVisitor()).toEqual({ ok: true });

    expect(await newUsers()).toEqual([]);
  });

  test("fails while the backend does not respond and keeps the identity", async () => {
    await saved(bakery);
    const cookies = document.cookie;
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:9");

    expect(await deleteAllQuickChecks()).toEqual({ ok: false, error: "unavailable" });

    expect(document.cookie).toBe(cookies);
  });
});

describe("creating with the same key again", () => {
  const checksOf = async (ownerId: string) =>
    (await admin.from("quick_checks").select().eq("owner_id", ownerId).throwOnError()).data;

  test("changes the check, also when both requests run at the same time", async () => {
    const key = randomUUID();
    expect(await ensureVisitor()).toEqual({ ok: true });

    const answers = await Promise.all([
      createQuickCheck(key, bakery),
      createQuickCheck(key, bakery),
    ]);
    const last = await createQuickCheck(key, { ...bakery, vehicleCount: 4 });

    if (!last.ok) throw new Error("The save failed.");
    const { id, ownerId } = last.quickCheck;
    expect(answers).toMatchObject([
      { ok: true, quickCheck: { id } },
      { ok: true, quickCheck: { id } },
    ]);
    expect(await checksOf(ownerId)).toMatchObject([{ id, vehicle_count: 4 }]);
  });

  test("does not touch the check of another visitor", async () => {
    const key = randomUUID();
    const first = await save(bakery, key);
    switchBrowser("");
    const second = await save({ ...bakery, vehicleCount: 4 }, key);

    if (!first.ok || !second.ok) throw new Error("A save failed.");
    expect(second.quickCheck.ownerId).not.toBe(first.quickCheck.ownerId);
    expect(await checksOf(first.quickCheck.ownerId)).toMatchObject([{ vehicle_count: 2 }]);
  });
});

test("two decimals are stored and read unchanged", async () => {
  const precise = { ...bakery, kmPerDay: 80.15, consumptionKwhPer100Km: 22.35 };

  await saved(precise);

  expect(await readLatestQuickCheck()).toMatchObject({
    quickCheck: { kmPerDay: 80.15, consumptionKwhPer100Km: 22.35 },
  });
});
