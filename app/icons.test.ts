// @vitest-environment node
import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

import { metadata } from "./layout";

type IconEntry = { url: string | URL };

function urls(entries: unknown): string[] {
  const list = Array.isArray(entries) ? entries : entries ? [entries] : [];
  return list.map((entry) =>
    typeof entry === "string" || entry instanceof URL
      ? String(entry)
      : String((entry as IconEntry).url),
  );
}

const icons = metadata.icons as { icon?: unknown; apple?: unknown };

const faviconUrls = [
  "/icon/favicon.ico",
  "/icon/favicon.svg",
  "/icon/favicon-16x16.png",
  "/icon/favicon-32x32.png",
];

test("the metadata links the favicon in ICO, SVG and 16 and 32 pixel PNG", () => {
  expect(urls(icons.icon).sort()).toEqual([...faviconUrls].sort());
});

test("the metadata links the Apple touch icon", () => {
  expect(urls(icons.apple)).toEqual(["/icon/apple-touch-icon.png"]);
});

test("every linked icon exists under public/", () => {
  for (const url of [...urls(icons.icon), ...urls(icons.apple)]) {
    expect(existsSync(join(process.cwd(), "public", url)), url).toBe(true);
  }
});
