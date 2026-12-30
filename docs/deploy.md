# Running and deploying PHC DSS

PHC DSS is a Next.js 16 app with an embedded SQLite database provided by Node itself
(`node:sqlite`). There is no database server to install, no connection string, and no
credentials to manage.

## Two ways to run it

### 1. Portable folder (no installation at all)

`npm run build:portable` produces `dist/phc-dss-portable` — roughly 148 MB / 2,300 files,
including a private copy of the Node runtime. Copy that folder to a Windows x64 machine
and double-click `START.bat`. It needs no internet connection and nothing pre-installed.

The bundle is a production build using Next's `output: "standalone"`, so it contains only
the modules the server actually loads at runtime. Tailwind, ESLint and TypeScript are
build-time tools and are not shipped.

> **Build with webpack, not Turbopack.** `npm run build` is pinned to `next build --webpack`
> on purpose. A Turbopack build emits a standalone folder that looks complete but omits
> part of the compiled Next.js server runtime. It appears to work when launched from inside
> the project, because the real `node_modules` one directory up quietly supplies the missing
> pieces, and it then fails with `MODULE_NOT_FOUND` on any machine that does not already
> have Node installed. `build:portable` refuses to package a standalone build that is
> missing `node_modules/next`, so this cannot slip through unnoticed.

Inside the bundle:

| Path | What it is |
| --- | --- |
| `START.bat` | Entry point. Starts the server and opens the browser. |
| `runtime/node.exe` | Private Node runtime (v26, Windows x64). |
| `server.js` | The standalone Next.js server. |
| `node_modules/` | Runtime dependencies, traced by the standalone build. |
| `.data/` | The patient database. Created and seeded on first run. |
| `HOW-TO-RUN.txt` | Non-technical instructions for whoever receives the folder. |

### 2. Normal Node hosting

If the target machine already has Node, the ordinary workflow applies:

```sh
npm install
npm run build
npm start
```

`npm run dev` gives hot reloading for development.

## Database

The database lives at `.data/phc-dss.sqlite` relative to the working directory. The
directory is created automatically, and the schema and demo dataset are applied on first
access — the app is usable immediately with no setup step.

`.data/` is git-ignored, so patient records and the seeded knowledge base are never
committed.

To keep records on a different volume, point `PHC_DSS_DB_PATH` at an absolute path:

```sh
PHC_DSS_DB_PATH=/var/lib/phc-dss/phc-dss.sqlite npm start
```

`npm run reseed` respects the same variable, so it can rebuild the demo dataset in place.

### Schema and seeding

There is no migration framework. The schema is a single `SCHEMA_SQL` string
(`lib/db/schema.ts`) applied idempotently inside a transaction, alongside the seed data,
the first time the process runs a query. Adding a column therefore means editing the
`CREATE TABLE` statement; a column that needs a backfill or a rename is not expressible
with the current mechanism.

Foreign keys are enforced (`PRAGMA foreign_keys = ON`) and the write-ahead log is enabled
(`PRAGMA journal_mode = WAL`).

### Copying records between machines

**Stop the application before copying.** On a clean shutdown the write-ahead log is
checkpointed into the single `.sqlite` file and the `-wal`/`-shm` sidecars disappear, so
the folder contains one self-contained file.

A hard kill is safe for the data — SQLite replays the log on the next open, and the
records are never lost — but it leaves the recent changes in `phc-dss.sqlite-wal`. Copying
only `phc-dss.sqlite` in that state copies an older snapshot. Copying the whole `.data`
folder always works.

Keep one copy of the folder per machine. Two instances writing the same `.data` folder
concurrently is not supported and can corrupt records.

## Threat model

- Server-side source, the clinical knowledge base, and the database never leave the
  machine. Browsers receive only compiled, minified client bundles, and production builds
  emit no source maps (`productionBrowserSourceMaps: false`).
- Client-side JavaScript can always be inspected in a browser. That is inherent to the
  web: minification is an inconvenience, not a boundary. Nothing sensitive belongs in
  client code, and there are no database credentials to leak because there is no server
  to authenticate against.
- Whoever holds the folder holds the patient records. The database is not encrypted, so
  use filesystem permissions and keep the folder out of shared or cloud-synced locations
  where untrusted users can read it.
- Session cookies are `httpOnly` and `sameSite=lax`, and are marked `secure` only when
  deployed behind HTTPS. Serving the portable folder over plain HTTP on an untrusted
  network exposes sessions to interception; use HTTPS if the machine is networked beyond
  a single trusted local.
- Deploy from a tag or branch you control. Do not allow in-place edits on the running
  machine, so the bundle always matches a reviewed commit.
