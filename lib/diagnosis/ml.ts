import type { Disease } from "@/types";

export interface MLContribution {
  symptomId: string;
  symptomName: string;
  weight: number;
  idf: number;
  contribution: number;
  matched: boolean;
}

export interface MLCandidate {
  diseaseId: string;
  diseaseName: string;
  diseaseCategory: string;
  diseaseSeverity: string;
  cosine: number;
  rank: number;
  contributions: MLContribution[];
}

export interface MLEngine {
  diseases: Disease[];
  idf: Record<string, number>;
  vectors: {
    diseaseId: string;
    diseaseName: string;
    diseaseCategory: string;
    diseaseSeverity: string;
    vector: Record<string, number>;
  }[];
  symptomName: Record<string, string>;
}

/**
 * Offline TF-IDF cosine similarity over the clinical knowledge base.
 *
 * Each disease is treated as a document whose terms are its rule symptoms,
 * weighted by their configured rules. The patient's recorded symptoms form the
 * query vector. Common symptoms are discounted via inverse document frequency,
 * so discriminative signs carry more similarity weight.
 *
 * Deterministic, dependency-free, and runs fully client-side — no network or
 * external model. This is an experimental text-retrieval similarity score, not
 * a calibrated medical probability.
 */
export function buildMLEngine(
  diseases: Disease[],
  symptomName: Record<string, string>,
): MLEngine {
  const active = diseases.filter((d) => d.isActive);

  const termFreq: Record<string, Record<string, number>> = {};
  const df: Record<string, number> = {};

  for (const d of active) {
    const vector: Record<string, number> = {};
    for (const r of d.rules) {
      if (r.weight <= 0) continue;
      vector[r.symptomId] = (vector[r.symptomId] ?? 0) + r.weight;
      df[r.symptomId] = (df[r.symptomId] ?? 0) + 1;
    }
    termFreq[d.id] = vector;
  }

  const N = active.length;
  const idf: Record<string, number> = {};
  for (const symptomId of Object.keys(df)) {
    idf[symptomId] = Math.log((N + 1) / (df[symptomId] + 1)) + 1;
  }

  const vectors = active.map((d) => {
    const vector: Record<string, number> = {};
    for (const [symptomId, tf] of Object.entries(termFreq[d.id] ?? {})) {
      vector[symptomId] = tf * (idf[symptomId] ?? 0);
    }
    return {
      diseaseId: d.id,
      diseaseName: d.name,
      diseaseCategory: d.category,
      diseaseSeverity: d.severity,
      vector,
    };
  });

  return { diseases: active, idf, vectors, symptomName };
}

function cosine(
  a: Record<string, number>,
  b: Record<string, number>,
): number {
  const terms = new Set([...Object.keys(a), ...Object.keys(b)]);
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (const t of terms) {
    const va = a[t] ?? 0;
    const vb = b[t] ?? 0;
    dot += va * vb;
    magA += va * va;
    magB += vb * vb;
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Reranks diseases by cosine similarity of the recorded symptom set against
 * each disease's TF-IDF symptom vector. Returns only candidates with a
 * non-zero similarity, sorted best-first.
 */
export function cosineRerank(
  engine: MLEngine,
  symptomIds: string[],
): MLCandidate[] {
  const selected = new Set(symptomIds);
  const query: Record<string, number> = {};
  for (const id of symptomIds) {
    query[id] = 1;
  }

  const scored = engine.vectors
    .map((d) => {
      const cos = cosine(query, d.vector);
      if (cos <= 0) return null;

      const contributions: MLContribution[] = Object.entries(d.vector)
        .map(([symptomId, tfidf]) => ({
          symptomId,
          symptomName: engine.symptomName[symptomId] ?? symptomId,
          weight: tfidf,
          idf: engine.idf[symptomId] ?? 1,
          contribution: selected.has(symptomId) ? tfidf : 0,
          matched: selected.has(symptomId),
        }))
        .sort((a, b) => b.contribution - a.contribution);

      return {
        diseaseId: d.diseaseId,
        diseaseName: d.diseaseName,
        diseaseCategory: d.diseaseCategory,
        diseaseSeverity: d.diseaseSeverity,
        cosine: cos,
        rank: 0,
        contributions,
      };
    })
    .filter((x): x is MLCandidate => x !== null)
    .sort((a, b) => b.cosine - a.cosine);

  return scored.map((c, i) => ({ ...c, rank: i + 1 }));
}