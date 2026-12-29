# Tasks

Begin only after review and approval of the [proposal](proposal.md). Fonts, base
color, wordmark and icons are one slice with one completion gate. If
`add-sqlite-storage` has been applied first, put the heading changes of group 2
into `StartView` and its tests instead of `app/page.tsx` (see
[design](design.md), decision 6).

## 1. Fonts and base color

- [x] 1.1 Add `@fontsource-variable/bricolage-grotesque` and `@fontsource/lato`
      as dependencies. Verify `pnpm install --frozen-lockfile` then leaves the
      manifest and lockfile unchanged, and neither package asks to run an
      install script.
- [x] 1.2 Add `app/globals.css` with the `--nezra-teal` custom property, the
      body rule (Lato) and the heading rule (Bricolage Grotesque Variable, teal)
      from the [design](design.md), decision 2. Import the stylesheet, Lato
      `400.css` and `700.css` and the Bricolage variable font in
      `app/layout.tsx`. Add a node-environment test that reads every `.css` file
      under `app/` and checks the
      [One definition of the base color](specs/local-web-app/spec.md#scenario-one-definition-of-the-base-color)
      scenario and the exact family names. Temporarily add a second `#2e6b70`
      and confirm the test fails, then remove it. Verify `pnpm test` passes.

## 2. Wordmark heading

- [x] 2.1 Replace the h1 text with `next/image` showing
      `/icon/nezra-logo-wordmark.svg` (alt "Nezra", width 1517, height 560,
      `preload`, displayed 15rem wide), and add the h2 "Plan charging for your
      small fleet" before the explanation. Extend the start page test so that
      the h1, still named "Nezra", contains an image whose `src` ends in
      `nezra-logo-wordmark.svg`, and the h2 follows it. Temporarily drop the
      image's alt and confirm the test fails, then restore it. Verify
      `pnpm lint`, `pnpm typecheck` and `pnpm test` pass.

## 3. Site icons

- [x] 3.1 Declare `icons` in the `metadata` export of `app/layout.tsx` as in the
      [design](design.md), decision 5. Add a node-environment test that checks
      each icon and Apple touch icon URL from the
      [Site icons](specs/local-web-app/spec.md#requirement-site-icons)
      requirement, and that each file exists under `public/`. Temporarily remove
      the Apple icon entry and confirm the test fails, then restore it. Verify
      `pnpm lint`, `pnpm typecheck` and `pnpm test` pass.

## 4. Completion gate

- [x] 4.1 In a fresh checkout with the pinned pnpm, run
      `pnpm install --frozen-lockfile`, then `pnpm lint`, `pnpm typecheck` and
      `pnpm test`; each must exit zero. Run `pnpm dev` and open `/` in a
      browser:
  - It responds with HTTP 200 and shows the wordmark as the heading.
  - The browser tab shows the Nezra favicon.
  - The computed font of the h2 is Bricolage Grotesque and that of the
    explanation is Lato.
  - The h2's computed color is `rgb(46, 107, 112)`.
  - The network panel shows every font file loaded from the local origin and no
    request to an external font host.
  - `/icon/favicon.ico`, `/icon/favicon.svg`, `/icon/favicon-16x16.png`,
    `/icon/favicon-32x32.png` and `/icon/apple-touch-icon.png` each respond with
    HTTP 200.

  Stop the server and confirm `git status --short` is empty and
  `git diff --exit-code AGENTS.md` passes.

## Workflow follow-up

- Archive the change only after all implementation tasks and the completion gate
  pass, and the implementation pull request is reviewed and merged.
