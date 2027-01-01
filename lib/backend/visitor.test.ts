import { randomUUID } from "node:crypto";

import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { ensureVisitor, forgetVisitor } from "./visitor";

const COOKIE = "sb-127-auth-token";
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_example");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  document.cookie = `${COOKIE}=; path=/; max-age=0`;
  fetchMock.mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function answer(status: number, body: object) {
  return new Response(JSON.stringify(body), {
    status,
    // With this version, Supabase Auth puts the error code into `code`.
    headers: { "content-type": "application/json", "x-supabase-api-version": "2024-01-01" },
  });
}

/** The client remembers failures per refresh token, so every session has its own. */
function storeSession(expiresAt: number) {
  const session = {
    access_token: "header.payload.signature",
    refresh_token: randomUUID(),
    token_type: "bearer",
    expires_in: 3600,
    expires_at: expiresAt,
    user: { id: "visitor" },
  };
  document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(session))}; path=/`;
}

const requestedPaths = () => fetchMock.mock.calls.map(([url]) => new URL(String(url)).pathname);

test("a valid session is reused without a request", async () => {
  storeSession(Date.now() / 1000 + 3600);

  expect(await ensureVisitor()).toEqual({ ok: true });

  expect(fetchMock).not.toHaveBeenCalled();
});

test("a refused sign-in is unavailable and logs the cause", async () => {
  fetchMock.mockImplementation(async () =>
    answer(429, { code: "over_request_rate_limit", msg: "Request rate limit reached" }),
  );

  expect(await ensureVisitor()).toEqual({ ok: false, error: "unavailable" });

  expect(requestedPaths()).toEqual(["/auth/v1/signup"]);
  expect(vi.mocked(console.error).mock.calls.flat().join(" ")).toContain("rate limit");
});

test("a session that cannot be renewed right now is not replaced", async () => {
  vi.useFakeTimers();
  storeSession(Date.now() / 1000 - 60);
  fetchMock.mockImplementation(async () => answer(503, {}));

  const outcome = ensureVisitor();
  await vi.advanceTimersByTimeAsync(60_000);

  expect(await outcome).toEqual({ ok: false, error: "unavailable" });
  expect(requestedPaths()).toContain("/auth/v1/token");
  expect(requestedPaths()).not.toContain("/auth/v1/signup");
});

test("a session that no longer exists is replaced by a new identity", async () => {
  storeSession(Date.now() / 1000 - 60);
  fetchMock.mockImplementation(async (url) =>
    String(url).includes("/auth/v1/token")
      ? answer(400, { code: "refresh_token_not_found", msg: "Refresh Token Not Found" })
      : answer(200, {
          access_token: "header.payload.signature",
          refresh_token: "new-token",
          token_type: "bearer",
          expires_in: 3600,
          user: { id: "new-visitor", is_anonymous: true },
        }),
  );

  expect(await ensureVisitor()).toEqual({ ok: true });

  expect(requestedPaths()).toEqual(["/auth/v1/token", "/auth/v1/signup"]);
});

test("switched-off sign-ins are an outcome of their own, not an error", async () => {
  fetchMock.mockImplementation(async () =>
    answer(422, { code: "anonymous_provider_disabled", msg: "Anonymous sign-ins are disabled" }),
  );

  expect(await ensureVisitor()).toEqual({ ok: false, error: "switched_off" });

  expect(requestedPaths()).toEqual(["/auth/v1/signup"]);
  expect(console.error).not.toHaveBeenCalled();
});

test("a sign-in that never answers is cancelled, so that the next call starts a new one", async () => {
  vi.useFakeTimers();
  const signals: AbortSignal[] = [];
  fetchMock.mockImplementationOnce(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        const signal = init!.signal!;
        signals.push(signal);
        signal.addEventListener("abort", () => reject(signal.reason));
      }),
  );

  const both = Promise.all([ensureVisitor(), ensureVisitor()]);
  await vi.advanceTimersByTimeAsync(5_000);

  expect(await both).toEqual(Array(2).fill({ ok: false, error: "unavailable" }));
  expect(requestedPaths()).toEqual(["/auth/v1/signup"]);
  expect(signals[0].aborted).toBe(true);

  fetchMock.mockImplementation(async () =>
    answer(200, {
      access_token: "header.payload.signature",
      refresh_token: randomUUID(),
      token_type: "bearer",
      expires_in: 3600,
      user: { id: "visitor", is_anonymous: true },
    }),
  );
  expect(await ensureVisitor()).toEqual({ ok: true });
  expect(requestedPaths()).toEqual(["/auth/v1/signup", "/auth/v1/signup"]);
});

describe("forgetting the visitor", () => {
  test.each<[string, () => Promise<Response>]>([
    ["with a reachable server", async () => new Response(null, { status: 204 })],
    ["without a connection", async () => Promise.reject(new TypeError("fetch failed"))],
  ])("removes the session %s", async (_case, respond) => {
    storeSession(Date.now() / 1000 + 3600);
    fetchMock.mockImplementation(respond);

    expect(await forgetVisitor()).toEqual({ ok: true });

    expect(document.cookie).not.toContain(COOKIE);
    expect(requestedPaths()).toEqual(["/auth/v1/logout"]);
  });

  test("succeeds without an identity and creates none", async () => {
    expect(await forgetVisitor()).toEqual({ ok: true });

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
