// @vitest-environment node
import { expect, test, vi } from "vitest";

import { hasVisitorSession } from "./visitor-session";

const request = vi.hoisted(() => ({ cookieNames: [] as string[] }));

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => request.cookieNames.map((name) => ({ name, value: "x" })) }),
}));

test.each([
  [[], false],
  [["nezra-language"], false],
  [["sb-127-auth-token-code-verifier"], false],
  [["nezra-language", "sb-127-auth-token"], true],
  [["sb-abcdefghijkl-auth-token.0", "sb-abcdefghijkl-auth-token.1"], true],
])("the cookies %j mean %s", async (names, expected) => {
  request.cookieNames = names;

  expect(await hasVisitorSession()).toBe(expected);
});
