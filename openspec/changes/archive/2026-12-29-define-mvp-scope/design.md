# Design

## Context

See the [proposal](proposal.md) for the motivation. Three constraints shape the
document:

- The prototype documents live in `nezra-proto`, a private repository, while
  `nezra-web` is public. Many readers of the scope cannot open them.
- `AGENTS.md` is a map: it points at decisions and does not contain them.
- The app today stores industries in SQLite, and any visitor can add one. The
  MVP replaces both, in later issues.

## Goals / Non-Goals

**Goals:** Someone planning a Quick Check slice can tell from one page what
belongs to the MVP and which rules apply.

**Non-Goals:** Formulas, test cases, wording and layout. The OpenSpec change of
each slice specifies those.

## Decisions

1. **One file, `docs/mvp-scope.md`.** The scope spans all Quick Check
   capabilities and describes intent, while `openspec/specs/` describes behavior
   that exists. A spec would claim behavior that is not built, and a section in
   `AGENTS.md` would break its role as a map.
2. **The scope states facts only.** It names the value or rule that applies,
   without discussing other sources. A reader needs the rule, not its history.
3. **The scope links the latest prototype files.** The links point to `main` in
   `nezra-proto`, so readers always see the current version. The scope states
   every decided value itself, takes precedence over these files, and says that
   they are private.
4. **German and English from the start.** German is the default because the
   target audience is German; English is for presentations. Building both now
   avoids retrofitting translations into every component. Names of industries
   and vehicle classes are data, so they are stored in both languages. Stored
   reasons are codes, so a saved check can be shown in either language.
5. **Each scope item names its Linear issue.** The issue holds progress, so the
   scope has no status column that would go stale.
6. **OpenSpec hands out the pointer.** OpenSpec does not know files in `docs/`,
   but it returns `context` from `openspec/config.yaml` whenever a change is
   created or worked on. One line there names the scope, so planning does not
   depend on someone following the link in `AGENTS.md`. Moving the file into
   `openspec/` would put it next to the specs, but OpenSpec would not hand it
   out there either.
7. **Markdown wraps at 80 characters, with no markdownlint rule disabled.** The
   rule stands in `AGENTS.md` for all documents and in the OpenSpec `context`
   for generated artifacts. Rows of a table cannot wrap, so the scope uses
   lists. Archived changes keep their format, because they are a record.

## Risks / Trade-offs

- [The scope and later specs drift apart] → A change that departs from the scope
  updates `docs/mvp-scope.md` in the same slice. The document says so.
- [The prototype files change after this review] → The scope takes precedence,
  so a later edit there does not change a rule stated here.
- [The scope names Supabase while `AGENTS.md` still requires SQLite] → The scope
  states that SQLite stays until its issues are done. NZR-16 sets up Supabase
  and changes the rule; NZR-15 removes SQLite afterwards.
