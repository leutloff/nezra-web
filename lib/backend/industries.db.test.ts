import { randomUUID } from "node:crypto";

import { createClient } from "@supabase/supabase-js";
import { afterAll, afterEach, beforeAll, describe, expect, inject, test, vi } from "vitest";

import { quickCheckConstants } from "../quick-check/constants";
import { validateInput } from "../quick-check/validate-input";
import { listIndustries } from "./industries";
import type { Database, TablesInsert, TablesUpdate } from "./supabase/database.types";

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));

const { url, publishableKey, secretKey } = inject("localBackend");

function connect(key: string) {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

type Client = ReturnType<typeof connect>;

const admin = connect(secretKey);

const PRESET_SOURCE = "nezra-proto industry-presets.json 0.1.0";
const presets = [
  {
    name_de: "Pflegedienst",
    name_en: "Care service",
    tour_start: "06:00:00",
    tour_end: "10:00:00",
    second_tour_start: "16:00:00",
    second_tour_end: "20:00:00",
    km_per_day: 80,
    work_days: [1, 2, 3, 4, 5, 6, 7],
    vehicle_count: 5,
    vehicle_class: "small-car",
    source: `Tour times and work days: product owner, 2026-12-29. Other values: ${PRESET_SOURCE}`,
  },
  {
    name_de: "Bäckerei",
    name_en: "Bakery",
    tour_start: "04:00:00",
    tour_end: "12:00:00",
    second_tour_start: null,
    second_tour_end: null,
    km_per_day: 120,
    work_days: [1, 2, 3, 4, 5, 6],
    vehicle_count: 3,
    vehicle_class: "compact-van",
    source: PRESET_SOURCE,
  },
  {
    name_de: "Metzgerei",
    name_en: "Butcher",
    tour_start: "06:00:00",
    tour_end: "14:00:00",
    second_tour_start: null,
    second_tour_end: null,
    km_per_day: 100,
    work_days: [1, 2, 3, 4, 5, 6],
    vehicle_count: 2,
    vehicle_class: "refrigerated-van",
    source: PRESET_SOURCE,
  },
  {
    name_de: "Handwerk",
    name_en: "Craft trades",
    tour_start: "07:00:00",
    tour_end: "17:00:00",
    second_tour_start: null,
    second_tour_end: null,
    km_per_day: 60,
    work_days: [1, 2, 3, 4, 5],
    vehicle_count: 6,
    vehicle_class: "large-van",
    source: PRESET_SOURCE,
  },
] as const;

const newIndustry: TablesInsert<"industries"> = {
  name_de: "Konditorei",
  name_en: "Pastry shop",
  tour_start: "05:00",
  tour_end: "09:00",
  km_per_day: 50,
  work_days: [1],
  vehicle_count: 1,
  vehicle_class: "small-car",
  source: "Test",
};

async function read(client: Client) {
  const { data, error } = await client.from("industries").select().order("id");
  if (error) throw error;
  return data;
}

type Row = Awaited<ReturnType<typeof read>>[number];

let initial: Row[];

beforeAll(async () => {
  initial = await read(admin);
});

/** Undoes what a test changed, also when it failed halfway. */
afterEach(async () => {
  for (const row of await read(admin)) {
    const before = initial.find(({ id }) => id === row.id);
    if (!before) {
      const { error } = await admin.from("industries").delete().eq("id", row.id);
      if (error) throw error;
    } else if (JSON.stringify(before) !== JSON.stringify(row)) {
      const { id, ...values } = before;
      const { error } = await admin.from("industries").update(values).eq("id", id);
      if (error) throw error;
    }
  }
});

function change(name: string, values: TablesUpdate<"industries">) {
  return admin.from("industries").update(values).eq("name_en", name).select();
}

async function expectUnchanged() {
  expect(await read(admin)).toEqual(initial);
}

describe("a visitor who is not signed in", () => {
  test("reads exactly the four industries with all values, in order", async () => {
    const rows = await read(connect(publishableKey));

    expect(rows.map((row) => ({ ...row, id: undefined }))).toEqual(
      presets.map((preset) => ({ ...preset, id: undefined })),
    );
    expect(rows.every(({ id }) => Number.isInteger(id) && id > 0)).toBe(true);
    expect(new Set(rows.map(({ id }) => id)).size).toBe(4);
  });

  test("reads the same IDs with a new client", async () => {
    const first = await read(connect(publishableKey));
    const second = await read(connect(publishableKey));

    expect(second.map(({ id }) => id)).toEqual(first.map(({ id }) => id));
  });

  test("cannot change industries", async () => {
    await expectNoWriteAccess(connect(publishableKey));
  });
});

describe("a signed-in visitor", () => {
  const email = `visitor-${randomUUID()}@example.com`;
  const password = randomUUID();
  const visitor = connect(publishableKey);
  let userId: string | undefined;

  beforeAll(async () => {
    const created = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (created.error) throw created.error;
    userId = created.data.user.id;
    const signedIn = await visitor.auth.signInWithPassword({ email, password });
    if (signedIn.error) throw signedIn.error;
  });

  afterAll(async () => {
    if (userId) await admin.auth.admin.deleteUser(userId);
  });

  test("reads the industries", async () => {
    expect((await visitor.auth.getUser()).data.user?.id).toBe(userId);
    expect(await read(visitor)).toEqual(initial);
  });

  test("cannot change industries", async () => {
    await expectNoWriteAccess(visitor);
  });
});

async function expectNoWriteAccess(client: Client) {
  const table = () => client.from("industries");

  const inserted = await table().insert(newIndustry);
  const updated = await table().update({ km_per_day: 1 }).eq("name_en", "Bakery");
  const deleted = await table().delete().eq("name_en", "Bakery");

  expect([inserted, updated, deleted].map(({ error }) => error?.code)).toEqual([
    "42501",
    "42501",
    "42501",
  ]);
  await expectUnchanged();
}

describe("an admin", () => {
  test.each<[string, TablesUpdate<"industries">, string]>([
    ["0 km", { km_per_day: 0 }, "km_per_day_from_1_to_1000"],
    ["1001 km", { km_per_day: 1001 }, "km_per_day_from_1_to_1000"],
    ["no vehicle", { vehicle_count: 0 }, "vehicle_count_from_1_to_50"],
    ["51 vehicles", { vehicle_count: 51 }, "vehicle_count_from_1_to_50"],
    ["a start of 04:03", { tour_start: "04:03" }, "tour_times_in_5_minute_steps"],
    ["an end of 12:00:01", { tour_end: "12:00:01" }, "tour_times_in_5_minute_steps"],
    ["an end of 24:00", { tour_end: "24:00" }, "tour_times_in_5_minute_steps"],
    ["a start equal to the end", { tour_start: "12:00" }, "tour_start_differs_from_end"],
    ["no work day", { work_days: [] }, "work_days_from_1_to_7"],
    ["a duplicate work day", { work_days: [1, 1] }, "work_days_from_1_to_7"],
    ["work day 0", { work_days: [0, 1] }, "work_days_from_1_to_7"],
    ["work day 8", { work_days: [8] }, "work_days_from_1_to_7"],
    // The dashboard does not check types, so neither do the next two cases.
    ["an empty work day", { work_days: [1, null as never] }, "work_days_from_1_to_7"],
    ["an unknown vehicle class", { vehicle_class: "truck" as never }, "vehicle_class"],
    ["an empty German name", { name_de: "" }, "name_de_has_1_to_100_characters"],
    ["an empty English name", { name_en: "" }, "name_en_has_1_to_100_characters"],
    ["101 characters", { name_de: "x".repeat(101) }, "name_de_has_1_to_100_characters"],
    ["a leading space", { name_de: " Bäcker" }, "name_de_has_1_to_100_characters"],
    ["a trailing space", { name_en: "Baker " }, "name_en_has_1_to_100_characters"],
    ["an empty source", { source: "" }, "source_is_not_empty"],
    ["a blank source", { source: "  " }, "source_is_not_empty"],
    ["the German name of another", { name_de: "METZGEREI" }, "name_de_is_unique"],
    ["the English name of another", { name_en: "butcher" }, "name_en_is_unique"],
  ])("cannot change the bakery to %s", async (_case, values, rule) => {
    const { error } = await change("Bakery", values);

    expect(error?.message).toContain(rule);
    await expectUnchanged();
  });

  test.each<[string, TablesUpdate<"industries">, string]>([
    [
      "09:00 to 12:00",
      { second_tour_start: "09:00", second_tour_end: "12:00" },
      "second_tour_leaves_breaks",
    ],
    [
      "16:00 to 07:00",
      { second_tour_start: "16:00", second_tour_end: "07:00" },
      "second_tour_leaves_breaks",
    ],
    [
      "10:00 to 12:00, without a break after the first",
      { second_tour_start: "10:00", second_tour_end: "12:00" },
      "second_tour_leaves_breaks",
    ],
    [
      "16:00 to 06:00, without a break before the first",
      { second_tour_start: "16:00", second_tour_end: "06:00" },
      "second_tour_leaves_breaks",
    ],
    [
      "16:00 to 16:00",
      { second_tour_start: "16:00", second_tour_end: "16:00" },
      "second_tour_leaves_breaks",
    ],
    ["16:03 to 20:00", { second_tour_start: "16:03" }, "second_tour_times_in_5_minute_steps"],
  ])("cannot set a second tour from %s", async (_case, values, rule) => {
    const { error } = await change("Care service", values);

    expect(error?.message).toContain(rule);
    await expectUnchanged();
  });

  test.each<[string, TablesUpdate<"industries">]>([
    ["start", { second_tour_start: "16:00" }],
    ["end", { second_tour_end: "20:00" }],
  ])("cannot set only the %s of a second tour", async (_case, values) => {
    const { error } = await change("Bakery", values);

    expect(error?.message).toContain("second_tour_has_start_and_end");
    await expectUnchanged();
  });

  test("can set a second tour across midnight", async () => {
    const { data, error } = await change("Care service", {
      second_tour_start: "22:00",
      second_tour_end: "02:00",
    });

    expect(error).toBeNull();
    expect(data).toMatchObject([
      { second_tour_start: "22:00:00", second_tour_end: "02:00:00" },
    ]);
  });

  test.each([
    ["BÄCKEREI", "Pastry shop", "name_de_is_unique"],
    ["Konditorei", "bakery", "name_en_is_unique"],
  ])("cannot add %s / %s next to the bakery", async (name_de, name_en, rule) => {
    const { error } = await admin
      .from("industries")
      .insert({ ...newIndustry, name_de, name_en });

    expect(error?.code).toBe("23505");
    expect(error?.message).toContain(rule);
    await expectUnchanged();
  });

  test("can add and delete an industry, which gets a new ID", async () => {
    const added = await admin.from("industries").insert(newIndustry).select().single();

    expect(added.error).toBeNull();
    expect(initial.map(({ id }) => id)).not.toContain(added.data?.id);

    const deleted = await admin.from("industries").delete().eq("name_en", "Pastry shop");

    expect(deleted.error).toBeNull();
    await expectUnchanged();
  });

  test("cannot change an ID", async () => {
    // @ts-expect-error -- The generated types already forbid it.
    const { error } = await change("Bakery", { id: 1000 });

    expect(error?.code).toBe("428C9");
    await expectUnchanged();
  });

  test("keeps the ID when changing the name", async () => {
    const bakery = initial.find(({ name_en }) => name_en === "Bakery");

    const { data, error } = await change("Bakery", { name_en: "Bakeries" });

    expect(error).toBeNull();
    expect(data).toEqual([{ ...bakery, name_en: "Bakeries" }]);
  });
});

test("listIndustries returns the four industries in order with valid preset values", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", publishableKey);

  const industries = await listIndustries();
  vi.unstubAllEnvs();

  expect(industries).toEqual([
    {
      id: initial[0].id,
      nameDe: "Pflegedienst",
      nameEn: "Care service",
      tours: [
        { start: "06:00", end: "10:00" },
        { start: "16:00", end: "20:00" },
      ],
      kmPerDay: 80,
      workDays: [1, 2, 3, 4, 5, 6, 7],
      vehicleCount: 5,
      vehicleClassId: "small-car",
    },
    {
      id: initial[1].id,
      nameDe: "Bäckerei",
      nameEn: "Bakery",
      tours: [{ start: "04:00", end: "12:00" }],
      kmPerDay: 120,
      workDays: [1, 2, 3, 4, 5, 6],
      vehicleCount: 3,
      vehicleClassId: "compact-van",
    },
    {
      id: initial[2].id,
      nameDe: "Metzgerei",
      nameEn: "Butcher",
      tours: [{ start: "06:00", end: "14:00" }],
      kmPerDay: 100,
      workDays: [1, 2, 3, 4, 5, 6],
      vehicleCount: 2,
      vehicleClassId: "refrigerated-van",
    },
    {
      id: initial[3].id,
      nameDe: "Handwerk",
      nameEn: "Craft trades",
      tours: [{ start: "07:00", end: "17:00" }],
      kmPerDay: 60,
      workDays: [1, 2, 3, 4, 5],
      vehicleCount: 6,
      vehicleClassId: "large-van",
    },
  ]);
  for (const industry of industries ?? []) {
    const vehicleClass = quickCheckConstants.vehicleClasses.find(
      ({ id }) => id === industry.vehicleClassId,
    );
    const validation = validateInput({
      ...industry,
      workDaysPerWeek: industry.workDays.length,
      consumptionKwhPer100Km: vehicleClass?.consumptionKwhPer100Km,
    });
    expect(validation).toMatchObject({ ok: true });
  }
});
