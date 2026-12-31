# Proposal

## Why

`AGENTS.md` requires that branches are rebased onto the latest `main` and never
merge it. Today someone has to do this by hand for every open pull request after
each merge.

## What Changes

- Add the GitHub Actions workflow `.github/workflows/rebase-open-prs.yml`. After
  every push to `main`, it rebases all open pull requests that target `main`.
- A pull request with conflicts stays unchanged and causes a warning. Any other
  error fails the run, so a broken setup does not go unnoticed.
- Use the built-in `GITHUB_TOKEN`, so there is no secret to create or renew.
- Say in `AGENTS.md` that open branches are rebased automatically and have to be
  fetched before work on them continues.

Out of scope: pull requests from forks, because the token cannot push to them;
pull requests that target another branch; and running the quality checks in CI.

## Capabilities

### New Capabilities

None. This is a tooling change with no product behavior, so `.openspec.yaml`
sets `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- The new workflow file and `AGENTS.md`. No application code changes.
- A rebase rewrites the pull request's branch on GitHub. A local copy of the
  branch is outdated afterwards.
- Each rebase is a push to the branch. It can start a new Vercel preview and a
  new Copilot review.
- `GITHUB_TOKEN` may not change workflow files. Pull requests that do so may
  have to be rebased by hand.
- Workflows with a `pull_request` trigger, once there are any, wait for a manual
  approval after an automatic rebase. A personal access token or a GitHub App
  would avoid this.
