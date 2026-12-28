# Design

## Context

See [proposal.md](proposal.md) for the motivation and prerequisites.

This plan was written before NZR-16 and NZR-18 were implemented. On main at that time, SQLite reached these places:

| Place | SQLite part |
| --- | --- |
| `lib/db/database.ts`, `lib/db/migrations.ts` | Connection, path, migrations |
| `lib/industry.ts` | Queries, plus name validation and the case-folding key |
| `app/page.tsx` | Reads the industries through `getDatabase()` |
| `app/actions.ts`, `app/industry-form.tsx` | The form that adds an industry |
| `app/start-view.tsx` | Renders the form, imports the `Industry` type |
| `package.json`, `pnpm-lock.yaml` | `better-sqlite3`, `@types/better-sqlite3` |
| `pnpm-workspace.yaml` | Only content is `allowBuilds: better-sqlite3` |
| `.gitignore` | The `# local database` block |
| `AGENTS.md` | "Persist with SQLite on disk", which NZR-16 replaces |

The README did not mention SQLite yet. [Pull request 13](https://github.com/leutloff/nezra-web/pull/13) for NZR-10 was open and adds a "Local data" section that does.

## Goals / Non-Goals

**Goals:** No trace of SQLite in the code, dependencies, settings, specs or current docs, delivered as one slice.

**Non-Goals:** A replacement for anything removed. If something still needs SQLite, NZR-18 is not finished and this change waits.

## Decisions

1. **Check the prerequisites first and stop if they fail.** The first task confirms that the app no longer reads SQLite and that the `industry-profile` spec no longer lets a visitor add an industry. Removing SQLite earlier would leave the start page without data. Adding a temporary stub instead would be code that the next change deletes.
2. **Leave `industry-profile` to NZR-18.** NZR-12 assigns that spec to NZR-18 and `local-storage` to this change. A second delta for the same requirements would fail on archive when NZR-18 has already removed them. The form's code is different: NZR-15 lists it, so this change deletes whatever NZR-18 left of it.
3. **Delete by dependency, not by the table above.** NZR-18 will have changed some of these files. Whatever only SQLite or the visitor form uses goes, including the name validation and `industryNameKey`. Whatever the Supabase code imports stays, such as an `Industry` type. A search and the type checker decide, not this list.
4. **Retire the spec with `retire_capabilities: true`.** The delta removes every requirement of `local-storage`. A trial archive with OpenSpec 2.4.2 aborts in that case unless `.openspec.yaml` sets this flag. With the flag, the archive deletes `openspec/specs/local-storage/spec.md`, and `openspec validate --all --strict` passes afterwards.
5. **Delete `pnpm-workspace.yaml` if nothing else is in it.** Its only entry allows the `better-sqlite3` build. A trial without the file installed cleanly with `--frozen-lockfile`, both in a fresh clone and in a git worktree below a checkout that still has the file. If NZR-16 has added an entry, only the `better-sqlite3` line goes.
6. **Let pnpm edit the lockfile.** `pnpm remove better-sqlite3 @types/better-sqlite3` changed only `package.json` and `pnpm-lock.yaml` in the trial and upgraded nothing.
7. **Remove the README's local data section, do not rewrite it.** NZR-16 already adds the Supabase setup. If `document-local-setup` is still open, its artifacts are updated in the same slice, as NZR-12 asks, so that it cannot bring the SQLite section back.
8. **Keep one test that the form is gone.** The start page test that expects the "Industry name" field and the "Add industry" button is turned around to expect neither, if NZR-18 has not already done so. Removed requirements have no scenarios, so no other new test is needed.

## Risks / Trade-offs

- [NZR-18 is implemented differently than its issue describes] → The first task compares the real state with this plan. Differences that change the scope go into the artifacts before any code is deleted.
- [Pull request 13 merges after this change and brings the SQLite section back] → The first task requires that it is merged or closed.
- [Git shows an old `data/` folder as untracked, and someone commits it] → The pull request description tells developers to delete the folder. It holds only test data.
- [A SQLite mention is missed] → The completion gate searches all tracked files except the archive and this change, ignoring case.

## Migration Plan

Merge after NZR-14 and NZR-18. Each developer then runs `pnpm install --frozen-lockfile`, deletes `data/` and unsets `NEZRA_DB_PATH`. To roll back, revert the commit. A `data/nezra.sqlite` that was not deleted works again.
