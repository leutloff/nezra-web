export interface Migration {
  /** Consecutive number, starting at 1; stored in `PRAGMA user_version` once applied. */
  version: number;
  sql: string;
}

/** Ordered schema migrations. Append new ones; never edit an applied migration. */
export const migrations: readonly Migration[] = [
  {
    version: 1,
    sql: `
      CREATE TABLE industry (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        name_key TEXT NOT NULL UNIQUE
      );
    `,
  },
];
