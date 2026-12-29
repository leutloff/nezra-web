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

## OpenSpec

Every change is planned in [openspec/](openspec/) first. `pnpm install` also
installs the OpenSpec CLI. List the open changes and check all changes and
specs:

```sh
pnpm exec openspec list
pnpm exec openspec validate --all --strict
```

## Local data

The app stores its data in a SQLite database at `data/nezra.sqlite` in the
repository root. It creates the folder and the file on first use, and git
ignores the database files.

To keep the database somewhere else, set `NEZRA_DB_PATH`:

```sh
export NEZRA_DB_PATH=/path/to/nezra.sqlite
pnpm dev
```

To start over with an empty database, stop the app and delete the database with
its journal files:

```sh
rm -f "${NEZRA_DB_PATH:-data/nezra.sqlite}" \
  "${NEZRA_DB_PATH:-data/nezra.sqlite}-wal" \
  "${NEZRA_DB_PATH:-data/nezra.sqlite}-shm"
```

## Supabase

New shared data goes to [Supabase](https://supabase.com/docs). You only need
this section to work on the backend, which means `lib/backend/` or `supabase/`.
The start page and the quality checks above work without it.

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

Open <http://localhost:3000/api/health>. It shows `{"status":"ok"}` when the app
reaches the database. Otherwise it shows `{"status":"error"}`, and the terminal
that runs `pnpm dev` states the cause.

Run the database tests. They always use the local stack, whatever `.env.local`
says:

```sh
pnpm test:db
```

After changing the schema with a new migration, update the generated types with
`pnpm db:types`. If the local database does not match your branch, rebuild it;
this deletes its data:

```sh
pnpm supabase db reset
```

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

Then put the project's URL and publishable key into `.env.local`. The dashboard
shows both under "Connect", and the key also in the project settings under "API
Keys".

- Never put a secret key (`sb_secret_...`) into a `NEXT_PUBLIC_` variable:
  Next.js puts these variables into the browser code.
- Never run `pnpm supabase db reset --remote`: it deletes the hosted data.
- Change the schema only with migrations, not in the dashboard.

## Project docs

- [AGENTS.md](AGENTS.md): how we work, the stack and the product
- [openspec/](openspec/): specs and changes
