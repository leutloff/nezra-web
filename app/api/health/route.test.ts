// @vitest-environment node
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { inspect } from "node:util";

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { GET } from "./route";

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));

let server: Server | undefined;
let log: string;

beforeEach(() => {
  log = "";
  vi.spyOn(console, "error").mockImplementation((...args) => {
    log += args.map((arg) => (typeof arg === "string" ? arg : inspect(arg))).join(" ");
  });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_example");
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await stop();
});

/** Starts a stand-in for the backend and points the app at it. */
async function start(listener: RequestListener) {
  const started = createServer(listener);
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

async function expectError(response: Response) {
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "error" });
}

test("a successful check answers 200", async () => {
  const requests: string[] = [];
  await start((request, response) => {
    requests.push(`${request.method} ${request.url}`);
    response.setHeader("Content-Type", "application/json");
    response.end('"ok"');
  });

  const response = await GET();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok" });
  expect(requests).toEqual(["POST /rest/v1/rpc/health_check"]);
  expect(log).toBe("");
});

test("a missing variable answers 503 and is named in the log", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", undefined);

  await expectError(await GET());

  expect(log).toContain("NEXT_PUBLIC_SUPABASE_URL");
});

test("a missing migration answers 503 and logs the cause", async () => {
  await start((_request, response) => {
    response.statusCode = 404;
    response.setHeader("Content-Type", "application/json");
    response.end(
      JSON.stringify({ code: "PGRST202", message: "Could not find the function" }),
    );
  });

  await expectError(await GET());

  expect(log).toContain("PGRST202");
});

test("a closed port answers 503 and logs the cause", async () => {
  await start(() => {});
  await stop();

  await expectError(await GET());

  expect(log).toContain("ECONNREFUSED");
});

test("a backend that never answers leads to 503 within 10 seconds", async () => {
  await start(() => {});
  const startedAt = performance.now();

  await expectError(await GET());

  expect(performance.now() - startedAt).toBeLessThan(10_000);
  expect(log).toMatch(/timeout/i);
}, 15_000);
