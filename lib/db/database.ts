import { existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

import Database from "better-sqlite3";

import { migrations } from "./migrations";

export type Db = Database.Database;

export const DEFAULT_DATABASE_PATH = "data/nezra.sqlite";

const latestVersion = migrations.at(-1)?.version ?? 0;

/**
 * Opens the database file at `path`, creating its folder and the file if needed,
 * and applies every migration the file has not seen yet.
 */
export function openDatabase(path: string): Db {
  if (existsSync(path)) {
    const existing = new Database(path, { readonly: true, fileMustExist: true });
    try {
      const version = existing.pragma("user_version", { simple: true }) as number;
      if (version > latestVersion) {
        throw new Error(
          `Database ${path} is at migration ${version}, but this app only knows migrations up to ${latestVersion}.`,
        );
      }
    } finally {
      existing.close();
    }
  }
  mkdirSync(dirname(resolve(path)), { recursive: true });
  const db = new Database(path);
  try {
    // Check the version before any pragma or migration can modify the file.
    const currentVersion = db.pragma("user_version", { simple: true }) as number;
    if (currentVersion > latestVersion) {
      throw new Error(
        `Database ${path} is at migration ${currentVersion}, but this app only knows migrations up to ${latestVersion}.`,
      );
    }
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    for (const migration of migrations) {
      if (migration.version <= currentVersion) continue;
      db.transaction(() => {
        db.exec(migration.sql);
        db.pragma(`user_version = ${migration.version}`);
      })();
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

/** The database path from `NEZRA_DB_PATH`, or the default under `data/`. */
export function databasePath(): string {
  return resolve(process.env.NEZRA_DB_PATH || DEFAULT_DATABASE_PATH);
}

// Kept on globalThis so dev hot reloads reuse the connection instead of opening new ones.
const cache = globalThis as typeof globalThis & {
  nezraDatabase?: { path: string; db: Db };
};

/** The process-wide connection to the database at `databasePath()`. */
export function getDatabase(): Db {
  const path = databasePath();
  const cached = cache.nezraDatabase;
  if (cached?.path === path && cached.db.open) return cached.db;
  if (cached?.db.open) cached.db.close();
  const db = openDatabase(path);
  cache.nezraDatabase = { path, db };
  return db;
}
