// @vitest-environment node
import { expect, test } from "vitest";

import { isLoopbackUrl } from "./loopback";

test.each(["127.0.0.1", "localhost", "[::1]"])("%s is a loopback host", (host) => {
  expect(isLoopbackUrl(`http://${host}:54321`)).toBe(true);
});

test.each(["example.supabase.co", "127.0.0.1.example.com"])(
  "%s is not a loopback host",
  (host) => {
    expect(isLoopbackUrl(`https://${host}`)).toBe(false);
  },
);

test("text that is not a URL is not accepted", () => {
  expect(isLoopbackUrl("")).toBe(false);
});
