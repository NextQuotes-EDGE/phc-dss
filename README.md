# PHC DSS

Primary Healthcare Decision Support System — a demo side project made by
[NextQuotesEdge](https://nextquotesedge.vercel.app/).

**Live demo:** [https://phc-dss.vercel.app/](https://phc-dss.vercel.app/) — try it
with mock data and no database setup.

A self-contained Next.js application that suggests differential diagnoses from a
clinician-authored knowledge base using a deterministic weighted rule engine.
No LLM, no external services, no internet requirement. It runs locally against a
single SQLite file seeded with sample data, or entirely in memory in mock-data
mode.

> **Demo only.** All patients, encounters, rules, and suggestions are sample
> data. This is not a certified medical device and is **not for clinical use**.

## What it does

- **Six-step consultation wizard** — pick or register a patient, record vitals,
  select symptoms (with severity, duration, and notes), capture medical history,
  review live rule matches and red flags, then confirm and save the encounter.
- **Ranked differential diagnosis** — top-3 suggestions with supporting and
  missing signs so every score is explainable, plus red-flag warnings and
  management guidance.
- **Dashboard & analytics** — KPIs, 8-week activity trends, waiting times,
  staff workload, and an appointment schedule.
- **Patient records & history** — patient roster, encounter history, and an
  audit log of account and record activity.
- **Demo evaluation** — 10 benchmark cases comparing manual vs DSS accuracy,
  top-3 coverage, and time saved, with PDF/CSV/BIB exports.
- **Usability survey & admin area** — 6-item Likert survey, aggregated admin
  report, and read-only knowledge-base views (diseases, symptoms, rules,
  treatments) plus user management.

All roles can use the core clinical views. The provider always makes the final
call: the system suggests, it never decides alone.

## How the DSS advises

`lib/diagnosis/engine.ts` is fully deterministic — identical input and rules
produce identical output:

1. For each active disease, sum the weights of the patient's matched symptoms
   and divide by the sum of all rule weights for that disease to get a
   `matchScore` (0–100%).
2. Keep scores above the minimum threshold (default 30%) and return the top 3
   as rank #1 suggestion, #2 alternative, and #3 consideration.
3. Return the matched (`+weight pts`) and missing signs behind each score.
4. Run `detectRedFlags` in parallel over symptom-based rules (including
   "present X but absent Y") and vitals thresholds, ordered by severity.

Scores are **rule-based match scores, not calibrated medical probabilities**.
`lib/diagnosis/ml.ts` also provides an optional offline TF-IDF cosine rerank
over the same rule sets as advisory text-retrieval similarity, not a trained
model. See [docs/how-dss-advises.md](docs/how-dss-advises.md) for the formula
and a worked example.

Seeded knowledge base: 12 symptoms, 4 diseases (malaria, typhoid, influenza,
diarrhea), 28 weighted rules, 3 red flags, and 4 management guidance entries.
The demo dataset has 100 synthetic patient records, 24 consultations, 10
evaluation cases, 4 survey responses, and 8 appointments.

## Demo sign in

One-click demo accounts are available on `/login`; all seeded accounts use the
password `demo-pass` (scrypt-hashed in the database):

| Email | Role | Notes |
|---|---|---|
| `demo@phc.local` | DOCTOR | Mock-data user — no database file needed |
| `admin@phc.local` | ADMIN | Full admin access |
| `dr.ekpenyong@phc.local` | DOCTOR | Clinical workflow |
| `dr.imaobong@phc.local` | DOCTOR | Clinical workflow |

Password reset is local-only: `POST /api/auth/forgot-password` returns a
`resetUrl` in the response because there is no email delivery in this offline
demo.

## Mock-data mode (no database required)

Click **"Explore with mock data (no database)"** on the login screen to sign in
as `demo@phc.local` via `POST /api/auth/demo`. This switches the server process
to an in-memory SQLite database seeded with the same sample dataset — no
database file, writable folder, or setup is needed, which is how
[https://phc-dss.vercel.app/](https://phc-dss.vercel.app/) serves visitors.

Mock mode also activates automatically when:

- `PHC_DSS_MOCK=1` is set,
- the app runs on Vercel without `PHC_DSS_DB_PATH`, or
- the configured database file cannot be opened (for example, a read-only
  filesystem).

Data lives in process memory and **resets when the server restarts** (and on
serverless hosting may differ between function instances). Use the local file
database when you want changes to persist.

## Stack

| Area | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript 5 (strict) |
| Styling | Tailwind CSS v4 with custom tokens in `app/globals.css`, `lucide-react`, `framer-motion`, `recharts` |
| Database | Node's built-in `node:sqlite` (`DatabaseSync`), WAL mode, foreign keys on — no DB server or credentials |
| Validation | Zod 4, ESLint 9 (`eslint-config-next`) |
| PDF | Dependency-free PDF 1.4 writer in `lib/pdf.ts` (Helvetica) |
| Distribution | `output: "standalone"`, webpack-pinned build, optional portable Windows x64 bundle |

## Project layout

```text
app/page.tsx                  Public demo landing page
app/login                     Sign-in with one-click demo accounts
app/(app)/(protected)/        Authenticated workspace (dashboard, consultations,
                              diagnosis, patients, history, evaluation, survey, admin)
app/api/                      ~20 REST route handlers (auth, records, reports)
components/                   Feature and UI components
lib/db/                       Schema, seed data, connection, repositories
lib/diagnosis/                Weighted rule engine + offline TF-IDF rerank
lib/*-report-pdf.ts           Diagnosis, demo evaluation, survey, and manual PDFs
scripts/                      Portable bundle builder and database reseed
docs/                         Scoring walkthrough, deployment, user manual
```

## Moving it to another computer

```sh
npm install
npm run build
npm run build:portable
```

Then copy `dist/phc-dss-portable` to the target machine and double-click
**`START.bat`**.

That folder is self-contained: it bundles its own Node runtime and a standalone
production build, so **nothing needs to be installed and no internet connection
is required** (Windows x64). It is about 121 MB.

The database is a single file, `.data/phc-dss-portable\.data\phc-dss.sqlite`,
created and seeded with the demo dataset on first run. It is created by Node's
built-in `node:sqlite` — there is no database server to install and no
credentials to configure.

### Stopping and moving the records

Click the console window and press `Ctrl+C`. Stopping cleanly is what folds
recent changes into the single database file, so **always stop the app before
copying the folder**.

To move records, stop the app, copy the whole folder, and start it again on the
other machine. Keep one copy per machine — do not run two copies against the
same `.data` folder at once.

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

## Security notes

- Sessions use an `httpOnly`, `sameSite=lax` cookie with scrypt password
  verification; `secure` is enabled automatically on HTTPS requests.
- The SQLite file is unencrypted and never leaves the machine. Filesystem
  permissions on the folder are the protection — avoid serving over HTTP on
  untrusted networks.
- Demo credentials are public by design; do not put real patient data in this
  demo. See `docs/deploy.md` for the full threat model.

## Known limitations

- Knowledge-base admin pages are read-only; there are no write APIs for
  diseases, symptoms, rules, or guidance.
- Final diagnosis confirmation in the UI shows a local confirmation banner; it
  does not yet persist `finalDiagnosis` or update encounter status on the server.
- There are no automated tests; verification is via lint, build, and manual use.

## Documentation

- [docs/how-dss-advises.md](docs/how-dss-advises.md) — scoring formula and worked example
- [docs/deploy.md](docs/deploy.md) — hosting, database behaviour, and threat model
- `docs/phc-dss-user-manual.docx` and `/api/reports/manual` — user manual
- `PROJECT_SUMMARY.md` — detailed technical summary of the implementation

Made by [NextQuotesEdge](https://nextquotesedge.vercel.app/).


## License

Copyright (c) 2026 NEXTQUOTES EDGE LTD. All rights reserved. See [LICENSE](LICENSE).
