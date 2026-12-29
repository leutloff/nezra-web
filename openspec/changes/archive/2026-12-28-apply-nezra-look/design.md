# Design

## Context

The app is a Next.js 16 App Router project. `app/layout.tsx` exports `metadata`
with a title and description and has no stylesheet. `app/page.tsx` renders a
text `<h1>Nezra</h1>` and an explanation, and Vitest tests it in jsdom (see
[local-web-app](../../../specs/local-web-app/spec.md)). `public/icon/` holds
`favicon.ico` (16 and 32 pixels), `favicon.svg`, `favicon-16x16.png`,
`favicon-32x32.png`, the 180×180 `apple-touch-icon.png`, the Android icons and
the wordmarks. `nezra-logo-wordmark.svg` is drawn with paths only, in teal
`#2E6B70` and dark grey `#222222`, so it needs no font. The proposed
[add-sqlite-storage](../2026-12-28-add-sqlite-storage/design.md) change moves
the start page content into a `StartView` component and leaves styling out of
scope. Requirements are in the [spec delta](specs/local-web-app/spec.md).

## Goals / Non-Goals

**Goals:** One global stylesheet that later pages inherit; fonts that work
offline and are pinned by the lockfile; tests for every rule jsdom can check,
plus a short manual check for computed fonts and colors.

**Non-Goals:** A CSS framework, CSS modules or design tokens beyond the base
color; font subsetting or tuning of fallback metrics; responsive layout work.

## Decisions

1. **Fonts from Fontsource packages.** Add
   `@fontsource-variable/bricolage-grotesque` (one variable file, weights
   200–800, family `"Bricolage Grotesque Variable"`) and `@fontsource/lato`
   (static, family `"Lato"`). `app/layout.tsx` imports the variable font's
   default stylesheet and Lato's `400.css` and `700.css`. Next.js bundles the
   CSS and the `woff2` files, so the app serves them from its own origin. The
   lockfile pins the versions and the fonts work offline. `next/font/google`
   would add size-adjusted fallbacks and preloading, but it downloads from
   Google during `next dev` and `next build` and falls back to a system font
   without network access. Fontsource also avoids sending visitor IP addresses
   to Google, which would raise data protection questions for EU users.
2. **One global stylesheet.** `app/globals.css`, imported once by
   `app/layout.tsx`, holds:
   - `:root { --nezra-teal: #2E6B70; }` (the only place the hex value appears)
   - `body { font-family: "Lato", system-ui, sans-serif; }`
   - `h1, h2, h3, h4, h5, h6 { font-family: "Bricolage Grotesque Variable",
     system-ui, sans-serif; color: var(--nezra-teal); }`

   No resets or spacing are added. Layout and chrome come later. Fonts and base
   color in the root layout apply to every page, including the industry list
   proposed in `add-sqlite-storage`. Tailwind or CSS modules would add tooling
   for three rules.

3. **Wordmark inside the h1.** The h1 contains only `next/image` with
   `src="/icon/nezra-logo-wordmark.svg"`, `alt="Nezra"`, the SVG's intrinsic
   `width={1517}` and `height={560}`, and a class that displays it 15rem wide
   with automatic height. It uses `preload`, because it is the page's largest
   element. Next.js 16 deprecates `priority` in favor of `preload`. With the
   default loader, Next.js serves `.svg` sources unoptimized without
   `dangerouslyAllowSVG`, so the file is delivered as is. The image's `alt`
   gives the h1 its accessible name "Nezra", so the existing scenario "a
   level-one heading named Nezra" and its test still hold. ESLint's
   `@next/next/no-img-element` rule rules out a plain `<img>`, and an inline SVG
   component would duplicate the asset.
4. **A visible subheading.** With the h1 text replaced by an image, no visible
   text uses the heading font. An `<h2>` "Plan charging for your small fleet"
   sits between the wordmark and the explanation. It shows Bricolage Grotesque
   and the teal on the start page, and it states the product in one line. The
   wording is open to review. It is fixed in the spec because the tests look for
   it.
5. **Icons through `metadata.icons`.** `app/layout.tsx` declares `icon`:
   `/icon/favicon.ico` (`sizes: "any"`), `/icon/favicon.svg`
   (`type: "image/svg+xml"`), `/icon/favicon-32x32.png` and
   `/icon/favicon-16x16.png` (with `sizes` and `type: "image/png"`), and
   `apple`: `/icon/apple-touch-icon.png` (`sizes: "180x180"`). The files stay in
   `public/icon/`. The `app/icon.*` and `app/apple-icon.*` file conventions
   would need copies or moves of the assets and would put them at different
   URLs. A web manifest for the Android icons is out of scope.
6. **Works whichever change lands first.** Fonts, colors and icons live in
   `app/layout.tsx` and `app/globals.css`, which `add-sqlite-storage` leaves
   untouched. Only the heading markup is in the page. If `add-sqlite-storage` is
   applied first, tasks 2.x go into `StartView` instead of `app/page.tsx`, and
   its tests render `StartView`. Otherwise `add-sqlite-storage` moves the new
   heading into `StartView` along with the explanation. The specs are the same
   either way.
7. **Tests.**
   - jsdom does not apply stylesheets or load fonts. The start page test checks
     that the h1 contains an image with alt "Nezra" and `src` ending in
     `nezra-logo-wordmark.svg`, and that the level-two heading follows it.
   - A node-environment test imports `metadata` from `app/layout.tsx` and checks
     each icon URL and that the file exists under `public/`.
   - A node-environment test reads every `.css` file under `app/` as text. It
     checks that `#2E6B70` (any case) appears exactly once, in the custom
     property; that the heading rule uses `var(--nezra-teal)` and
     `"Bricolage Grotesque Variable"`; and that the body rule uses `"Lato"`.
   - Computed fonts and colors, the favicon in the tab and same-origin font
     requests are checked manually in the completion gate.

## Risks / Trade-offs

- [A family name in the CSS does not match the Fontsource name, so the browser
  silently falls back] → The stylesheet test asserts the exact names
  `"Bricolage Grotesque Variable"` and `"Lato"`, and the completion gate checks
  the computed font in the browser.
- [Importing `app/layout.tsx` in a test pulls in CSS imports that Vitest cannot
  resolve] → Vitest stubs CSS imports by default. If package CSS still fails to
  resolve, move the `metadata` object into `app/site-metadata.ts`, re-export it
  from the layout and test that module.
- [Fonts without fallback metric adjustment cause a small layout shift on first
  load] → Acceptable for a local app. `font-display: swap` from Fontsource keeps
  text visible. Revisit together with layout chrome.
- [The SVG would be routed through the image optimizer and rejected] → Next.js
  16 bypasses the optimizer for `.svg` with the default loader. The completion
  gate checks that the wordmark displays.
- [NZR-8 and NZR-9 both edit the start page heading area] → The change is a few
  lines (decision 6). Whichever lands second rebases and keeps both tests green.
- [Two more runtime dependencies] → Both contain only CSS and font files under
  the SIL Open Font License, with no install scripts.

## Migration Plan

Nothing to migrate. To roll back, revert the change and remove the two font
packages.
