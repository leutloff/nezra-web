import type { TestProject } from "vitest/node";

import { applyMigrations, findLocalBackend, type LocalBackend } from "./local-backend";

declare module "vitest" {
  export interface ProvidedContext {
    localBackend: LocalBackend;
  }
}

/** Prepares the local Supabase and hands its address to the tests. */
export default function setup(project: TestProject) {
  const localBackend = findLocalBackend();
  applyMigrations();
  project.provide("localBackend", localBackend);
}
