// @vitest-environment node
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";

const root = process.cwd();
const configFile = ".markdownlint-cli2.jsonc";
const longLine = `${"word ".repeat(20)}end`;

let project: string;

beforeEach(() => {
  // The real configuration, applied to a project of its own.
  project = mkdtempSync(join(tmpdir(), "nezra-markdown-"));
  copyFileSync(join(root, configFile), join(project, configFile));
  copyFileSync(join(root, ".gitignore"), join(project, ".gitignore"));
  write("README.md", "Short line.");
});

afterEach(() => {
  rmSync(project, { recursive: true, force: true });
});

function write(path: string, body: string) {
  const file = join(project, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `# Title\n\n${body}\n`);
}

function lint() {
  const cli = join(
    root,
    "node_modules/markdownlint-cli2/markdownlint-cli2-bin.mjs",
  );
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli], {
    cwd: project,
    encoding: "utf8",
  });
  return { status, output: stdout + stderr };
}

test("clean Markdown passes", () => {
  const { status, output } = lint();

  expect(output).toContain("Linting: 1 file");
  expect(status).toBe(0);
});

test("a line of more than 80 characters is reported with file, line and rule", () => {
  write("openspec/specs/example/spec.md", longLine);

  const { status, output } = lint();

  expect(output).toMatch(/openspec\/specs\/example\/spec\.md:3\S* .*MD013/);
  expect(status).not.toBe(0);
});

test("a comment in a file cannot disable a rule", () => {
  write("notes.md", `<!-- markdownlint-disable MD013 -->\n\n${longLine}`);

  const { status, output } = lint();

  expect(output).toMatch(/notes\.md:5\S* .*MD013/);
  expect(status).not.toBe(0);
});

test("Markdown that is not part of the project is ignored", () => {
  write("node_modules/package/README.md", longLine);
  write(".agents/skills/example/SKILL.md", longLine);
  write(".claude/worktrees/example/README.md", longLine);

  const { status, output } = lint();

  expect(output).toContain("Linting: 1 file");
  expect(status).toBe(0);
});

test("the configuration selects files and changes no rule", () => {
  const config = JSON.parse(readFileSync(join(root, configFile), "utf8"));

  expect(Object.keys(config).sort()).toEqual([
    "gitignore",
    "globs",
    "ignores",
    "noInlineConfig",
  ]);
});

test("pnpm lint includes the Markdown check", () => {
  const { scripts } = JSON.parse(
    readFileSync(join(root, "package.json"), "utf8"),
  );

  expect(scripts["lint:md"]).toBe("markdownlint-cli2");
  expect(scripts.lint).toBe("pnpm lint:code && pnpm lint:md");
});
