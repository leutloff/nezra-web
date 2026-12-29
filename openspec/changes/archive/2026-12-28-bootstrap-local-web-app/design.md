# Design

## Context

There is no existing package manifest, lockfile or application to migrate. The
first route is static. Future on-disk storage needs a server process, but the
[start page](specs/local-web-app/spec.md) must work without a database.

## Goals / Non-Goals

**Goals:** Give developers a reproducible install and independent checks that
run without first starting the development server. Keep the page simple enough
to render directly in a test.

**Non-Goals:** No data access layer, API endpoints, client state, design system,
deployment configuration or installation guide.

## Decisions

1. **Next.js App Router with strict TypeScript.** Use a minimal root layout and
   a synchronous page at `app/page.tsx`. A Vite client-only app would suffice
   for the page but would need a separate server for local SQLite later. App
   Router gives us that boundary without adding a second process. Keep the page
   free of client hooks and server-only imports.
2. **Node 24 LTS.** It has a longer remaining support window than the Node 22
   suggested in [NZR-6](https://linear.app/christian-brandt/issue/NZR-6). Pin an
   exact 24.x patch (24.24.0 at the time of writing) as `devEngines.runtime` in
   `package.json` with `onFail: "download"`, and declare the matching major in
   `engines.node`. pnpm then downloads that version, records it in the lockfile
   and uses it for every package script, whatever Node version the developer has
   installed. An `.nvmrc` would need a separate version manager and a second pin
   to keep in step, so do not add one.
3. **pnpm.** Pin an exact pnpm version in `package.json` (`packageManager`) and
   commit `pnpm-lock.yaml`. npm also supports locked installs, but pnpm matches
   the scaffold recommendation and its default dependency layout makes
   undeclared imports easier to spot. Use one package manager and one lockfile.
4. **Vitest.** Use `vitest run` to exit after a single run. Render the
   synchronous page with React Testing Library in jsdom and assert the
   accessible heading and explanatory text. This exercises the actual page
   without launching a browser for every test. A browser-only suite would also
   cover routing but would add a browser installation to the test command. Check
   routing separately in a real browser.
5. **`better-sqlite3` for future server-side storage only.** Its synchronous API
   suits a small local app and has a longer track record than the built-in
   `node:sqlite` alternative. The native dependency adds installation
   constraints, so defer installation, platform checks and all database work to
   the persistence proposal.
6. **TypeScript 6, not 7.** Constrain `typescript` to `~6.0.3`.
   `eslint-config-next` 16.5.3 depends on `typescript-eslint`, which accepts
   TypeScript below 6.1 only and crashes `eslint` when TypeScript 7 is
   installed. An unconstrained install could select 7 and break `pnpm lint`.
   Move to 7 in a separate change once `typescript-eslint` supports it.
7. **ESLint 10, with a known peer warning.** `eslint-config-next` 16.5.3 accepts
   ESLint 9 and later, but its `eslint-plugin-react`, `eslint-plugin-jsx-a11y`
   and `eslint-plugin-import` dependencies do not declare support for ESLint 10,
   so pnpm reports a peer issue. ESLint 9 avoids the warning but is end-of-life.
   In a trial, versions 9.39.5 and 10.17.0 reported the same violations from the
   hooks, accessibility, React and Next.js rules. Accept the warning until the
   plugins update their peer ranges.
8. **Next.js must not edit `AGENTS.md`.** By default `next dev` appends its own
   instruction blocks to that file, which is this project's hand-written map.
   Set both `agentRules: false` and `experimental.agentUpgrade: false` in
   `next.config.ts`; the first flag alone still leaves one block.

## Risks / Trade-offs

- **Checks pass only after a dev run** → Run ESLint directly on app and test
  sources, and run `tsc --noEmit` with `strict: true`. Verify all checks before
  `pnpm dev` in a fresh checkout so no check silently relies on cached framework
  output.
- **A component test can pass with a broken route** → Start the installed app
  with `pnpm dev` and confirm `/` returns HTTP 200 and displays the same content
  in a browser.
- **The first dev run rewrites `tsconfig.json`** → Next.js adds `allowJs` and a
  `.next/dev/types` include. Commit the file as Next.js leaves it, so later runs
  produce no diff.
- **`experimental.agentUpgrade` may be renamed or removed** → Check that
  `AGENTS.md` is unchanged after a dev run, at the completion gate and when
  upgrading Next.js.
