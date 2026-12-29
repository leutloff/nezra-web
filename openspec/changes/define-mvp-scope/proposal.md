# Proposal

## Why

The Quick Check is about to be built in several slices, but the prototype documents contradict each other on limits, formulas and screen behavior. [NZR-14](https://linear.app/christian-brandt/issue/NZR-14) asks for one reduced MVP scope in this repository that says what gets built, what waits, and which source applies.

## What Changes

- Add `docs/mvp-scope.md` with the essential frontend elements, the required backend logic, the minimal data model, the postponed features and the scope decisions. The [design](design.md) holds the content for review.
- Record the four decisions from NZR-14:
  - The business logic spec in `nezra-proto` defines the calculation, not the prototype screen: 4 kW base load, 90 % charging efficiency, and exactly 44 kW is NO-GO.
  - Kilometers per day range from 1 to 1000.
  - The result updates live, without a Calculate button.
  - Visitors do not register, and only an admin adds or changes industries.
- Settle what follows from these decisions where the prototype documents still disagree, such as how consumption enters the calculation.
- Point `AGENTS.md` and the `context` in `openspec/config.yaml` to the scope, so every later change starts from it.

Out of scope: any application code, the SQLite rule in `AGENTS.md` (NZR-16), the preset values per industry (NZR-18), the definition of peak power and load management in the result (NZR-17), and corrections in `nezra-proto`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change only documents decisions and changes no behavior, so `.openspec.yaml` sets `skip_specs: true`. Two decisions differ from the current [industry-profile](../../specs/industry-profile/spec.md) and [local-storage](../../specs/local-storage/spec.md) specs. Those specs keep describing the app as it is until NZR-18 and NZR-15 change it.

## Impact

- New file `docs/mvp-scope.md`, and one new line each in `AGENTS.md` and `openspec/config.yaml`.
- NZR-15 to NZR-20 and NZR-22 to NZR-24 build on this scope.
- No code, dependency or script changes, and no new tests.
