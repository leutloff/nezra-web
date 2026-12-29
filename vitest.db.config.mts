import { configDefaults, defineConfig } from "vitest/config";

// Tests that need the local Supabase. `pnpm test` runs all other tests.
export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.db.test.ts"],
    // .claude/worktrees holds checkouts of other branches.
    exclude: [...configDefaults.exclude, ".claude/**"],
    globalSetup: "lib/backend/testing/global-setup.ts",
  },
});
