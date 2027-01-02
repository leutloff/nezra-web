# Design

## Context

See the [proposal](proposal.md) for the motivation. Observed on 2027-01-01:

- In a Linux container, lint, typecheck, tests and the build pass without
  Supabase and take about one minute together. `pnpm supabase start` takes about
  one minute including the download, and the database tests about 10 seconds.
- The ruleset `protect-main` requires a pull request but no status check.
- `rebase-open-prs.yml` pushes with `GITHUB_TOKEN`. The rebase itself needs no
  click. But GitHub makes `pull_request` runs of other workflows wait for an
  approval after such a push. This did not show yet, because there was no such
  workflow.
- `pnpm test:e2e` exists since `add-quick-check-saving`. It opens a production
  build with the local Supabase in Chromium.
- All deployments on Vercel, production included, are behind the Vercel login.
- The Supabase variables on Vercel exist only for production. On a preview,
  `/api/health` answers 503 and the page offers no industries.

The [example project][example] runs lint, type check and unit tests as three
parallel jobs with placeholder settings. It has no build, database or end-to-end
tests in CI.

[example]: https://github.com/vkrawutschke-mentor/example-project-cicd-vercel-supabase

## Goals / Non-Goals

**Goals:** Every pull request shows whether all checks pass, with the same
commands that developers run locally, also after an automatic rebase and without
a manual step. The result depends only on the commit.

**Non-Goals:** Testing the hosted environment, measuring coverage, and testing
on several operating systems or Node versions.

## Decisions

1. **Two jobs, split by what they need.** "Checks" needs only Node, "Supabase
   tests" needs containers. One job per command, as in the example, would repeat
   the setup for commands that take seconds. A check also runs when an earlier
   one failed, as long as its preparation succeeded, so one run reports all
   problems.
2. **The tests use the local Supabase on the runner.** `ubuntu-latest` includes
   Docker. The CLI version is the one pinned in `package.json`, and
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
   newer commit cancels the older run of the same pull request, but never a
   running check of `main`.
5. **Least privilege.** `permissions` is `contents: read`, and there are no
   secrets, so pull requests from forks are safe to run. Actions are pinned to a
   commit with the version in a comment, because a tag can be moved.
6. **The new test belongs to `pnpm test:db`.** `app/start-page.db.test.tsx`
   renders the real start page with the real Server Actions and the local
   database. Only what Next.js provides at runtime is replaced: request, cookies
   and router. The stand-in for the cookies moves from
   `quick-check-actions.db.test.ts` to `app/testing/`, so both tests use it.
   Both Vitest configurations match only `*.db.test.ts` today and have to include
   `.tsx`; otherwise `pnpm test` would run this file without a database.
7. **The rebase workflow starts the checks itself.** A `workflow_dispatch` from
   `GITHUB_TOKEN` runs without approval. GitHub does not count the jobs of such
   a run for a pull request, but it counts commit statuses. So a third job,
   "Report", runs only in this case and writes the two results as statuses named
   "Checks" and "Supabase tests". It is the only job with `statuses: write` and
   runs no code of the repository. A GitHub App or a personal access token for
   the rebase would need no "Report", but is a secret with write access that
   someone has to create and renew.
8. **The end-to-end test uses a production build on the runner, not Vercel.** It
   tests the code and the migrations of the pull request together, starts with
   known data and needs no secret. A Vercel preview would need a bypass secret
   for the Vercel login, a second Supabase project, and a way to apply the
   migrations of each pull request there; without the second project, tests would
   write into production data. A small check of production after a deployment,
   such as `/api/health`, could later find a forgotten migration.

## Risks / Trade-offs

- [Downloading the Supabase images fails or is slow, and a correct pull request
  turns red] → A time limit per job; the job can be run again on its own.
- [The start after a rebase can only be tried on `main`, because GitHub starts
  only workflows that exist there] → The scripts are tested with a stand-in for
  `gh`. The first rebase after the merge is checked, see the
  [tasks](tasks.md).
- [GitHub still shows the waiting `pull_request` run with its button after a
  rebase] → It can be ignored. The statuses decide.
- [The checks do not start after a rebase] → The rebase workflow fails visibly.
  Running it again starts the checks of every up-to-date branch that has none. A
  required check without a result blocks the merge, so nothing is merged
  untested.
- [A pinned action gets old] → Accepted for two actions. Automatic updates can be
  a separate change.
- [A renamed job no longer matches the required check and blocks all merges] →
  A comment in `ci.yml` points to the ruleset.
