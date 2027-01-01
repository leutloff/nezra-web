import { defineConfig, devices } from "@playwright/test";

import { findLocalBackend } from "./lib/backend/testing/local-backend";

// Not the port of `pnpm dev`, so that the test never uses another app.
const PORT = 3100;
const baseURL = `http://127.0.0.1:${PORT}`;

// Throws, and so runs no test, without a local Supabase.
const { url, publishableKey } = findLocalBackend();

export default defineConfig({
  testDir: "e2e",
  // Vitest runs the *.test.ts files.
  testMatch: "**/*.e2e.ts",
  globalSetup: "./e2e/global-setup.ts",
  reporter: "list",
  use: { baseURL, ...devices["Desktop Chrome"] },
  webServer: {
    command: `next build && next start --hostname 127.0.0.1 --port ${PORT}`,
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: false,
    // These take precedence over .env.local, also in the browser code.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    },
  },
});
