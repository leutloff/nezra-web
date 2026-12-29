# Proposal

## Why

The start page renders in the browser's default font and color. The Nezra
wordmark and favicons are already in `public/icon/`, but nothing uses them.
[NZR-9](https://linear.app/christian-brandt/issue/NZR-9) asks for the look
described in `AGENTS.md`: the Nezra wordmark, Bricolage headings, Lato body text
and the teal base color `#2E6B70` from the logo. The browser tab should also
show the Nezra favicon, so every later page starts from that look.

## What Changes

- Headings use Bricolage Grotesque and body text uses Lato. Both fonts are
  installed as packages and served by the app itself, so the page looks the same
  offline.
- Define the teal `#2E6B70` once as the base color. Headings use it.
- The level-one heading shows the Nezra wordmark instead of plain text. Its
  accessible name stays "Nezra".
- Add a short visible subheading, "Plan charging for your small fleet", above
  the explanation, so the heading font is visible on the start page.
- Link the favicon (ICO, SVG, 16 and 32 pixel PNG) and the Apple touch icon from
  `public/icon/`.

Out of scope: further colors and a palette, layout chrome (header, footer,
navigation), dark mode, a web app manifest with the Android icons, the wordmark
with tagline, and any styling of the industry form proposed in
`add-sqlite-storage`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `local-web-app`: adds requirements for the Nezra typography and base color,
  the wordmark heading and subheading on the start page, and the site icons. The
  existing start page, installation and quality check requirements stay as they
  are. In particular the level-one heading is still named "Nezra".

## Impact

- New runtime dependencies `@fontsource-variable/bricolage-grotesque` and
  `@fontsource/lato` (both SIL Open Font License); lockfile update.
- New `app/globals.css`; `app/layout.tsx` imports the fonts and the stylesheet
  and declares the icons in its metadata.
- The start page heading markup changes (wordmark image, subheading). If
  `add-sqlite-storage` is applied first, the same change goes into its
  `StartView` component.
- New and adapted tests for the heading, the icon metadata and the stylesheet.
- No data, API or configuration changes; `public/icon/` files stay where they
  are.
