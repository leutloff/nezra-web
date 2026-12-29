// @vitest-environment node
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { inspect } from "node:util";

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { listIndustries } from "./industries";

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));

const KEY = "sb_publishable_example";

let server: Server | undefined;
let log: string;

beforeEach(() => {
  log = "";
  vi.spyOn(console, "error").mockImplementation((...args) => {
    log += args.map((arg) => (typeof arg === "string" ? arg : inspect(arg))).join(" ");
  });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", KEY);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await stop();
});

/** Starts a backend that accepts connections but never answers. */
async function startSilentBackend() {
  const started = createServer(() => {});
  server = started;
  await new Promise<void>((resolve) => started.listen(0, "127.0.0.1", resolve));
  const { port } = started.address() as AddressInfo;
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", `http://127.0.0.1:${port}`);
}

async function stop() {
  const running = server;
  server = undefined;
  if (!running) return;
  running.closeAllConnections();
  await new Promise((resolve) => running.close(resolve));
}

test.each(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"])(
  "without %s there is no list and the log names the variable",
  async (name) => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv(name, undefined);

    expect(await listIndustries()).toBeNull();

    expect(log).toContain(`${name} is not set`);
    expect(log).not.toContain(KEY);
  },
);

test("a closed port leads to no list within 10 seconds and logs the cause", async () => {
  await startSilentBackend();
  await stop();
  const startedAt = performance.now();

  expect(await listIndustries()).toBeNull();

  expect(performance.now() - startedAt).toBeLessThan(10_000);
  expect(log).toContain("ECONNREFUSED");
  expect(log).not.toContain(KEY);
}, 15_000);

test("a backend that never answers leads to no list within 10 seconds", async () => {
  await startSilentBackend();
  const startedAt = performance.now();

  expect(await listIndustries()).toBeNull();

  expect(performance.now() - startedAt).toBeLessThan(10_000);
  expect(log).toMatch(/timeout/i);
  expect(log).not.toContain(KEY);
}, 15_000);
