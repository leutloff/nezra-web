# Proposal

## Why

The Quick Check is about to be built in several slices.
[NZR-14](https://linear.app/christian-brandt/issue/NZR-14) asks for one reduced
MVP scope in this repository that says what gets built, what waits, and which
rules apply.

## What Changes

- Add [`docs/mvp-scope.md`](../../../../docs/mvp-scope.md) with the essential
  frontend elements, the required backend logic, the minimal data model, the
  rules and the postponed features.
- Start with two languages: German for the target audience and English for
  presentations.
- Point `AGENTS.md` and the `context` in `openspec/config.yaml` to the scope, so
  every later change starts from it.
- Set the Markdown rule for the repository: lines wrap at 80 characters, and
  markdownlint passes with its default rules. Bring `AGENTS.md`, `README.md` and
  the main specs in line with it, without changing any requirement.

Out of scope: any application code, the SQLite rule in `AGENTS.md` (changed by
NZR-16), the SQLite code and its spec (removed by NZR-15), the preset values per
industry (NZR-18), the definition of peak power and load management in the
result (NZR-17), and changes in `nezra-proto`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change only documents decisions and changes no behavior, so
`.openspec.yaml` sets `skip_specs: true`. The
[industry-profile](../../../specs/industry-profile/spec.md) and
[local-storage](../../../specs/local-storage/spec.md) specs keep describing the
app as it is until NZR-18 and NZR-15 change it.

## Impact

- New file `docs/mvp-scope.md`, and new lines in `AGENTS.md` and
  `openspec/config.yaml`.
- `AGENTS.md`, `README.md` and the three specs in `openspec/specs/` are
  rewrapped. The archived changes stay as they are.
- NZR-15 to NZR-20 and NZR-22 to NZR-24 build on this scope.
- No code, dependency or script changes, and no new tests.
