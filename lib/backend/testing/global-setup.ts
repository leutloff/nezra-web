import { spawnSync } from "node:child_process";

import type { TestProject } from "vitest/node";

import { isLoopbackUrl } from "./loopback";

declare module "vitest" {
  export interface ProvidedContext {
    /**
     * `secretKey` acts as an admin: it bypasses row level security.
     * `databaseUrl` connects as the database owner, for what the API hides.
     */
    localBackend: {
      url: string;
      publishableKey: string;
      secretKey: string;
      databaseUrl: string;
    };
  }
}

/**
 * Finds the local Supabase, applies pending migrations and hands its address to
 * the tests. It asks the CLI and ignores the app's own settings, so the hosted
 * project cannot become the target.
 */
export default function setup(project: TestProject) {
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
      throw new Error("Database tests only run against this machine, not against another one.");
    }
  }

  const migration = supabase("migration", "up", "--local");
  if (migration.status !== 0) {
    throw new Error(`Applying the migrations failed.\n${migration.stderr}`);
  }

  project.provide("localBackend", { url, publishableKey, secretKey, databaseUrl });
}

function supabase(...args: string[]) {
  const result = spawnSync("supabase", args, { encoding: "utf8" });
  if (result.error) throw result.error;
  return result;
}
