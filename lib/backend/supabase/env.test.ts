// @vitest-environment node
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { readSupabaseEnv } from "./env";

const URL_NAME = "NEXT_PUBLIC_SUPABASE_URL";
const KEY_NAME = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";

beforeEach(() => {
  vi.stubEnv(URL_NAME, "http://127.0.0.1:54321");
  vi.stubEnv(KEY_NAME, "sb_publishable_example");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test.each([
  [URL_NAME, undefined],
  [URL_NAME, ""],
  [KEY_NAME, undefined],
  [KEY_NAME, ""],
])("%s set to %j is named in the error", (name, value) => {
  vi.stubEnv(name, value);

  expect(() => readSupabaseEnv()).toThrow(`${name} is not set`);
});

test.each(["sb_secret_example", "eyJhbGciOiJIUzI1NiJ9.example"])(
  "the key %s is rejected without showing it",
  (key) => {
    vi.stubEnv(KEY_NAME, key);

    let message = "";
    try {
      readSupabaseEnv();
    } catch (error) {
      message = String(error);
    }

    expect(message).toContain(KEY_NAME);
    expect(message).not.toContain(key);
  },
);

test("the values in .env.example are accepted", () => {
  const example = parseEnv(readFileSync(".env.example", "utf8"));
  vi.stubEnv(URL_NAME, example[URL_NAME]);
  vi.stubEnv(KEY_NAME, example[KEY_NAME]);

  expect(readSupabaseEnv()).toEqual({
    url: example[URL_NAME],
    publishableKey: example[KEY_NAME],
  });
});
