import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    // .claude/worktrees holds checkouts of other branches.
    exclude: [...configDefaults.exclude, ".claude/**"],
  },
});
