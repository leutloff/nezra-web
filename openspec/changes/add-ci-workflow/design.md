# Design

## Context

See the [proposal](proposal.md) for the motivation. Observed on 2027-01-01:

- In a Linux container, lint, typecheck, 325 tests and the build pass without
  Supabase and take less than one minute together. `pnpm supabase start` takes
  about one minute including the download, and the 145 database tests 7 seconds.
- The ruleset `protect-main` requires a pull request but no status check.
- `rebase-open-prs.yml` pushes with `GITHUB_TOKEN`. GitHub then creates the
  `pull_request` runs of other workflows, but they wait for an approval.
- All deployments on Vercel, production included, are behind the Vercel login.
- The Supabase variables on Vercel exist only for production. On a preview,
  `/api/health` answers 503 and the page offers no industries.

The [example project][example] runs lint, type check and unit tests as three
parallel jobs with placeholder settings. It has no build, database or end-to-end
tests in CI.

[example]: https://github.com/vkrawutschke-mentor/example-project-cicd-vercel-supabase

## Goals / Non-Goals

**Goals:** Every pull request shows whether all checks pass, with the same
commands that developers run locally. The result depends only on the commit.

**Non-Goals:** Testing the hosted environment, measuring coverage, and testing
on several operating systems or Node versions.

## Decisions

1. **Two jobs, split by what they need.** "Checks" needs only Node, "Database
   tests" needs containers. One job per command, as in the example, would repeat
   the setup four times for commands that take seconds. In "Checks", a step also
   runs when an earlier one failed, as long as the installation succeeded, so one
   run reports all problems.
2. **Database tests use the local Supabase on the runner.** `ubuntu-latest`
   includes Docker. The CLI version is the one pinned in `package.json`, and
   every run applies the migrations of the pull request to an empty database. A
   hosted test project was rejected: it needs secrets, and pull requests would
   share its data and its schema. Studio and `postgres-meta` are left out of the
   start, because no test uses them; the tests pass without them.
3. **`pnpm/setup` installs pnpm, Node and the packages.** It reads both pinned
   versions from `package.json`, so the workflow does not repeat them.
   `require-lockfile: true` makes the installation frozen, and `cache: true`
   keeps the package store between runs.
4. **Triggers are `pull_request` and `push`, both for `main`.** There is no path
   filter: a required check that is skipped this way blocks the merge forever. A
   newer commit cancels the older run of the same pull request, but never a run
   on `main`.
5. **Least privilege.** `permissions` is `contents: read`, and there are no
   secrets, so pull requests from forks are safe to run. Actions are pinned to a
   commit with the version in a comment, because a tag can be moved.
6. **The new test belongs to `pnpm test:db`.** `app/start-page.db.test.tsx`
   renders the real start page on top of `listIndustries()` and the local
   database. Only what Next.js provides at runtime is replaced: request,
   cookies and router. Both Vitest configurations match only `*.db.test.ts`
   today and have to include `.tsx`; otherwise `pnpm test` would run this file
   without a database.
7. **After an automatic rebase, a person approves the run.** Starting the
   workflow with `workflow_dispatch` does not help: GitHub does not count such
   checks for a required status check. A GitHub App or a personal access token
   in `rebase-open-prs.yml` would avoid the click, but is a secret with write
   access that someone has to create and renew. This can be added later without
   changing `ci.yml`.

### Next step: end-to-end test

`add-quick-check-saving` plans Playwright against a production build with the
local Supabase. This design confirms that as the target for pull requests:

- **Production build on the runner (chosen).** It tests the code and the
  migrations of the pull request together, starts with known data, and needs no
  secret. A trial with `next build`, `next start` and Chromium worked. It does
  not test Vercel itself.
- **Vercel preview (rejected for now).** It would need a bypass secret for the
  Vercel login, a second Supabase project for previews, and a way to apply the
  migrations of each pull request there. Without the second project, tests would
  write into production data.
- **Vercel production (possible later).** A small check after each deployment,
  such as `/api/health`, could find a forgotten migration or a wrong setting. It
  only reads, runs after the merge, and needs the bypass secret as long as the
  login is on.

The end-to-end test becomes an additional step of the job "Database tests",
where Supabase already runs, plus the installation of Chromium and the upload of
the Playwright report after a failure. Of this change and
`add-quick-check-saving`, the one that is merged second adds this step.

## Risks / Trade-offs

- [Downloading the Supabase images fails or is slow, and a correct pull request
  turns red] → A time limit per job; the job can be run again on its own.
- [The approval after a rebase is forgotten] → Once the checks are required, the
  merge stays blocked, so nothing is merged untested. `AGENTS.md` names the
  click.
- [A pinned action gets old] → Accepted for three actions at most. Automatic
  updates can be a separate change.
- [A renamed job no longer matches the required check and blocks all merges] →
  A comment in `ci.yml` points to the ruleset.
