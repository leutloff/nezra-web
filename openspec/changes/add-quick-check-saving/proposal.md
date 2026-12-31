# Proposal

## Why

The Quick Check forgets everything on a refresh, although the server can already
store checks.
[NZR-24](https://linear.app/christian-brandt/issue/NZR-24) connects the two, so
that a visitor finds their check again without registering.

## Prerequisites

Implementation starts only when `use-weekly-charging-window`,
`add-quick-check-result` and `add-quick-check-assumptions` are implemented and
archived. This change saves the result of the first two, and the explanation of
the third must show the constants of a restored check.

## What Changes

- Save the check shortly after the inputs stop changing, and update the same
  check on further changes. Nothing is saved before the first change.
- Restore the last check when the page opens again.
- Store the values of the constants with each check and use them after a
  restore, so that a loaded result stays valid. Today only their version is
  stored.
- Show loading, saving and error states. The result stays visible when saving
  fails.
- Let the visitor delete their check and start again. This also removes the
  anonymous ID from the browser.
- Save, update and restore checks without an industry.
- Add a short privacy notice.
- Add Playwright with one end-to-end test of the whole flow.

### Settled decisions

The product owner decided on 2026-12-31:

- Saving is automatic, and the privacy notice informs about it. Nobody is asked
  for consent. Whether the anonymous ID needs consent is still open, so the
  hosted project accepts no real saves before a legal confirmation.
- The values used for the calculation are saved with the check. A loaded result
  therefore remains valid, also after the constants have changed.

### Assumptions to confirm in the review

- "Shortly after" means one second without a change.
- Once the visitor changes a restored check, it is calculated with the constants
  of today, as the storage spec already says for updates.
- "Delete" removes all checks of the visitor. Two tabs can create two checks,
  and otherwise the older one would come back after a refresh.
- `add-quick-check-assumptions` (NZR-23) is a prerequisite, although Linear does
  not link the two issues.

Out of scope: a list of several checks, sharing a check, saving while offline,
interaction tracking (NZR-27), and a full privacy policy or imprint.

## Capabilities

### New Capabilities

- `quick-check-saving`: when the Quick Check saves, restores and deletes a
  visitor's check, what it shows meanwhile, and what the privacy notice says

### Modified Capabilities

- `quick-check-storage`: a check can have no industry and holds the values of
  the constants; a visitor can delete all their data at once
- `quick-check-form`: the first industry is preselected only when no saved check
  is restored
- `managed-backend`: an end-to-end test that uses only a local backend

## Impact

- A migration adds four columns to `quick_checks`. The hosted project needs it
  before the new version of the app is deployed.
- `app/quick-check-actions.ts`, `lib/backend/`, the state of the form, the start
  page and both translation files change.
- New development dependency `@playwright/test`, new script `pnpm test:e2e`.
- `docs/mvp-scope.md`, `README.md` and `AGENTS.md` change.
- Manual step for the product owner: anonymous sign-ins stay off in the hosted
  project until the legal confirmation. Until then, the app calculates but says
  that it does not save.
