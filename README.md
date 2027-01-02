# Nezra - Wise Guide to Fleet Charging - web app

Nezra helps owners of small vehicle fleets plan electric vehicle charging and
make a sound investment. This repository holds the local web app.

## Prerequisites

- [git](https://git-scm.com/downloads)
- [pnpm](https://pnpm.io/installation)

You do not need to install a specific Node version. The repository pins pnpm
12.30.1 and Node 24.24.0 in `package.json`; pnpm switches to that pnpm version
and downloads that Node version itself.

## Install

```sh
git clone https://github.com/leutloff/nezra-web.git
cd nezra-web
pnpm install --frozen-lockfile
```

To check your setup, compare the versions with the ones above:

```sh
pnpm --version
pnpm exec node --version
```

## Run

```sh
pnpm dev
```

Open <http://localhost:3000>. If that port is taken, use the address that
`pnpm dev` prints. Stop the app with Ctrl+C.

## Quality checks

```sh
pnpm lint
pnpm typecheck
pnpm test
```

A slice is done when all three pass. `pnpm lint` checks the code and all
Markdown files; `pnpm lint:md` checks only the Markdown. Lines wrap at 80
characters.

GitHub runs these checks for every pull request, together with `pnpm build`, the
database tests and the end-to-end test from the section
[Local stack](#local-stack). The workflow is
[ci.yml](.github/workflows/ci.yml). It uses its own local Supabase and never the
hosted project.

## Interface

### Add a text

Every text a visitor sees exists in German and English:

1. Add the text to `lib/i18n/de.ts`.
2. Add it under the same key to `lib/i18n/en.ts`. Until you do, `pnpm typecheck`
   fails and names the missing key.
3. Read it in a client component inside the `LanguageProvider`:
   `const { t } = useLanguage();`, then for example `t.header.title`.

### Add a component

Styled components come from [shadcn/ui](https://ui.shadcn.com/docs/components).
Add one by its name, for example `input`:

```sh
pnpm dlx shadcn@4.24.1 add input
```

The command writes the component to `components/ui/`, where it belongs to this
repository. Check with `git diff` that it did not change the colors or fonts in
`app/globals.css`, and run the quality checks.

## OpenSpec

Every change is planned in [openspec/](openspec/) first. `pnpm install` also
installs the OpenSpec CLI. List the open changes and check all changes and
specs:

```sh
pnpm exec openspec list
pnpm exec openspec validate --all --strict
```

## Supabase

Shared data such as the industries is stored in
[Supabase](https://supabase.com/docs). The start page needs it to offer the
industries, which fill the form with typical values. The result beside the form,
GO or NO-GO, is calculated in the browser. Without Supabase, the page still
opens, says that the industries could not be loaded and shows an empty form
without a result until all inputs are filled in; the terminal that runs
`pnpm dev` states the cause. A changed check is saved in Supabase too and
restored when the page opens again. The quality checks above work without it.

### Local stack

Install a Docker-compatible container runtime, for example
[Docker](https://docs.docker.com/get-started/get-docker/), and start it. Then
start Supabase on your machine; the first start downloads the images:

```sh
pnpm supabase start
```

This also applies the migrations in `supabase/migrations/` to a new database.
`.env.example` holds the settings for the local stack. Copy it and run the app:

```sh
cp .env.example .env.local
pnpm dev
```

Open <http://localhost:3000>. It offers the four industries that the migrations
add, and the first one fills the form and shows its result.

To check only the connection, open <http://localhost:3000/api/health>. It shows
`{"status":"ok"}` when the app reaches the database. Otherwise it shows
`{"status":"error"}`, and the terminal that runs `pnpm dev` states the cause.

Run the database tests. They always use the local stack, whatever `.env.local`
says:

```sh
pnpm test:db
```

Run the end-to-end test. It builds the app, opens it in Chromium and saves,
restores and deletes a check. Like the database tests, it always uses the local
stack:

```sh
pnpm test:e2e
```

Before the first run, install Chromium for it once:

```sh
pnpm exec playwright install chromium
```

After changing the schema with a new migration, update the generated types with
`pnpm db:types`. If the local database does not match your branch, rebuild it;
this deletes its data:

```sh
pnpm supabase db reset
```

A change in `supabase/config.jsonc` takes effect after you stop the stack and
start it again.

Stop the stack when you are done. Its data is kept for the next start:

```sh
pnpm supabase stop
```

### Hosted project

To use a hosted project instead, create it in the
[Supabase dashboard](https://supabase.com/dashboard). Choose the specific region
`eu-central-1` (Frankfurt), not the general "Europe" option, which may place
data outside the EU. The region cannot be changed later.

Sign in, select the project and apply the migrations to it:

```sh
pnpm supabase login
pnpm supabase link
pnpm supabase db push --remote
```

Leave anonymous sign-ins off until it is legally confirmed that Nezra may save
checks: in the project's
[sign-in settings](https://supabase.com/dashboard/project/_/auth/providers),
"Allow anonymous sign-ins" must be off. Until then, the app calculates but says
that it does not save. After the confirmation, turn the setting on: quick checks
need it to tell visitors apart without registration. The setting in
`supabase/config.jsonc` only applies to the local stack.

Then put the project's URL and publishable key into `.env.local`. The dashboard
shows both under "Connect", and the key also in the project settings under "API
Keys".

- Never put a secret key (`sb_secret_...`) into a `NEXT_PUBLIC_` variable:
  Next.js puts these variables into the browser code.
- Never run `pnpm supabase db reset --remote`: it deletes the hosted data.
- Change the schema only with migrations, not in the dashboard.

### Maintain industries

Visitors can only read the industries. An admin, which is anyone with access to
the Supabase project, changes them in the dashboard: open the "Table Editor" and
select the table `industries`. For the local stack, open
<http://127.0.0.1:54323> instead. The start page shows a change after a reload.

Leave `id` empty; the database assigns it. The database rejects a row that
breaks one of these rules, and the error names the rule:

- `name_de`, `name_en`: 1 to 100 characters without surrounding spaces. No other
  industry has the same name; upper and lower case do not matter.
- `tour_start`, `tour_end`: times in 5-minute steps, such as `06:00` and
  `14:30`. They differ. A tour may cross midnight.
- `second_tour_start`, `second_tour_end`: an optional second tour. Fill in both
  or leave both empty (`NULL`). There is a break before and after the first
  tour.
- `km_per_day`: 1 to 1000 whole kilometers per vehicle, both tours together.
- `work_days`: the days of the week in square brackets, from 1 for Monday to 7
  for Sunday. `[1,2,3,4,5]` means Monday to Friday.
- `vehicle_count`: 1 to 50.
- `vehicle_class`: one of the listed classes. A new class needs a migration.
- `source`: where the values come from. Name a source for every value.

## Project docs

- [AGENTS.md](AGENTS.md): how we work, the stack and the product
- [openspec/](openspec/): specs and changes
