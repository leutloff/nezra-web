// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { revalidatePath } from "next/cache";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { getDatabase, openDatabase } from "../lib/db/database";
import { listIndustries } from "../lib/industry";
import { createIndustry } from "./actions";
import type { IndustryFormState } from "./industry-form";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const idle: IndustryFormState = { status: "idle" };
let dir: string;
let path: string;
let originalDbPath: string | undefined;

function form(name: string): FormData {
  const data = new FormData();
  data.set("name", name);
  return data;
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "nezra-action-"));
  path = join(dir, "nezra.sqlite");
  originalDbPath = process.env.NEZRA_DB_PATH;
  process.env.NEZRA_DB_PATH = path;
  vi.mocked(revalidatePath).mockClear();
});

afterEach(() => {
  getDatabase().close();
  if (originalDbPath === undefined) delete process.env.NEZRA_DB_PATH;
  else process.env.NEZRA_DB_PATH = originalDbPath;
  rmSync(dir, { recursive: true, force: true });
});

test("a valid add persists to the database file and revalidates /", async () => {
  const state = await createIndustry(idle, form("  Care service  "));

  expect(state).toEqual({ status: "saved", industry: { id: 1, name: "Care service" } });
  expect(revalidatePath).toHaveBeenCalledWith("/");

  // Read through a second connection, as a restarted app would.
  const reopened = openDatabase(path);
  expect(listIndustries(reopened)).toEqual([{ id: 1, name: "Care service" }]);
  reopened.close();
});

test.each([
  ["   ", "Enter an industry name."],
  ["x".repeat(101), "Use at most 100 characters."],
])("returns the validation message for %j", async (input, message) => {
  expect(await createIndustry(idle, form(input))).toEqual({
    status: "error",
    error: message,
    name: input,
  });
  expect(revalidatePath).not.toHaveBeenCalled();
});

test("returns the duplicate message and adds nothing", async () => {
  await createIndustry(idle, form("Bakery"));
  vi.mocked(revalidatePath).mockClear();

  expect(await createIndustry(idle, form("bakery"))).toEqual({
    status: "error",
    error: "This industry already exists.",
    name: "bakery",
  });
  expect(revalidatePath).not.toHaveBeenCalled();
  expect(listIndustries(getDatabase())).toEqual([{ id: 1, name: "Bakery" }]);
});

test("treats a missing field as empty input", async () => {
  expect(await createIndustry(idle, new FormData())).toEqual({
    status: "error",
    error: "Enter an industry name.",
    name: "",
  });
});
