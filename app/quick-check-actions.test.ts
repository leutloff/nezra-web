// @vitest-environment node
import { createServer, type RequestListener, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { inspect } from "node:util";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  createQuickCheck,
  deleteAllQuickChecks,
  deleteQuickCheck,
  readLatestQuickCheck,
  updateQuickCheck,
} from "./quick-check-actions";

const KEY = "sb_publishable_example";
const ID = "3f0c3c0e-6a51-4b52-9d0e-0a3f5b1f7c11";
const KEY_OF_CHECK = "8d3c6f0a-3f0e-4a86-9f5e-5d1f0c7a2b44";
const ACCESS_TOKEN = [
  { alg: "HS256", typ: "JWT" },
  { sub: ID, exp: Math.floor(Date.now() / 1000) + 3600 },
  "signature",
]
  .map((part) => Buffer.from(JSON.stringify(part)).toString("base64url"))
  .join(".");
const SESSION = {
  access_token: ACCESS_TOKEN,
  refresh_token: "refresh-token",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: { id: ID },
};

vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [{ name: "sb-127-auth-token", value: JSON.stringify(SESSION) }],
    set: () => {},
  }),
}));

const inputs = {
  industryId: 1,
  tours: [{ start: "06:00", end: "10:00" }],
  kmPerDay: 80,
  workDays: [1],
  vehicleCount: 1,
  vehicleClassId: "small-car",
  consumptionKwhPer100Km: 16,
};

/** All five at once, so that the tests wait for each time limit only once. */
function callAllActions() {
  return Promise.all([
    createQuickCheck(KEY_OF_CHECK, inputs),
    readLatestQuickCheck(),
    updateQuickCheck(ID, inputs),
    deleteQuickCheck(ID),
    deleteAllQuickChecks(),
  ]);
}

let server: Server | undefined;
let requests: string[];
let log: string;

beforeEach(() => {
  requests = [];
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

async function start(answer: RequestListener) {
  const started = createServer((request, response) => {
    requests.push(request.url ?? "");
    answer(request, response);
  });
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

/** Accepts the session, then leaves the database request to `answer`. */
function withValidSession(answer: RequestListener): RequestListener {
  return (request, response) => {
    if (!request.url?.startsWith("/auth/v1/user")) return answer(request, response);
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify(SESSION.user));
  };
}

async function expectUnavailable() {
  const startedAt = performance.now();

  expect(await callAllActions()).toEqual(Array(5).fill({ ok: false, error: "unavailable" }));

  expect(performance.now() - startedAt).toBeLessThan(6_000);
  expect(log.match(/Accessing the quick checks failed/g)).toHaveLength(5);
  expect(log).not.toContain(KEY);
  expect(log).not.toContain(ACCESS_TOKEN);
}

describe("every action is unavailable and logs the cause when", () => {
  test("the port is closed", async () => {
    await start(() => {});
    await stop();

    await expectUnavailable();

    expect(log).toMatch(/ECONNREFUSED|fetch failed/);
  }, 10_000);

  test("the session check never answers", async () => {
    await start(() => {});

    await expectUnavailable();

    expect(log).toMatch(/timeout/i);
    expect(requests).toEqual(Array(5).fill("/auth/v1/user"));
  }, 10_000);

  test("the database never answers", async () => {
    await start(withValidSession(() => {}));

    await expectUnavailable();

    expect(log).toMatch(/timeout/i);
    expect(requests.filter((url) => url.startsWith("/rest/v1/quick_checks"))).toHaveLength(5);
  }, 10_000);

  test("the database answers with an error", async () => {
    await start(
      withValidSession((_request, response) => {
        response.statusCode = 503;
        response.end(JSON.stringify({ code: "PGRST000", message: "Database is down" }));
      }),
    );

    await expectUnavailable();

    expect(log).toContain("Database is down");
  });
});

test("invalid input is rejected without a request", async () => {
  await start(() => {});

  expect(await createQuickCheck(KEY_OF_CHECK, { ...inputs, vehicleCount: 0 })).toEqual({
    ok: false,
    error: "invalid_input",
    errors: [{ field: "vehicleCount", code: "OUT_OF_RANGE" }],
  });

  expect(requests).toEqual([]);
});

test("an industry that is left out is rejected without a request", async () => {
  await start(() => {});
  const { industryId, ...withoutIndustry } = inputs;
  expect(industryId).toBeDefined();

  const unknown = { ok: false, error: "unknown_industry" };
  expect(await createQuickCheck(KEY_OF_CHECK, withoutIndustry)).toEqual(unknown);
  expect(await updateQuickCheck(ID, withoutIndustry)).toEqual(unknown);

  expect(requests).toEqual([]);
});

test("more than two decimals are rejected, because the form could not restore them", async () => {
  const precise = { ...inputs, kmPerDay: 80.125, consumptionKwhPer100Km: 16.001 };
  const rejected = {
    ok: false,
    error: "invalid_input",
    errors: [
      { field: "kmPerDay", code: "TOO_MANY_DECIMALS" },
      { field: "consumptionKwhPer100Km", code: "TOO_MANY_DECIMALS" },
    ],
  };

  expect(await createQuickCheck(KEY_OF_CHECK, precise)).toEqual(rejected);
  expect(await updateQuickCheck(ID, precise)).toEqual(rejected);
});

test.each([undefined, null, 1, "key"])("%s is no key for a new check", async (key) => {
  expect(await createQuickCheck(key, inputs)).toEqual({
    ok: false,
    error: "invalid_input",
    errors: [{ field: "creationKey", code: "INVALID_KEY" }],
  });
});
