# Tasks

Begin only after review and approval of the [proposal](proposal.md). The scaffold and checks form one slice with a single completion gate.

## 1. Scaffold and start page

- [ ] 1.1 Pin an exact Node 24 LTS patch in `.nvmrc` and set `engines.node` and an exact pnpm `packageManager` in `package.json`. Explicitly select the pinned tools and verify `node --version` and `pnpm --version` match.
- [ ] 1.2 Add Next.js, React, React DOM, TypeScript constrained to `~6.0.3` and their required types, configure strict `tsconfig.json` and a `dev` script, and generate `pnpm-lock.yaml`. Verify `pnpm install --frozen-lockfile` succeeds without changing the manifest or lockfile, and `pnpm exec tsc --version` reports 6.0.x.
- [ ] 1.3 Add `app/layout.tsx` and a synchronous `app/page.tsx` for `/`. Run `pnpm dev` and verify the page displays the Nezra heading and a short explanation of fleet charging planning without a database.
- [ ] 1.4 Add Vitest, jsdom and React Testing Library, update the lockfile and write a rendering test for the level-one heading and explanation. Verify `pnpm exec vitest run` passes and exits.

## 2. Quality checks

- [ ] 2.1 Configure ESLint for app and test sources, update the lockfile and add the `lint` script. Verify `pnpm lint` identifies a temporary error-level rule violation and exits nonzero, then remove the violation and confirm it passes.
- [ ] 2.2 Add the `typecheck` script using `tsc --noEmit` for the app and tests. Confirm `pnpm typecheck` exits nonzero for a temporary `null` assignment to a `string` and passes after its removal.
- [ ] 2.3 Expose `vitest run` as the `test` script. Temporarily remove the heading and explanation one at a time, verifying `pnpm test` exits nonzero in each case. Restore the page and verify the test passes without entering watch mode.

## 3. Completion gate

- [ ] 3.1 In a fresh checkout, select the pinned Node 24 and pnpm versions. Run `pnpm install --frozen-lockfile` and confirm the manifest and lockfile are unchanged. Before starting the server, require `pnpm lint`, `pnpm typecheck` and `pnpm test` to each exit zero. Then run `pnpm dev`, open `/` in a browser and verify HTTP 200 and both visible elements from the [start page scenario](specs/local-web-app/spec.md#scenario-open-the-local-app).
