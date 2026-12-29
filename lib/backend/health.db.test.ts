import { afterEach, beforeEach, expect, inject, test, vi } from "vitest";

import { createClient as createBrowserAccess } from "./supabase/client";
import { createClient as createServerAccess } from "./supabase/server";

vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [], set: () => {} }),
}));

beforeEach(() => {
  const { url, publishableKey } = inject("localBackend");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", publishableKey);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

test("the server access reaches the database", async () => {
  const supabase = await createServerAccess();

  const { data, error } = await supabase.rpc("health_check");

  expect(error).toBeNull();
  expect(data).toBe("ok");
});

test("the browser access reaches the database", async () => {
  const { data, error } = await createBrowserAccess().rpc("health_check");

  expect(error).toBeNull();
  expect(data).toBe("ok");
});

test("calling a function that does not exist fails", async () => {
  const supabase = await createServerAccess();

  // @ts-expect-error -- The generated types only know existing functions.
  const { error } = await supabase.rpc("does_not_exist");

  expect(error?.code).toBe("PGRST202");
});
