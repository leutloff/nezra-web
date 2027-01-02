import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    // .claude/worktrees holds checkouts of other branches.
    // *.db.test.ts(x) files need the local Supabase; `pnpm test:db` runs them.
    exclude: [...configDefaults.exclude, ".claude/**", "**/*.db.test.{ts,tsx}"],
  },
});
