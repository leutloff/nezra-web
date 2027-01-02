// @vitest-environment node
import { spawnSync } from "node:child_process";

import { beforeEach, expect, test, vi } from "vitest";

import { findLocalBackend } from "./local-backend";

vi.mock("node:child_process", () => ({ spawnSync: vi.fn() }));

const LOCAL = {
  API_URL: "http://127.0.0.1:54321",
  PUBLISHABLE_KEY: "sb_publishable_example",
  SECRET_KEY: "sb_secret_example",
  DB_URL: "postgresql://postgres:postgres@127.0.0.1:54322/postgres",
};

function answer(status: number, stdout: string, stderr = "") {
  vi.mocked(spawnSync).mockReturnValue({ status, stdout, stderr } as never);
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
});

test("finds the running backend, whatever the app's settings say", () => {
  answer(0, JSON.stringify(LOCAL));

  expect(findLocalBackend()).toEqual({
    url: LOCAL.API_URL,
    publishableKey: LOCAL.PUBLISHABLE_KEY,
    secretKey: LOCAL.SECRET_KEY,
    databaseUrl: LOCAL.DB_URL,
  });
});

test("says how to start the backend when none is running", () => {
  answer(1, "", "no such container");

  expect(() => findLocalBackend()).toThrow("pnpm supabase start");
});

test.each([
  { API_URL: "https://example.supabase.co" },
  { DB_URL: "postgresql://postgres:secret@db.example.supabase.co:5432/postgres" },
])("rejects an address on another machine: %o", (change) => {
  answer(0, JSON.stringify({ ...LOCAL, ...change }));

  expect(() => findLocalBackend()).toThrow("only run against this machine");
});
