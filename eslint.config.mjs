import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // Only lib/backend/ knows which backend Nezra uses.
    ignores: ["lib/backend/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@supabase/*", "**/backend/supabase/*"],
              message: "Use the functions in lib/backend/ instead.",
            },
          ],
        },
      ],
    },
  },
  {
    // .claude/worktrees holds checkouts of other branches.
    ignores: [".claude/**"],
  },
];

export default eslintConfig;
