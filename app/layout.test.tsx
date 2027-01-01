// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

import RootLayout from "./layout";
import { StartView } from "./start-view";

const stored = vi.hoisted(() => ({ language: undefined as string | undefined }));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "nezra-language" && stored.language !== undefined
        ? { name, value: stored.language }
        : undefined,
  }),
}));

test.each([
  [undefined, "de", "Ist Ihre Flotte am nächsten Tag startklar?"],
  ["de", "de", "Ist Ihre Flotte am nächsten Tag startklar?"],
  ["en", "en", "Is your fleet ready to roll tomorrow?"],
  ["fr", "de", "Ist Ihre Flotte am nächsten Tag startklar?"],
])("with the stored language %j the server sends the page in %s", async (value, lang, title) => {
  stored.language = value;

  const html = renderToStaticMarkup(
    await RootLayout({ children: <StartView industries={[]} mayHaveCheck={false} /> }),
  );

  expect(html).toContain(`<html lang="${lang}">`);
  expect(html).toContain(title);
});
