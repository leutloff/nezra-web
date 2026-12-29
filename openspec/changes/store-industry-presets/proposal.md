# Proposal

## Why

An industry should fill the Quick Check with typical values, but today it has
only a name, lives in each developer's SQLite file, and any visitor can add one.
[NZR-18](https://linear.app/christian-brandt/issue/NZR-18) stores the industries
with their preset values in Supabase, where everyone can read them and only an
admin can change them, as the [MVP scope](../../../docs/mvp-scope.md) states.

## Prerequisites

Implementation starts only when
[NZR-16](https://linear.app/christian-brandt/issue/NZR-16) is implemented. Its
proposal, `add-supabase-setup`, is still in review in
[pull request 20](https://github.com/leutloff/nezra-web/pull/20). This change
uses its backend folder, migrations and database tests.

## What Changes

- Add an `industries` table with a unique German and English name, tour times,
  kilometers per day, work days, number of vehicles, vehicle class and source.
- Allow an optional second tour per day. The care service drives in the morning
  and in the evening, which one start and one end cannot express.
- Fill the table with care service, bakery, butcher and craft trades, using the
  settled values below.
- Let everyone read the industries. Only an admin adds, changes or deletes them,
  in the Supabase dashboard.
- Show the industries from Supabase on the start page, with their English names
  and without IDs. The page stays usable when Supabase is not reachable.
- **BREAKING**: Remove the form where any visitor can add an industry, and its
  Server Action. Industries in local SQLite files are no longer shown.
- Update the MVP scope: an industry has one or two typical tours per day.

### Settled preset values

The preset file, the UI spec and the prototype screen of `nezra-proto` differ.
The product owner decided on 2026-12-29: the care service drives on seven days,
from 06:00 to 10:00 and from 16:00 to 20:00. All other times come from the
preset file.

- **Pflegedienst / Care service:** 06:00–10:00 and 16:00–20:00, 80 km, Monday to
  Sunday, 5 vehicles, `small-car`
- **Bäckerei / Bakery:** 04:00–12:00, 120 km, Monday to Saturday, 3 vehicles,
  `compact-van`
- **Metzgerei / Butcher:** 06:00–14:00, 100 km, Monday to Saturday, 2 vehicles,
  `refrigerated-van`
- **Handwerk / Craft trades:** 07:00–17:00, 60 km, Monday to Friday, 6 vehicles,
  `large-van`

Please confirm these assumptions in the review:

- Kilometers, vehicles and vehicle classes also come from the preset file.
- The same five care service vehicles drive both tours, and the 80 km cover both
  tours together.
- The preset file only counts work days. Six days mean Monday to Saturday, five
  days Monday to Friday.

No value has a verified source yet. The preset file marks all of them
"PLACEHOLDER - verify", and the `source` column says so.

Out of scope: the input form that uses the presets (NZR-20), the calculation
with two tours (NZR-17), vehicle class data such as consumption (NZR-17),
user-specific industries (NZR-21), an admin page in the app, and removing the
SQLite code (NZR-15).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `industry-profile`: industries carry preset values and names in two languages,
  come from the managed backend, and are read-only for visitors. The
  requirements for adding an industry on the start page are removed.

[local-storage](../../specs/local-storage/spec.md) stays unchanged until NZR-15
retires it.

## Impact

- New migration in `supabase/migrations/`, new module
  `lib/backend/industries.ts`, regenerated database types.
- `app/page.tsx` and `app/start-view.tsx` read from the new module.
  `app/industry-form.tsx`, `app/actions.ts` and their tests are deleted.
- `lib/db/` and `lib/industry.ts` stay without a user until NZR-15 deletes them.
- `docs/mvp-scope.md` and `README.md` change.
- NZR-17, NZR-19 and NZR-20 have to handle a second tour, which their issues do
  not mention yet.
