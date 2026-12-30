// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

const appDir = join(process.cwd(), "app");

function files(dir: string, extension: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path, extension);
    return extension.test(entry.name) ? [path] : [];
  });
}

function rule(css: string, selector: RegExp): string {
  const match = new RegExp(`${selector.source}\\s*\\{([^}]*)\\}`).exec(css);
  if (!match) throw new Error(`No rule for ${selector.source}`);
  return match[1];
}

const globals = readFileSync(join(appDir, "globals.css"), "utf8");

test("the base color #2E6B70 is declared once, as a named custom property", () => {
  const declarations = files(appDir, /\.css$/).flatMap((file) =>
    readFileSync(file, "utf8")
      .split("\n")
      .filter((line) => /#2e6b70/i.test(line)),
  );

  expect(declarations).toHaveLength(1);
  expect(declarations[0]).toMatch(/^\s*--nezra-teal:\s*#2e6b70;\s*$/i);
});

test("headings use Bricolage Grotesque and the base color property", () => {
  const headings = rule(globals, /h1,\s*h2,\s*h3,\s*h4,\s*h5,\s*h6/);

  expect(headings).toMatch(/font-family:\s*"Bricolage Grotesque Variable",/);
  expect(headings).toMatch(/color:\s*var\(--nezra-teal\);/);
});

test("body text uses Lato", () => {
  expect(rule(globals, /body/)).toMatch(/font-family:\s*"Lato",/);
});

test("primary controls use the base color property", () => {
  const primary = globals.match(/^\s*--primary:.*$/gm);

  expect(primary?.map((line) => line.trim())).toEqual([
    "--primary: var(--nezra-teal);",
  ]);
});

test("no file loads fonts through next/font/google", () => {
  // Match the import, so that this file does not find itself.
  const importing = files(appDir, /\.[cm]?[jt]sx?$/).filter((file) =>
    /(from|import)\s*\(?\s*["']next\/font\/google["']/.test(
      readFileSync(file, "utf8"),
    ),
  );

  expect(importing).toEqual([]);
});
