import { spawnSync } from "node:child_process";

import { isLoopbackUrl } from "./loopback";

/**
 * `secretKey` acts as an admin: it bypasses row level security.
 * `databaseUrl` connects as the database owner, for what the API hides.
 */
export interface LocalBackend {
  url: string;
  publishableKey: string;
  secretKey: string;
  databaseUrl: string;
}

/**
 * Finds the local Supabase. It asks the CLI and ignores the app's own settings,
 * so the hosted project cannot become the target of a test.
 */
export function findLocalBackend(): LocalBackend {
  const status = supabase("status", "-o", "json");
  if (status.status !== 0) {
    throw new Error(
      `No local Supabase is running. Start it with: pnpm supabase start\n${status.stderr}`,
    );
  }
  const {
    API_URL: url,
    PUBLISHABLE_KEY: publishableKey,
    SECRET_KEY: secretKey,
    DB_URL: databaseUrl,
  } = JSON.parse(status.stdout);
  for (const address of [url, databaseUrl]) {
    if (!isLoopbackUrl(address)) {
      throw new Error("These tests only run against this machine, not against another one.");
    }
  }
  return { url, publishableKey, secretKey, databaseUrl };
}

/** Applies pending migrations to the local Supabase. */
export function applyMigrations() {
  const migration = supabase("migration", "up", "--local");
  if (migration.status !== 0) {
    throw new Error(`Applying the migrations failed.\n${migration.stderr}`);
  }
}

function supabase(...args: string[]) {
  const result = spawnSync("supabase", args, { encoding: "utf8" });
  if (result.error) throw result.error;
  return result;
}
