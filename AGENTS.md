# Nezra - Wise Guide to Fleet Charging

Guide users towards a well designed charging solution for their small fleet.

## How we work

- Keep this file a map. Point at specs, decisions, commands, constraints — do
  not paste the whole manual here.
- Always OpenSpec. Every change lives in `openspec/`: propose → review → apply
  one slice. Code only from a change.
- Run the OpenSpec CLI as `pnpm exec openspec`, also where a skill says
  `openspec`.
- Never merge `main` into a branch. Rebase the branch onto the latest `main`,
  resolve conflicts there, and push with `--force-with-lease`. The only merge
  commit is the one that completes the pull request.
- After every push to `main`, a GitHub workflow rebases the open pull requests
  that have no conflicts. Fetch the branch before you continue to work on it.
- `.github/workflows/ci.yml` runs all checks for every pull request, also after
  an automatic rebase. Add a new check command there too.
- When all tasks of a change are done, archive it in the same pull request. The
  archive commit is always the last commit of the pull request.
- Mark a Linear issue as done only when its implementation is merged to `main`
  and its spec is archived. A merged plan is not enough.
- Always answer in English.
- Specs in English.
- Wrap Markdown lines at 80 characters. Markdown passes markdownlint with its
  default rules, none disabled.

## Stack

- TypeScript throughout, `strict`.
- We start with a local web app. A refresh keeps the data: shared data goes to
  Supabase.
- Schema changes are migrations in `supabase/migrations/`. Access Supabase only
  through `lib/backend/`.
- Interface texts live in `lib/i18n/`, one file per language. Never write them
  into a component; read them with `useLanguage()`.
- UI components are Tailwind CSS and shadcn/ui, in `components/ui/`. Colors and
  fonts are set in `app/globals.css`. See [README.md](README.md#interface).
- A slice is done when lint, typecheck, and tests all pass. Drive them from
  `package.json` scripts; add those scripts if they are missing. If it touches
  `lib/backend/` or `supabase/`, `pnpm test:db` must pass too. If it touches
  saving or restoring a check, `pnpm test:e2e` must pass too.
- Tests cover the spec scenarios you just shipped.

## Product

- **Who:** Owners of a small business with a small vehicle fleet
- **Problem:** They want to invest in electric mobility infrastructure but lack
  the expertise, especially for calculating with volatile power production and
  consumption
- **Solution:** We provide a guide for evaluating various scenarios to ensure a
  sound investment.
- **MVP scope:** [docs/mvp-scope.md](docs/mvp-scope.md) — read it before
  planning a Quick Check change.

Look: [Nezra wordmark](./public/icon/nezra-logo-wordmark.png), Bricolage
headings, Lato body. Base Color is teal #2E6B70 (from the logo). Other colors
and chrome come later.
