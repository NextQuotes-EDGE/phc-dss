# PHC DSS — Full Project Summary

## 1. What it is

**PHC DSS (Primary Healthcare Decision Support System)** is a self-contained Next.js 16 / React 19 / TypeScript web application that helps clinicians at a primary healthcare centre work up a patient's symptoms and receive **ranked differential diagnosis suggestions plus red-flag warnings**. It is a demo side project made by [NextQuotesEdge](https://nextquotesedge.vercel.app/), built as an explainable DSS to explore improving diagnosis accuracy in primary care with sample data. Not for clinical use.

The core design principle: **no LLM, no external services, no internet required**. Every suggestion comes from deterministic arithmetic over a clinician-authored knowledge base stored in a local SQLite file. The licensed provider always makes the final diagnosis.

---

## 2. Stack and structure

| Area | Choice |
|---|---|
| Framework | Next.js 16.3.4 (App Router, server + client components), React 19.2.8, TypeScript 5 (strict) |
| Styling/UI | Tailwind CSS v4, custom design tokens in `app/globals.css`, `lucide-react`, `framer-motion`, `recharts`, `class-variance-authority`, `react-hook-form` + `zod` |
| Database | Node's built-in `node:sqlite` (`DatabaseSync`), WAL mode, foreign keys on, no server/credentials |
| Validation | Zod 4, ESLint 9 (`eslint-config-next`) |
| PDF | Custom dependency-free PDF writer (`lib/pdf.ts`, PDF 1.4, Helvetica) — no PDF library |
| Build/distribution | `output: "standalone"`, webpack-pinned build, portable Windows x64 bundle with bundled `node.exe` |

Top-level layout:
- `app/page.tsx` — public landing page (features, 4-step workflow, demo access and NextQuotesEdge credit)
- `app/login`, `app/forgot-password`, `app/reset-password` — authentication screens
- `app/(app)/` — authenticated shell (`Header`, `SessionGuard`) and `(protected)` routes
- `app/api/` — ~20 REST route handlers (auth, dashboard, consultations, patients, users, appointments, knowledge, evaluation, surveys, reports)
- `components/` — feature components (`consultations`, `diagnosis`, `dashboard`, `admin`, `evaluation`, `survey`, `patients`, `auth`, `layout`, `ui`)
- `lib/db/` — schema, seed data, seeding, connection, repositories, consultation enrichment view
- `lib/diagnosis/` — `engine.ts` (weighted rule engine) and `ml.ts` (offline TF-IDF cosine rerank)
- `lib/*-report-pdf.ts` + `lib/user-manual-pdf.ts` — generated PDF documents
- `scripts/` — `build-portable.mjs` and `reseed.mjs`
- `docs/` — `how-dss-advises.md`, `deploy.md`, `phc-dss-user-manual.docx`
- `types/index.ts` — domain model (roles, patients, consultations, rules, red flags, evaluation, surveys)

---

## 3. How the DSS works

### 3.1 Primary engine (`lib/diagnosis/engine.ts`)
`analyze(knowledge, input, options)` is fully deterministic: identical input + rules → identical output.

1. For each active disease, sum `weight` for the patient's selected symptoms (`rawScore`) and divide by the sum of all rule weights for that disease (`maxScore`): `matchScore = round(rawScore / maxScore * 100)`.
2. Sort descending, keep scores `>= minMatchScore` (default **30**), return top `topN` (default **3**) as rank #1 suggestion, #2 alternative, #3 consideration.
3. Each result includes `supporting` (matched signs with `+weight pts`) and `missing` signs, so the score is fully explainable.
4. `detectRedFlags` runs in parallel over symptom-based flags (including "present X but absent Y" rules) and vitals-based flags (`GTE` / `LTE` thresholds), sorted by severity (`LOW` → `CRITICAL`).

**Worked example from `docs/how-dss-advises.md`:** Fever + Headache + Weakness, temp 40.2 °C → Malaria 61%, Typhoid 50%, Influenza 44%, plus `rf-high-fever` (HIGH / URGENT_REFERRAL) and `rf-fever-no-chills` (LOW / ADVISE). Scores are explicitly labelled **rule-based match scores, not calibrated medical probabilities**.

An optional `severityModifier` exists in the engine API but all multipliers in `SEVERITY_MULTIPLIER` are `1` and callers pass `severityModifier: false`.

### 3.2 Experimental secondary score (`lib/diagnosis/ml.ts`)
`buildMLEngine` + `cosineRerank` implement a dependency-free, client-side **TF-IDF cosine similarity** over the same disease rule sets (diseases = documents, symptoms = terms weighted by rule weights, IDF discounts common symptoms). It reranks diseases and contributes scores/contributions to the UI and PDF report; it is labelled advisory text-retrieval similarity, not a trained ML model or medical probability.

### 3.3 Knowledge base (`lib/db/seed-data.ts`)
- **12 symptoms** across General, Respiratory, Gastrointestinal, Neurological
- **4 diseases**: Malaria, Typhoid, Influenza, Diarrhea — **28 weighted rules** total, marked `CORE` (weight ≥ 15) or `SUPPORTING`
- **3 red flags**: dehydration (diarrhea + vomiting → CRITICAL / URGENT_REFERRAL), very high fever (temp ≥ 40 → HIGH / URGENT_REFERRAL), fever without chills (LOW / ADVISE)
- **4 management guidance entries** (medication, follow-up, advice, hydration) with referral/warning text
- **1 rule version** (`v1.0`), recorded on analyses

---

## 4. Data layer and seeded demo dataset

`lib/db/schema.ts` defines 14 SQLite tables with foreign keys enforced: `facilities`, `users`, `patients`, `symptoms`, `diseases`, `disease_rules`, `red_flags`, `management_guidance`, `rule_versions`, `consultations`, `audit_logs`, `evaluation_cases`, `usability_surveys`, `appointments`. Schema + seed are applied idempotently in one transaction on first query (`ensureReady()` in `lib/db/connection.ts`). SQLite JSON columns store structured fields (`vitals_json`, `symptoms_json`, `symptom_ids`, `vitals_check`, `symptom_names`).

`lib/db/view.ts` enriches every consultation on read by re-running `analyze()` against the current knowledge base, producing `resultTop`, `redFlags`, `resultNote`, and `generatedAt` rather than storing diagnosis results.

Observed row counts in the current `.data/phc-dss.sqlite`:

| Table | Rows | Table | Rows |
|---|---:|---|---:|
| facilities | 1 | consultations | 24 |
| users | 5 | audit_logs | 6 |
| patients | 100 | evaluation_cases | 10 |
| symptoms | 12 | usability_surveys | 4 |
| diseases / disease_rules | 4 / 28 | appointments | 8 |
| red_flags / management_guidance | 3 / 4 | rule_versions | 1 |

Demo setting: **Central PHC Cross River** (Calabar, Cross River State), 1 admin + 4 doctors, 100 synthetic South-South Nigerian patient records, 24 seeded consultations across 4 symptom profiles, 8 appointments seeded relative to "today". All demo accounts use password `demo-pass` (scrypt-hashed in the DB; `admin@phc.local`, `dr.ekpenyong@phc.local`, etc.).

---

## 5. Features and user workflows

**Six-step consultation wizard** (`components/consultations/consultation-wizard.tsx`, ~69 KB):
1. **Patient** — pick from roster or register a new patient (`components/patients/patient-form.tsx`)
2. **Vitals** — temperature, BP, pulse, respiratory rate, weight with automatic abnormal-range highlighting
3. **Symptoms** — searchable/category-filtered selection with severity (Mild/Moderate/Severe), duration, fever pattern, notes
4. **Medical History** — chronic conditions and current medication
5. **Pre-Analysis** — live rule matches, TF-IDF rerank, red flags as symptoms are entered
6. **Review & Rx** — guidance, confirm working diagnosis, save as `REVIEW` or `DRAFT`

**Diagnosis result / registry** (`components/diagnosis/diagnosis-results.tsx`, `app/(app)/(protected)/diagnosis/[id]/page.tsx`): patient banner (blood group, allergies), ranked top-3 with "Matched Positive Clinical Evidence" and "Missing Diagnostic Signs", red-flag banners, experimental ML similarity panel, WHO-style management guidance, and a "Provider's Final Assessment" section with diagnosis dropdown (ICD-11 codes shown), clinical justification notes, and PDF report download.

**Dashboard** (`components/dashboard/dashboard-view.tsx`, ~52 KB): four sub-tabs — Main analytics, Consultation insights, Patient statistics, DSS Engine status — with animated KPI counters, 8-week activity chart, waiting-time widget, staff workload, and a weekly appointment schedule with add-appointment sheet.

**Other modules:**
- `/consultations`, `/patients`, `/history` (recent sessions + audit trail), `/evaluation`, `/survey`, `/admin` (overview + subpages: diseases, symptoms, rules, treatments, users, survey report)
- **Demo evaluation** (`lib/db/repositories/evaluation.ts`, `components/evaluation/evaluation-report.tsx`): 10 benchmark cases with reference diagnosis, manual diagnosis and timings; runs every case through the real engine to compute manual vs DSS accuracy, delta in percentage points, top-3 inclusion, average latency, and per-condition sensitivity. Exports PDF, CSV (`phc-dss-demo-cases.csv`) and a demo reference (`.bib`).
- **Usability survey** (6 Likert items 1–5 + comment) and admin survey report PDF.
- **PDF generation** (`lib/pdf.ts` + 4 builders): diagnosis report, demo evaluation report, usability survey report, user manual — all generated server-side or client-side with a hand-rolled PDF writer using a shared red clinical brand palette and a NextQuotesEdge footer.

**Role model** (`ADMIN`, `DOCTOR`, `NURSE`, `HEALTH_WORKER`): all roles can access core clinical views; `HEALTH_WORKER` is restricted to their own consultations and related patients (`app/api/consultations/route.ts`, `app/api/dashboard/route.ts`, `app/api/consultations/[id]/route.ts`); evaluation, history and clinical reports are limited to `ADMIN`/`DOCTOR`/`NURSE`; user management, survey reports, survey listing and appointment creation are admin/clinical subsets. Admin layout enforces `ADMIN` on the server.

---

## 6. Authentication and security posture

- Login checks active users with scrypt password verification (`lib/password.ts`, constant-time `timingSafeEqual`); cookie is `httpOnly`, `sameSite=lax`, 7-day max age, `secure` only when the request URL is HTTPS (`lib/auth.ts`).
- Password reset: token stored in `users` with 30-minute TTL; **no email delivery** — `POST /api/auth/forgot-password` returns `resetUrl` directly in the JSON response (appropriate for an offline demo).
- Server guard `app/(app)/(protected)/layout.tsx` calls `readSession()` (cookie → DB user lookup) and redirects to `/login`; client `SessionGuard` uses a `localStorage` mirror in `lib/session.ts`.
- `docs/deploy.md` threat model: source, knowledge base and DB never leave the machine; production browser source maps disabled; DB is unencrypted, so filesystem permissions on the folder are the protection; avoid HTTP over untrusted networks and never run two instances against one `.data` folder.

---

## 7. Deployment and operations

- **Development:** `npm install`, `npm run dev`, `npm run build` (`next build --webpack`), `npm start`, `npm run lint`, `npm run reseed`.
- **Portable distribution:** `npm run build:portable` (`scripts/build-portable.mjs`) assembles `dist/phc-dss-portable` with `START.bat`, `runtime/node.exe`, standalone `server.js`, traced `node_modules`, `.next/static`, `public`, empty `.data/`, and `HOW-TO-RUN.txt`; ~121 MB per README (docs/deploy.md says ~148 MB / 2,300 files). It refuses to package a build missing `node_modules/next` or any `.sqlite` file. `PHC_DSS_PORT` overrides port 3000; `PHC_DSS_DB_PATH` relocates the database.
- **Why webpack:** Turbopack's standalone output quietly relies on parent `node_modules` and fails with `MODULE_NOT_FOUND` on a clean machine; the build is pinned to webpack for that reason.
- **Database lifecycle:** WAL mode + `PRAGMA foreign_keys = ON`; `SIGINT`/`SIGTERM` handlers close the DB so the WAL checkpoints into the single `.sqlite` file — hence "stop with Ctrl+C before copying the folder". A clean shutdown is what makes single-file copying safe; copying the entire `.data` always works.
- Current workspace already contains `.data/phc-dss.sqlite` (with `-wal`/`-shm` sidecars) and a built `dist/phc-dss-portable` plus `dist/phc-dss-portable.zip` (~56 MB).

---

## 8. Documentation

- `README.md` — quick start, moving to another computer, demo logins, scripts
- `docs/how-dss-advises.md` — scoring formula, worked example, provider decision points
- `docs/deploy.md` — portable vs Node hosting, DB/WAL behaviour, threat model
- `docs/phc-dss-user-manual.docx` and generated `/api/reports/manual` PDF — user manual
- In-app disclaimers throughout: scores are not medical probabilities; weights and guidance are demo parameters for this side project, not clinical guidance; provider retains full diagnostic responsibility.

---

## 9. Notable implementation caveats (observed in the code)

1. **Final confirmation is UI-only:** in `components/diagnosis/diagnosis-results.tsx`, both "Order Rapid Diagnostic Test (mRDT)" and "Confirm & Save Final Diagnosis" call `setSaved(true)` (a local confirmation banner). No `PATCH` sends `finalDiagnosis` or updates `status` to `COMPLETED`, despite `docs/how-dss-advises.md` describing a committed final diagnosis.
2. **Knowledge-base administration is read-only:** `/admin/diseases`, `/admin/symptoms`, `/admin/rules`, and `/admin/treatments` are display pages; the "Add rule" button links back to the same page, and there are no POST/PATCH/DELETE endpoints for diseases, symptoms, rules, red flags, or guidance. Only `users`, `appointments`, `usability-surveys`, and `consultations` have write APIs.
3. **No migration framework:** schema is a single `CREATE TABLE IF NOT EXISTS` string; adding/rename/backfill columns requires manual edits (`docs/deploy.md`).
4. **No automated tests:** `package.json` has no test script and there are no test files; verification is via `npm run lint` / build and manual use.
5. **Session cookie value is the raw user ID** and the client mirrors the session object into `localStorage`; there is no signed token or server-side session expiry beyond cookie `maxAge` and the `isActive` check.
6. **Minor hardcoded presentation data:** rule version strings vary between `"1.0"` and `"v1.0"` across callers; `diagnosis-results.tsx` hardcodes ICD-11 codes, a sample clinical note, and WHO guidance labels; `admin/rules/page.tsx` hardcodes `maxW = 30`.
7. **Stray root files** `cons.json`, `eval.json`, `knowledge.json`, `login.json`, `cookie.jar` look like leftover manual API-test artifacts (`{"error":"Unauthorized"}` / `{"error":"Invalid email or password"}`).

---

**Bottom line:** a polished, offline-first, explainable clinical decision-support demo made by [NextQuotesEdge](https://nextquotesedge.vercel.app/) with a real weighted-rule engine, local SQLite persistence, role-based access, demo evaluation tooling, PDF reporting, and a Windows portable bundle — a side-project demonstration with sample data rather than a validated clinical product, with knowledge editing and final-diagnosis persistence still unimplemented on the server side.
