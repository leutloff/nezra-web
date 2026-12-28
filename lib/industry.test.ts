// @vitest-environment node
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { openDatabase, type Db } from "./db/database";
import {
  addIndustry,
  industryMessages,
  industryNameKey,
  listIndustries,
  validateIndustryName,
} from "./industry";

let dir: string;
let path: string;
let db: Db;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "nezra-industry-"));
  path = join(dir, "nezra.sqlite");
  db = openDatabase(path);
});

afterEach(() => {
  if (db.open) db.close();
  rmSync(dir, { recursive: true, force: true });
});

function add(name: string) {
  const result = addIndustry(db, name);
  if (!result.ok) throw new Error(`expected "${name}" to be added: ${result.error}`);
  return result.industry;
}

describe("add an industry", () => {
  test("a new database lists no industries", () => {
    expect(listIndustries(db)).toEqual([]);
  });

  test("trims the name and keeps earlier industries in the order they were added", () => {
    add("  Care service  ");
    add("Bakery");
    add("Craftsmen");

    expect(listIndustries(db).map((industry) => industry.name)).toEqual([
      "Care service",
      "Bakery",
      "Craftsmen",
    ]);
  });
});

describe("unique industry ID", () => {
  test("different names get different positive IDs", () => {
    const care = add("Care service");
    const craftsmen = add("Craftsmen");

    expect(care.id).toBeGreaterThan(0);
    expect(craftsmen.id).toBeGreaterThan(0);
    expect(care.id).not.toBe(craftsmen.id);
  });

  test("IDs are unchanged after closing and reopening the file", () => {
    add("Care service");
    add("Bakery");
    const before = listIndustries(db);
    db.close();

    db = openDatabase(path);

    expect(listIndustries(db)).toEqual(before);
    expect(before).toEqual([
      { id: 1, name: "Care service" },
      { id: 2, name: "Bakery" },
    ]);
  });
});

describe("reject a duplicate industry", () => {
  test.each([
    ["Craftsmen", "Craftsmen"],
    ["Bakery", "  BAKERY  "],
    ["Bäckerei", "BÄCKEREI"],
    ["Straßenbau", "STRASSENBAU"],
    ["Straßenbau", "STRAẞENBAU"],
    ["ΤΕΧΝΙΤΕΣ", "τεχνιτεσ"],
    ["Bäckerei", "Ba\u0308ckerei"],
  ])("adding %j next to %j is rejected and changes nothing", (stored, duplicate) => {
    const original = add(stored);

    expect(addIndustry(db, duplicate)).toEqual({ ok: false, error: industryMessages.duplicate });
    expect(listIndustries(db)).toEqual([original]);
  });

  test.each([
    ["Straßenbau", "STRASSENBAU", "STRAẞENBAU"],
    ["Σ", "σ", "ς"],
    ["ſ", "s"],
    ["ﬀ", "ff"],
    ["B\u00e4ckerei", "Ba\u0308ckerei"],
  ])("industryNameKey gives one key for %j and its variants", (...variants) => {
    const keys = new Set(variants.map(industryNameKey));

    expect(keys.size).toBe(1);
  });

  test("industryNameKey keeps different names apart", () => {
    expect(industryNameKey("Bakery")).not.toBe(industryNameKey("Bakers"));
  });
});

describe("reject an invalid industry name", () => {
  test("whitespace-only input is rejected", () => {
    expect(validateIndustryName("   ")).toEqual({ ok: false, error: "Enter an industry name." });
  });

  test("101 characters are rejected, exactly 100 are accepted", () => {
    expect(validateIndustryName("a".repeat(101))).toEqual({
      ok: false,
      error: "Use at most 100 characters.",
    });
    expect(validateIndustryName("a".repeat(100))).toEqual({ ok: true, name: "a".repeat(100) });
  });

  test("characters outside the BMP count once", () => {
    expect(validateIndustryName("🥖".repeat(100)).ok).toBe(true);
  });

  test("a rejected name adds no industry", () => {
    add("Bakery");

    expect(addIndustry(db, "   ")).toEqual({ ok: false, error: industryMessages.empty });
    expect(addIndustry(db, "x".repeat(101))).toEqual({
      ok: false,
      error: industryMessages.tooLong,
    });
    expect(listIndustries(db).map((industry) => industry.name)).toEqual(["Bakery"]);
  });
});
