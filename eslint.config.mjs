import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  {
    // .claude/worktrees holds checkouts of other branches.
    ignores: [".claude/**"],
  },
];

export default eslintConfig;
