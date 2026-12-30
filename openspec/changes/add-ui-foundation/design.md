# Design

## Context

See the [proposal](proposal.md) for the motivation. The look comes from the UI
spec and the prototype screen in the private repository `nezra-proto`, where
they do not contradict the [MVP scope](../../../docs/mvp-scope.md).

The start page is a Server Component that is rendered per request
(`connection()`). `app/styles.test.ts` requires that `#2E6B70` appears once and
that the rules for `body` and `h1` to `h6` name the two fonts. ESLint forbids
imports from `lib/backend/supabase/` outside `lib/backend/`.

The approach was tried out in a scratch copy with Tailwind CSS 4.3.5, shadcn
4.24.1, Next.js 16.5.3 and Chromium. Findings that shape the decisions:

- `shadcn init` changes more than it adds. It loads the font Geist through
  `next/font/google` in `app/layout.tsx`, replaces the font settings, sets
  `--primary` to near black, and adds colors for dark mode, charts and a
  sidebar.
- After undoing that, the title is teal in Bricolage and the body text is Lato.
  The browser contacts only the app's own origin.
- The existing tests, lint and typecheck pass with Tailwind, the `@/` alias and
  the generated components. The ESLint rule for `lib/backend/` also catches
  imports through the alias.
- Switching the language in the browser keeps typed input. After a refresh, the
  server sends the page in the language of the cookie.

## Goals / Non-Goals

**Goals:** `add-quick-check-form` can use styled, accessible components and
write its texts without any further setup.

**Non-Goals:** Language-specific URLs, detecting the browser language,
translating the page's metadata per visitor, dark mode, and a layout for small
screens beyond a header that wraps.

## Decisions

1. **Tailwind CSS 4 through `@tailwindcss/postcss`.** Version 4 is configured in
   `app/globals.css`, so there is no `tailwind.config` file. It is what the
   shadcn CLI expects today.
2. **shadcn/ui with its current default, `base-nova`.** The generated files live
   in `components/ui/` and belong to the repository. `base-nova` builds on Base
   UI. The Radix variant offers the same components; there is no reason to
   depart from the default. This change adds only `button`. The form adds the
   components it needs.
3. **Take over the output of `shadcn init` by hand.** Remove Geist and the
   `className` on `<html>`. Set `--font-sans` to Lato and `--font-heading` to
   Bricolage. Set `--primary` and `--ring` to `var(--nezra-teal)`, so the color
   value still appears once. Delete the `.dark` block and the chart and sidebar
   colors. Keep the line `@custom-variant dark`: without it, the `dark:` classes
   in the components would follow the system setting and mix dark controls with
   a light page. The rules for `body` and headings move into `@layer base`, so
   utility classes can override them. All other colors stay at the shadcn
   defaults, because `AGENTS.md` leaves them for later.
4. **Build tools are development dependencies.** This covers `tailwindcss`,
   `@tailwindcss/postcss`, `tw-animate-css` and `shadcn`. The CLI adds them as
   runtime dependencies, but they only produce CSS during the build.
5. **`@/` as an import alias for the repository root.** The shadcn CLI requires
   an alias. TypeScript gets it through `paths`, and both Vitest configurations
   through `resolve.tsconfigPaths`. Existing relative imports stay as they are.
6. **Own translation files, no i18n library.** `lib/i18n/de.ts` defines the
   texts and the type `Messages`; `lib/i18n/en.ts` must satisfy it. The compiler
   thus finds a missing text, and components read `t.header.title` with
   completion. `next-intl` would add routing, message formatting and a
   dependency for one screen with two languages. If plural rules or more
   languages come, the files can move to a library.
7. **The language is client state, remembered in a cookie.** A
   `LanguageProvider` holds the language and `useLanguage()` returns it together
   with `t`. Switching updates the state, `document.documentElement.lang` and
   the cookie `nezra-language` (`de` or `en`, one year, path `/`,
   `SameSite=Lax`). Nothing is loaded again, so inputs stay. The layout reads
   the cookie on the server and passes the language to the provider, so a
   refresh never shows German first. `localStorage` was rejected because the
   server cannot read it. A URL such as `/en` was rejected because switching
   would navigate and lose the inputs.
8. **The switch is two buttons with `aria-pressed`, "DE" and "EN", with flags as
   in the prototype.** The flags are inline SVG and hidden from assistive
   technology. The full names "Deutsch" and "English" follow the visible letters
   as text for screen readers, each marked with its language.
9. **The title becomes the level-one heading, the wordmark an image beside it.**
   The prototype does the same. A heading that says what the page answers helps
   more than one that repeats the brand. The visible explanation goes, but the
   metadata description stays and becomes German, because search engines send no
   cookie and see the German page.
10. **`StartView` becomes a client component.** It needs `useLanguage()` and
    receives the industries, which already hold both names, as props. The page
    itself stays a Server Component.

## Risks / Trade-offs

- [Installing a shadcn component needs `ui.shadcn.com`] → The generated files
  are committed, so only adding or updating a component needs the site, not
  installing or building.
- [A later `shadcn init` or `add` overwrites colors or fonts again] →
  `app/styles.test.ts` checks that `--primary` refers to the base color and
  that no file loads `next/font/google`.
- [Pages that read the cookie cannot be static] → The start page is already
  rendered per request. API routes do not use the layout.
- [The cookie may need a mention or consent] → It is set only when the visitor
  asks for a language, and holds nothing else. This is probably exempt from
  consent, but that is a legal question. NZR-24 settles it with the privacy
  notice.
- [Flags stand for countries, not languages] → The letters and names carry the
  meaning; the flags only decorate.
