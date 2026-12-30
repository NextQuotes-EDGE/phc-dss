# PHC DSS

Primary Healthcare Decision Support System — a Next.js 16 application that suggests
diagnoses from a clinician-authored knowledge base using a deterministic weighted rule
engine. No LLM, no external services, no internet requirement.

## Moving it to another computer

```sh
npm install
npm run build
npm run build:portable
```

Then copy `dist/phc-dss-portable` to the target machine and double-click **`START.bat`**.

That folder is self-contained: it bundles its own Node runtime and a standalone
production build, so **nothing needs to be installed and no internet connection is
required** (Windows x64). It is about 121 MB.

The database is a single file, `.data/phc-dss-portable\.data\phc-dss.sqlite`, created and
seeded with the demo dataset on first run. It is created by Node's built-in `node:sqlite`
— there is no database server to install and no credentials to configure.

### Sign in

Any seeded account works, password `demo-pass`:

- `admin@phc.local` (ADMIN)
- `dr.ekpenyong@phc.local` (DOCTOR)

### Stopping and moving the records

Click the console window and press `Ctrl+C`. Stopping cleanly is what folds recent changes
into the single database file, so **always stop the app before copying the folder**.

To move records, stop the app, copy the whole folder, and start it again on the other
machine. Keep one copy per machine — do not run two copies against the same `.data`
folder at once.

To pick a different port:

```bat
set PHC_DSS_PORT=3001
START.bat
```

## Developing here

```sh
npm install
npm run dev        # http://localhost:3000
npm run build      # production build (webpack; required for a valid standalone)
npm start          # serve the production build
npm run lint
npm run reseed     # wipe and reload the demo dataset
```

`npm run build` is pinned to webpack. A Turbopack build produces a standalone
folder that looks complete but fails on any machine without Node installed —
see the note in `docs/deploy.md`.

Your working database is `.data/phc-dss.sqlite` in the project root. Set
`PHC_DSS_DB_PATH` to relocate it.

## How it works

- `lib/diagnosis/engine.ts` — weighted rule engine, no model inference
- `lib/db/` — schema, seed data, and repositories over `node:sqlite`
- `docs/how-dss-advises.md` — how suggestions are scored, with a worked example
- `docs/deploy.md` — hosting, database behaviour, and threat model
