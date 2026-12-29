# Design

## Context

See [proposal.md](proposal.md) for the motivation and prerequisites.

This plan was written before NZR-16 and NZR-18 were implemented. At that time,
SQLite reached these places on main:

- `lib/db/database.ts` and `lib/db/migrations.ts`: connection, path, migrations
- `lib/industry.ts`: queries, name validation and the case-folding key
- `app/page.tsx`: reads the industries through `getDatabase()`
- `app/actions.ts` and `app/industry-form.tsx`: the form that adds an industry
- `app/start-view.tsx`: renders the form and imports the `Industry` type
- `package.json` and `pnpm-lock.yaml`: `better-sqlite3` and its types
- `pnpm-workspace.yaml`: its only content allows the `better-sqlite3` build
- `.gitignore`: the `# local database` block
- `README.md`: the "Local data" section
- `docs/mvp-scope.md`: one sentence on today's state and two backend items
- `AGENTS.md`: "Persist with SQLite on disk", which NZR-16 replaces

## Goals / Non-Goals

**Goals:** No trace of SQLite in the code, dependencies, settings, specs or
current docs, delivered as one slice.

**Non-Goals:** A replacement for anything removed. If something still needs
SQLite, NZR-18 is not finished and this change waits.

## Decisions

1. **Check the prerequisites first and stop if they fail.** The first task
   confirms that the app no longer reads SQLite and that the `industry-profile`
   spec no longer lets a visitor add an industry. Removing SQLite earlier would
   leave the start page without data. Adding a temporary stub instead would be
   code that the next change deletes.
2. **Leave `industry-profile` to NZR-18.** NZR-12 assigns that spec to NZR-18
   and `local-storage` to this change. A second delta for the same requirements
   would fail on archive when NZR-18 has already removed them. The form's code
   is different: NZR-15 lists it, so this change deletes whatever NZR-18 left of
   it.
3. **Delete by dependency, not by the list above.** NZR-18 will have changed
   some of these files. Whatever only SQLite or the visitor form uses goes,
   including the name validation and `industryNameKey`. Whatever the Supabase
   code imports stays, such as an `Industry` type. A search and the type checker
   decide, not the list.
4. **Retire the spec with `retire_capabilities: true`.** The delta removes every
   requirement of `local-storage`. A trial archive with OpenSpec 2.4.2 aborts in
   that case unless `.openspec.yaml` sets this flag. With the flag, the archive
   deletes `openspec/specs/local-storage/spec.md`, and
   `openspec validate --all --strict` passes afterwards.
5. **Delete `pnpm-workspace.yaml` if nothing else is in it.** Its only entry
   allows the `better-sqlite3` build. A trial without the file installed cleanly
   with `--frozen-lockfile`, both in a fresh clone and in a git worktree below a
   checkout that still has the file. If NZR-16 has added an entry, only the
   `better-sqlite3` line goes.
6. **Let pnpm edit the lockfile.** In the trial,
   `pnpm remove better-sqlite3 @types/better-sqlite3` changed only
   `package.json` and `pnpm-lock.yaml` and upgraded nothing.
7. **Remove the README's "Local data" section, do not rewrite it.** NZR-16
   already adds the Supabase setup.
8. **Keep `docs/mvp-scope.md` true.** The sentence that industries stay in
   SQLite and any visitor can add one is no longer correct, so it goes. The
   backend item for NZR-16 loses its reference to SQLite, and the item for
   NZR-15 goes because it is done. The scope itself does not change.
9. **Keep one test that the form is gone.** The start page test that expects the
   "Industry name" field and the "Add industry" button is turned around to
   expect neither, if NZR-18 has not already done so. Removed requirements have
   no scenarios, so no other new test is needed.

## Risks / Trade-offs

- [NZR-18 is implemented differently than its issue describes] → The first task
  compares the real state with this plan. Differences that change the scope go
  into the artifacts before any code is deleted.
- [Git shows an old `data/` folder as untracked, and someone commits it] → The
  pull request description tells developers to delete the folder. It holds only
  test data.
- [A SQLite mention is missed] → The completion gate searches all tracked files
  except the archive, this change and the spec it retires, ignoring case. It
  also leaves out the open change `add-quick-check-storage`, whose proposal
  names the SQLite storage only as unaffected. That change owns its text.

## Migration Plan

Merge after NZR-18. Each developer then runs `pnpm install --frozen-lockfile`,
deletes `data/` and unsets `NEZRA_DB_PATH`. To roll back, revert the commit. A
`data/nezra.sqlite` that was not deleted works again.
