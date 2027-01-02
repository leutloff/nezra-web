import { configDefaults, defineConfig } from "vitest/config";

// Tests that need the local Supabase. `pnpm test` runs all other tests.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["**/*.db.test.{ts,tsx}"],
    // .claude/worktrees holds checkouts of other branches.
    exclude: [...configDefaults.exclude, ".claude/**"],
    // The files share one database, and some change or delete industries.
    fileParallelism: false,
    globalSetup: "lib/backend/testing/global-setup.ts",
  },
});
