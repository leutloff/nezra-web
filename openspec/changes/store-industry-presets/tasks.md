# Tasks

Begin only after review and approval of the [proposal](proposal.md). Groups 2, 3
and 5 need a running local Supabase.

## 1. Prerequisites

- [ ] 1.1 Confirm on an up-to-date main that NZR-16 is implemented, and stop if
  it is not. Verify that `lib/backend/supabase/server.ts`,
  `supabase/migrations/`, `pnpm db:types` and `pnpm test:db` exist and that
  `pnpm test:db` exits zero. If names or behavior differ from the
  [design](design.md), update the artifacts before writing code.

## 2. Table, values and access rules

- [ ] 2.1 Create the migration `create_industries` with
  `pnpm supabase migration new`: the enum, the table with named constraints, the
  unique indexes, row level security, the privileges and the read policy
  (decisions 1 to 5, 7 and 8). Insert the four industries with the values from
  the [spec](specs/industry-profile/spec.md) (decision 6). Use these sources:
  - Care service: "Tour times and work days: product owner, 2026-12-29. Other
    values: nezra-proto industry-presets.json 0.1.0, PLACEHOLDER - verify"
  - All others: "nezra-proto industry-presets.json 0.1.0, PLACEHOLDER - verify"

  Verify that `pnpm supabase db reset` applies it, and that `pnpm db:types` adds
  `industries` and the four vehicle classes to the committed types.
- [ ] 2.2 Add `lib/backend/industries.db.test.ts` and extend the global setup
  with the local secret key (decision 13). Verify that `pnpm test:db` passes
  with these cases:
  - A client that is not signed in reads exactly the four industries with all
    values from the spec, in order and with different IDs. A new client reads
    the same IDs again.
  - The same client gets the error code 42501 for insert, update and delete, and
    the industries are unchanged afterwards. The same holds for a signed-in
    client.
  - As an admin, each invalid value, conflicting tour and duplicate name from
    the spec is rejected, and so is a new ID. A second tour from 22:00 to 02:00
    is accepted. A new name keeps the ID.
- [ ] 2.3 Prove that the access tests can fail: on the local database only,
  grant `anon` all privileges on `industries` and disable row level security.
  Confirm that the visitor tests fail, then run `pnpm supabase db reset` and
  confirm that `pnpm test:db` passes again.

## 3. Start page

- [ ] 3.1 Add `listIndustries()` in `lib/backend/industries.ts` (decision 9).
  Test it in `pnpm test`, without a backend: it returns `null` and logs the
  cause when a variable is missing, when the URL points at a closed local port,
  and, within 10 seconds, when a local test server never answers. Test in
  `pnpm test:db` that it returns the four industries in order. Verify that both
  commands pass and that no log contains the key.
- [ ] 3.2 Let `app/page.tsx` and `app/start-view.tsx` use `listIndustries()`,
  and delete `app/industry-form.tsx`, `app/actions.ts` and their tests (decision
  12). Change the `StartView` tests: English names in order and without IDs; "No
  industries available yet." for an empty list; the message from the spec for
  `null`, with heading and explanation still shown; no "Industry name" field and
  no "Add industry" button. Verify that `pnpm lint`, `pnpm typecheck` and
  `pnpm test` pass and that the search below finds nothing.

  ```sh
  git grep -nE 'db/database|lib/industry"|createIndustry|IndustryForm' -- app
  ```

## 4. Documentation

- [ ] 4.1 Update `docs/mvp-scope.md`: `industries` holds one or two typical
  tours per day; the tour input (NZR-20) has start and end for one or two tours;
  remove the sentence that industries stay in SQLite and any visitor can add
  one. Verify that nothing else in the scope changes and that `pnpm lint:md`
  passes.
- [ ] 4.2 Extend `README.md`: the start page needs Supabase to show industries,
  and says so when it is missing; an admin maintains industries in the
  dashboard's table editor, with the format of `work_days` (such as
  `{1,2,3,4,5}`), 5-minute times, the optional second tour, and a source for
  every value. Leave the "Local data" section to NZR-15. Verify the steps by
  adding and deleting an industry in the local Studio, and that `pnpm lint:md`
  passes.

## 5. Completion gate

- [ ] 5.1 In a fresh clone, follow the README. `pnpm lint`, `pnpm typecheck` and
  `pnpm test` exit zero without a backend, and `/` responds with HTTP 200 and
  the message that the industries could not be loaded. With the local Supabase,
  `pnpm test:db` exits zero and `/` lists "Care service", "Bakery", "Butcher"
  and "Craft trades". Rename "Bakery" in the local Studio, reload and see the
  new name, then rename it back. Confirm that `git status --short` is empty and
  that `openspec validate store-industry-presets --strict` passes.

## Workflow follow-up

- After the merge, the project owner runs `pnpm supabase db push --remote`,
  opens the app with the hosted values and checks that it lists the four
  industries.
- Archive the change only after the implementation pull request is reviewed and
  merged. In the same step, rewrite the Purpose of
  `openspec/specs/industry-profile/spec.md`, which a delta cannot change:
  industries with typical values that fill the Quick Check, readable by everyone
  and changed only by an admin.
- Then NZR-15 can start. NZR-17, NZR-19 and NZR-20 take the second tour into
  account.
