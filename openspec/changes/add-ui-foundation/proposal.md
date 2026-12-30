# Proposal

## Why

The Quick Check form of
[NZR-20](https://linear.app/christian-brandt/issue/NZR-20) needs styled
components and texts in German and English. Today the app has neither: it uses
plain CSS and shows English only. This change lays that foundation, so that the
form in `add-quick-check-form` stays a slice of its own.

## What Changes

- Add Tailwind CSS and shadcn/ui. Bricolage, Lato and the teal `#2E6B70` stay.
- Add a slim header: the Nezra wordmark, the title "Ist Ihre Flotte am nächsten
  Tag startklar?" and a switch between German and English.
- Show German by default. A choice of English survives a refresh.
- Keep every interface text in one translation file per language.
- Show the stored industries by their names in the chosen language.
- Remove the subheading "Plan charging for your small fleet" and the
  explanation below it. The title replaces them, as the UI spec of `nezra-proto`
  asks for a slim header without marketing text.

Out of scope: the input form (`add-quick-check-form`), dark mode, further brand
colors, and the footer with the privacy notice (NZR-24).

## Capabilities

### New Capabilities

- `interface-language`: which language the interface uses, how a visitor
  switches it, and that every text exists in both languages

### Modified Capabilities

- `local-web-app`: the start page has a header with wordmark and title in place
  of the English heading, subheading and explanation
- `industry-profile`: the start page shows the industries and its messages about
  them in the chosen language instead of English only

## Impact

- New dependencies: Tailwind CSS with its PostCSS plugin, and what the shadcn
  CLI installs, mainly Base UI and Lucide icons.
- New files: `components.json`, `components/ui/`, `lib/utils.ts`, `lib/i18n/`,
  `postcss.config.mjs`, and components for header and language in `app/`.
- Changed files: `app/globals.css`, `app/layout.tsx`, `app/start-view.tsx`,
  their tests, `tsconfig.json`, both Vitest configurations, `AGENTS.md` and
  `README.md`.
- The app sets its first own cookie, `nezra-language`, but only after a visitor
  switches the language. NZR-24 has to mention it in the privacy notice.
- No change to the database or to `lib/backend/`.
