# Proposal

## Why

The repository has no runnable app or checks, so a developer cannot verify a
fresh checkout before starting a fleet charging feature.
[NZR-5](https://linear.app/christian-brandt/issue/NZR-5) proposes the smallest
local app that proves both the development server and the checks work.

## What Changes

- [NZR-6](https://linear.app/christian-brandt/issue/NZR-6): make installation
  reproducible and serve a start page at `/` that names Nezra and explains its
  purpose to small fleet owners.
- [NZR-7](https://linear.app/christian-brandt/issue/NZR-7): provide lint, strict
  type checking and automated tests as package scripts, including a test of the
  page a visitor sees.
- Treat the scaffold and its checks as one slice. Review this proposal before
  implementation, and require all three checks to pass before the slice is
  complete.

## Capabilities

### New Capabilities

- `local-web-app`: installing, running and verifying the Nezra start page
  locally.

### Modified Capabilities

None.

## Impact

This proposal adds only OpenSpec artifacts. Implementation will introduce the
Node and pnpm version pins, package manifest and lockfile, app entry points,
tooling configuration and tests. There are no existing APIs or data to migrate.

Separate proposals will cover SQLite persistence, visual branding and README
instructions. This slice collects no user data and performs no charging
calculations.
