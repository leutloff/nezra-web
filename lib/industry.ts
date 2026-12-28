import Database from "better-sqlite3";

import type { Db } from "./db/database";

export interface Industry {
  id: number;
  name: string;
}

export const MAX_INDUSTRY_NAME_LENGTH = 100;

export const industryMessages = {
  empty: "Enter an industry name.",
  tooLong: `Use at most ${MAX_INDUSTRY_NAME_LENGTH} characters.`,
  duplicate: "This industry already exists.",
} as const;

export type NameValidation = { ok: true; name: string } | { ok: false; error: string };

export type AddIndustryResult = { ok: true; industry: Industry } | { ok: false; error: string };

/** Trims the input and checks it is a non-empty name of at most 100 characters. */
export function validateIndustryName(input: string): NameValidation {
  const name = input.trim();
  if (name === "") return { ok: false, error: industryMessages.empty };
  // Count code points, so a character outside the BMP counts once.
  if ([...name].length > MAX_INDUSTRY_NAME_LENGTH) {
    return { ok: false, error: industryMessages.tooLong };
  }
  return { ok: true, name };
}

/**
 * The key that makes industry names unique: the trimmed, NFC-normalized name,
 * case-folded. JavaScript has no Unicode case folding, so lower, upper and lower
 * again: the first lowering turns "ẞ" into "ß", upper-casing expands "ß" to "SS"
 * and maps "ς", "ſ" and ligatures such as "ﬀ" to capitals, and the last lowering
 * gives one key per case variant.
 */
export function industryNameKey(name: string): string {
  return name
    .trim()
    .normalize("NFC")
    .toLowerCase()
    .toUpperCase()
    .toLowerCase()
    .normalize("NFC");
}

/** All industries in the order they were added. */
export function listIndustries(db: Db): Industry[] {
  return db.prepare("SELECT id, name FROM industry ORDER BY id").all() as Industry[];
}

/** Validates `input` and stores it as a new industry unless its name already exists. */
export function addIndustry(db: Db, input: string): AddIndustryResult {
  const validation = validateIndustryName(input);
  if (!validation.ok) return validation;

  try {
    const { lastInsertRowid } = db
      .prepare("INSERT INTO industry (name, name_key) VALUES (?, ?)")
      .run(validation.name, industryNameKey(validation.name));
    return { ok: true, industry: { id: Number(lastInsertRowid), name: validation.name } };
  } catch (error) {
    // The unique index on name_key is the single source of truth for duplicates.
    if (error instanceof Database.SqliteError && error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return { ok: false, error: industryMessages.duplicate };
    }
    throw error;
  }
}
