import { expect, test } from "vitest";

import { toLanguage } from "./language";

test.each([
  ["de", "de"],
  ["en", "en"],
  ["fr", "de"],
  ["", "de"],
  [undefined, "de"],
])("the stored language %j leads to %s", (stored, language) => {
  expect(toLanguage(stored)).toBe(language);
});
