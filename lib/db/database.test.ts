// @vitest-environment node
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { getDatabase, openDatabase, type Db } from "./database";

let dir: string;
let originalCwd: string;
let originalDbPath: string | undefined;
const opened: Db[] = [];

function open(path: string): Db {
  const db = openDatabase(path);
  opened.push(db);
  return db;
}

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "nezra-db-"));
  originalCwd = process.cwd();
  originalDbPath = process.env.NEZRA_DB_PATH;
});

afterEach(() => {
  for (const db of opened.splice(0)) if (db.open) db.close();
  process.chdir(originalCwd);
  if (originalDbPath === undefined) delete process.env.NEZRA_DB_PATH;
  else process.env.NEZRA_DB_PATH = originalDbPath;
  rmSync(dir, { recursive: true, force: true });
});

describe("database created on first use", () => {
  test("creates a missing folder and the file", () => {
    const path = join(dir, "nested", "folder", "nezra.sqlite");

    open(path);

    expect(existsSync(path)).toBe(true);
  });

  test("uses data/nezra.sqlite in the working directory by default", () => {
    process.chdir(dir);
    delete process.env.NEZRA_DB_PATH;

    opened.push(getDatabase());

    expect(existsSync(join(dir, "data", "nezra.sqlite"))).toBe(true);
  });

  test("honours NEZRA_DB_PATH and writes nothing under data/", () => {
    process.chdir(dir);
    const path = join(dir, "custom", "place", "app.sqlite");
    process.env.NEZRA_DB_PATH = path;

    opened.push(getDatabase());

    expect(existsSync(path)).toBe(true);
    expect(existsSync(join(dir, "data"))).toBe(false);
  });
});

describe("automatic schema migrations", () => {
  test("a new database receives all migrations and records the last one", () => {
    const db = open(join(dir, "nezra.sqlite"));

    expect(db.pragma("user_version", { simple: true })).toBe(1);
    expect(
      db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'industry'").get(),
    ).toEqual({ name: "industry" });
  });

  test("reopening runs no migration again and keeps the data", () => {
    const path = join(dir, "nezra.sqlite");
    const first = open(path);
    first.prepare("INSERT INTO industry (name, name_key) VALUES (?, ?)").run("Bakery", "bakery");
    first.close();

    // Migration 1 creates the table without IF NOT EXISTS, so running it again would throw.
    const second = open(path);

    expect(second.pragma("user_version", { simple: true })).toBe(1);
    expect(second.prepare("SELECT id, name FROM industry").all()).toEqual([
      { id: 1, name: "Bakery" },
    ]);
  });

  test("refuses a database from a newer app version and leaves it unchanged", () => {
    const path = join(dir, "nezra.sqlite");
    const newer = new Database(path);
    newer.exec("CREATE TABLE future (x INTEGER)");
    newer.pragma("user_version = 7");
    newer.close();
    const before = readFileSync(path);

    expect(() => openDatabase(path)).toThrow(/migration 7.*up to 1/);

    expect(readFileSync(path).equals(before)).toBe(true);
    expect(existsSync(`${path}-wal`)).toBe(false);
  });
});

describe("data survives a restart", () => {
  test("a value written before closing can be read after reopening", () => {
    const path = join(dir, "nezra.sqlite");
    const beforeRestart = open(path);
    beforeRestart
      .prepare("INSERT INTO industry (name, name_key) VALUES (?, ?)")
      .run("Care service", "care service");
    beforeRestart.close();

    const afterRestart = open(path);

    expect(afterRestart.prepare("SELECT id, name FROM industry").all()).toEqual([
      { id: 1, name: "Care service" },
    ]);
  });
});
