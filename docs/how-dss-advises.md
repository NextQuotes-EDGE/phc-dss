# How the DSS advises (and how the provider decides) — no LLM involved

The Clinical DSS uses a **knowledge-based weighted rule engine** (`lib/diagnosis/engine.ts`). There is no LLM, no generative model, and no hallucination path in the suggestion pipeline. Every result is produced by deterministic arithmetic over a human-authored clinical knowledge base stored in SQLite.

## 1. The knowledge base is authored by clinicians, not learned

Each condition in the `diseases` table has a set of `disease_rules`, each mapping a symptom to a fixed integer weight reflecting that symptom's diagnostic importance for the condition (`lib/db/seed-data.ts`). Example rules:

| Condition   | Symptom -> weight                                                                  | maxScore |
|-------------|------------------------------------------------------------------------------------|----------|
| Malaria     | fever 30, chills 20, headache 15, weakness 10, vomiting 10, sweating 5              | 90       |
| Typhoid     | fever 25, abdominal pain 15, headache 15, loss of appetite 10, weakness 10, diarrhea 10, body pain 5, vomiting 5, sweating 5 | 100 |
| Influenza   | cough 25, fever 20, body pain 15, headache 10, weakness 10, chills 5, loss of appetite 5 | 90 |
| Red flags   | dehydration (diarrhea + vomiting -> URGENT_REFERRAL), very high fever (temp >= 40 -> URGENT_REFERRAL), fever-without-chills (LOW / ADVISE) | — |

## 2. Scoring is arithmetic

For every **active** disease, given the patient's selected symptoms (`engine.ts` `buildScores`):

- `rawScore` = sum of weights of the symptoms the patient actually has
- `maxScore` = sum of all weights for that disease (perfect match = 100)
- `matchScore = round(rawScore / maxScore * 100)`

Then (`analyze`, `engine.ts:190`):

1. Sort all diseases by `matchScore` descending.
2. Keep only those `>= minMatchScore` (default 30).
3. Return the top `topN` (default 3) as rank #1 / alternative #2 / consideration #3.

Deterministic guarantee: **identical input + identical rules -> identical output**, stored as a `ruleVersion`.

## 3. Worked example

A patient presents with **Fever, Headache, Weakness** and temperature **40.2 °C**.

| Condition   | Matched points            | maxScore | matchScore |
|-------------|---------------------------|----------|------------|
| Malaria     | 30 + 15 + 10 = 55         | 90       | **61%** |
| Typhoid     | 25 + 15 + 10 = 50         | 100      | **50%** |
| Influenza   | 20 + 10 + 10 = 40         | 90       | **44%** |
| Diarrhea    | none (0)                  | 100      | 0% (dropped, < 30) |

The DSS returns:

- **Suggestion #1: Malaria — 61%** matched clinical evidence
- **Alternative #2: Typhoid — 50%**
- **Consideration #3: Influenza — 44%**

Red flags run in parallel (`detectRedFlags`).

- `rf-high-fever`: temp 40.2 >= 40 -> trigger (**HIGH / URGENT_REFERRAL** banner)
- `rf-fever-no-chills`: fever present, chills absent -> trigger (**LOW / ADVISE**)

Note the disclaimer baked into the UI: these percentages are **rule-based match scores, not calibrated medical probabilities**. They rank how well the patient's presentation fits each authored rule set.

## 4. Where the provider decides

The DSS only suggests; the licensed provider retains full authority:

1. **Wizard — Review step**: the clinician picks a working diagnosis from a dropdown that shows the engine's live `matchScore` next to each disease (`components/consultations/consultation-wizard.tsx`).
2. **Diagnosis page**: results render with a **"Matched Positive Clinical Evidence"** breakdown (each present sign contributing `+weight pts`) and **"Missing Diagnostic Signs"**, making the score fully explainable (`components/diagnosis/diagnosis-results.tsx`).
3. **Provider's Final Assessment**: the clinician confirms the diagnosis in the "Provider's Final Assessment" section and clicks **"Confirm & Save Final Diagnosis"** — only then is the consultation committed. Until then the consultation shows "Required for completion".

The engine itself warns (engine.ts docstring and UI copy): *the licensed healthcare provider retains full diagnostic responsibility and must verify physical indicators before definitive intervention.*

## 5. Summary

```
human-authored rules + patient symptoms
   -> weighted arithmetic (engine.ts)
   -> ranked top-3 differential + red flags (deterministic)
   -> provider reviews, overrides allowed, confirms final diagnosis
```