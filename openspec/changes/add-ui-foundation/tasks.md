# Tasks

Begin only after review and approval of the [proposal](proposal.md). Adding
shadcn components needs access to `ui.shadcn.com`.

## 1. Styling

- [x] 1.1 Add Tailwind CSS with `postcss.config.mjs`, and the `@/` alias in
  `tsconfig.json`, `vitest.config.mts` and `vitest.db.config.mts` (decisions 1
  and 5). Extend `backend-boundary.test.ts` with an import of
  `@/lib/backend/supabase/client` from `app/page.tsx`. Verify that `pnpm lint`,
  `pnpm typecheck` and `pnpm test` pass.
- [ ] 1.2 Run `pnpm dlx shadcn@4.24.1 init --defaults` and correct its output
  (decisions 2 to 4). Extend `app/styles.test.ts`: `--primary` refers to
  `--nezra-teal`, and no file in `app/` imports `next/font/google`. Verify that
  `pnpm test` passes, that both new checks fail with the uncorrected output, and
  that `git diff` shows no change to `app/layout.tsx`.

## 2. Language

- [ ] 2.1 Add `lib/i18n/` with `de.ts`, `en.ts` and the language type, cookie
  name and fallback to German (decision 6). Test the fallback for a missing and
  an unknown value. Verify that `pnpm test` passes and that `pnpm typecheck`
  fails and names the text after removing one from `en.ts`; put it back.
- [ ] 2.2 Add the `LanguageProvider`, `useLanguage()` and the switch in `app/`,
  and let `app/layout.tsx` read the cookie (decisions 7 and 8). Test the switch:
  German first, English after a click and German after another, the document
  language, `aria-pressed`, no cookie before the first click, and the cookie
  value after it. Verify that `pnpm test` passes.

## 3. Start page

- [ ] 3.1 Add the header and let `StartView` take all texts and the industry
  names from the chosen language (decisions 9 and 10). Change the metadata
  description to German. Rewrite the `StartView` tests for the scenarios of the
  [header](specs/local-web-app/spec.md) and the
  [industries](specs/industry-profile/spec.md) in both languages: list, no
  industry, and not available. Verify that `pnpm test` passes and that
  `git grep -n "Plan charging for your small fleet" -- app` finds nothing.
- [ ] 3.2 Add to `AGENTS.md` where translations and UI components live, and to
  `README.md` how to add a text and a shadcn component. Verify by following the
  steps once, and that `pnpm lint:md` passes.

## 4. Completion gate

- [ ] 4.1 In a fresh clone, run `pnpm install --frozen-lockfile`, `pnpm lint`,
  `pnpm typecheck`, `pnpm test` and `pnpm exec next build`. Verify that all exit
  with status zero.
- [ ] 4.2 Open `/` in a browser, without a backend and with the local Supabase.
  Verify the computed colors and fonts from the spec, that every request goes to
  the app's own origin, that Tab and Enter operate the switch, and that a
  refresh keeps English from the first byte of the HTML. Compare the header with
  the prototype screen in both languages.

## Workflow follow-up

- In the archive step, rewrite the Purpose of
  `openspec/specs/local-web-app/spec.md`, which a delta cannot change:
  developers can install and verify Nezra from a fresh checkout and open a start
  page with the Nezra look.
- Archive the change in the last commit of the implementation pull request.
- Then `add-quick-check-form` can start.
