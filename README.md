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

## Project docs

- [AGENTS.md](AGENTS.md): how we work, the stack and the product
- [openspec/](openspec/): specs and changes
