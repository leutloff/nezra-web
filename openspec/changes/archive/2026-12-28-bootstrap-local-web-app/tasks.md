# Tasks

Begin only after review and approval of the [proposal](proposal.md). The
scaffold and checks form one slice with a single completion gate.

## 1. Scaffold and start page

- [x] 1.1 In `package.json`, pin an exact Node 24 LTS patch as
      `devEngines.runtime` with `onFail: "download"`, and set `engines.node` and
      an exact pnpm `packageManager`. After the first install, verify
      `pnpm exec node --version` and `pnpm --version` match the pins, even when
      the system Node is a different version.
- [x] 1.2 Add Next.js, React, React DOM, TypeScript constrained to `~6.0.3` and
      their required types, configure strict `tsconfig.json` and a `dev` script,
      and generate `pnpm-lock.yaml`. Commit `tsconfig.json` with the values
      Next.js adds on the first `pnpm dev` (after 1.3), and verify a second run
      leaves it unchanged. Verify `pnpm install --frozen-lockfile` succeeds
      without changing the manifest or lockfile, and `pnpm exec tsc --version`
      reports 6.0.x.
- [x] 1.3 Add `app/layout.tsx`, a synchronous `app/page.tsx` for `/`, and
      `next.config.ts` with `agentRules: false` and
      `experimental.agentUpgrade: false`. Run `pnpm dev` and verify the page
      displays the Nezra heading and a short explanation of fleet charging
      planning without a database, and `git diff --exit-code AGENTS.md` passes.
- [x] 1.4 Add Vitest, jsdom and React Testing Library, update the lockfile and
      write a rendering test for the level-one heading and explanation. Verify
      `pnpm exec vitest run` passes and exits.

## 2. Quality checks

- [x] 2.1 Configure ESLint 10 for app and test sources, accepting the peer
      warning described in the [design](design.md), update the lockfile and add
      the `lint` script. Verify `pnpm lint` identifies a temporary error-level
      rule violation and exits nonzero, then remove the violation and confirm it
      passes.
- [x] 2.2 Add the `typecheck` script using `tsc --noEmit` for the app and tests.
      Confirm `pnpm typecheck` exits nonzero for a temporary `null` assignment
      to a `string` and passes after its removal.
- [x] 2.3 Expose `vitest run` as the `test` script. Temporarily remove the
      heading and explanation one at a time, verifying `pnpm test` exits nonzero
      in each case. Restore the page and verify the test passes without entering
      watch mode.

## 3. Completion gate

- [x] 3.1 In a fresh checkout, use the pinned pnpm version. Run
      `pnpm install --frozen-lockfile` and confirm the manifest and lockfile are
      unchanged and `pnpm exec node --version` reports the pinned Node version.
      Before starting the server, require `pnpm lint`, `pnpm typecheck` and
      `pnpm test` to each exit zero. Then run `pnpm dev`, open `/` in a browser
      and verify HTTP 200 and both visible elements from the
      [start page scenario](specs/local-web-app/spec.md#scenario-open-the-local-app).
      Stop the server and confirm `git status --short` is empty.
