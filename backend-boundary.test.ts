// @vitest-environment node
import { ESLint } from "eslint";
import { expect, test } from "vitest";

const eslint = new ESLint();

async function restrictedImports(filePath: string, source: string) {
  const [result] = await eslint.lintText(`import "${source}";\n`, { filePath });
  return result.messages.filter(({ ruleId }) => ruleId === "no-restricted-imports");
}

test.each([
  ["app/page.tsx", "@supabase/supabase-js"],
  ["app/page.tsx", "../lib/backend/supabase/client"],
  ["app/page.tsx", "@/lib/backend/supabase/client"],
  ["lib/quick-check/run-quick-check.ts", "../backend/supabase/server"],
])("pnpm lint reports %s importing %s", async (filePath, source) => {
  expect(await restrictedImports(filePath, source)).toHaveLength(1);
}, 30_000);

test("other files use the functions in lib/backend/", async () => {
  expect(await restrictedImports("app/page.tsx", "../lib/backend/health")).toEqual([]);
}, 30_000);

test("lib/backend/ itself may use the client library", async () => {
  expect(await restrictedImports("lib/backend/health.ts", "@supabase/ssr")).toEqual([]);
}, 30_000);
