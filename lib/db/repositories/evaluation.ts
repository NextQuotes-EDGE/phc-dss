import { query } from "../connection";
import { getAllDiseases } from "./diseases";
import { getAllRedFlags } from "./red-flags";
import { getAllSymptoms } from "./symptoms";
import { analyze } from "@/lib/diagnosis/engine";
import type { Disease, RedFlag } from "@/types";

export interface EvaluationCaseRow {
  id: string;
  title: string;
  patient_profile: string;
  symptom_names: string;
  reference_diagnosis: string;
  manual_diagnosis: string;
  manual_seconds: number | null;
  dss_seconds: number | null;
}

export interface EvaluationCase {
  id: string;
  title: string;
  patientProfile: string;
  symptomNames: string[];
  referenceDiagnosis: string;
  manualDiagnosis: string;
  manualSeconds?: number;
  dssSeconds?: number;
}

export interface EnrichedEvaluationCase extends EvaluationCase {
  dssDiagnosis: string;
  dssScore: number;
  dssTopSuggestions: { name: string; score: number }[];
  dssHit: boolean;
}

export interface ConditionStat {
  name: string;
  count: number;
  correctDss: number;
  sensitivity: number;
  share: number;
}

export interface EvaluationStats {
  total: number;
  manualCorrect: number;
  dssCorrect: number;
  manualAccuracy: number;
  dssAccuracy: number;
  deltaPp: number;
  manualAvgLatencySec: number;
  dssAvgLatencySec: number;
  top3Inclusions: number;
  top3Ratio: number;
  byCondition: ConditionStat[];
}

export interface EvaluationSnapshot {
  cases: EnrichedEvaluationCase[];
  stats: EvaluationStats;
}

function rowToCase(r: EvaluationCaseRow): EvaluationCase {
  return {
    id: String(r.id),
    title: String(r.title),
    patientProfile: String(r.patient_profile),
    symptomNames: JSON.parse(String(r.symptom_names)) as string[],
    referenceDiagnosis: String(r.reference_diagnosis),
    manualDiagnosis: String(r.manual_diagnosis),
    manualSeconds: r.manual_seconds != null ? Number(r.manual_seconds) : undefined,
    dssSeconds: r.dss_seconds != null ? Number(r.dss_seconds) : undefined,
  };
}

function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

export async function getAllEvaluationCases() {
  const rows = await query<EvaluationCaseRow>(
    "SELECT * FROM evaluation_cases ORDER BY id",
  );
  return rows.map(rowToCase);
}

/**
 * Runs every seeded benchmark case through the actual DSS rule engine and
 * derives honest aggregate metrics (accuracy, latency, per-condition
 * sensitivity). Deterministic for a given rule version; performs no writes.
 */
export async function getEvaluationSnapshot(): Promise<EvaluationSnapshot> {
  const cases = await getAllEvaluationCases();
  if (cases.length === 0) {
    return {
      cases: [],
      stats: {
        total: 0, manualCorrect: 0, dssCorrect: 0,
        manualAccuracy: 0, dssAccuracy: 0, deltaPp: 0,
        manualAvgLatencySec: 0, dssAvgLatencySec: 0,
        top3Inclusions: 0, top3Ratio: 0, byCondition: [],
      },
    };
  }

  const symptoms = await getAllSymptoms();
  const nameToId = new Map(symptoms.map((s) => [s.name, s.id]));
  const idToName = new Map(symptoms.map((s) => [s.id, s.name]));
  const [diseases, redFlags] = await Promise.all([
    getAllDiseases() as Promise<Disease[]>,
    getAllRedFlags() as Promise<RedFlag[]>,
  ]);
  const knowledge = {
    diseases,
    redFlags,
  };

  const enriched: EnrichedEvaluationCase[] = cases.map((c) => {
    const symptomIds = c.symptomNames
      .map((n) => nameToId.get(n))
      .filter((id): id is string => Boolean(id));
    const result = analyze(
      knowledge,
      { symptomIds },
      { minMatchScore: 0, topN: 100, ruleVersion: "v1.0", symptomNames: Object.fromEntries(idToName) },
    );

    const suggestions = result.results.map((r) => ({ name: r.diseaseName, score: r.matchScore }));
    const top1 = result.results[0];

    return {
      ...c,
      dssDiagnosis: top1?.diseaseName ?? "No match",
      dssScore: top1?.matchScore ?? 0,
      dssTopSuggestions: suggestions,
      dssHit: top1?.diseaseName === c.referenceDiagnosis,
    };
  });

  const manualCorrect = enriched.filter((c) => c.manualDiagnosis === c.referenceDiagnosis).length;
  const dssCorrect = enriched.filter((c) => c.dssHit).length;
  const total = enriched.length;
  const manualAvgLatencySec = mean(enriched.map((c) => c.manualSeconds ?? 0).filter((v) => v > 0));
  const dssAvgLatencySec = mean(enriched.map((c) => c.dssSeconds ?? 0).filter((v) => v > 0));

  const conditionMap = new Map<string, ConditionStat>();
  for (const c of enriched) {
    const name = c.referenceDiagnosis;
    const entry = conditionMap.get(name) ?? { name, count: 0, correctDss: 0, sensitivity: 0, share: 0 };
    entry.count += 1;
    if (c.dssHit) entry.correctDss += 1;
    conditionMap.set(name, entry);
  }
  const byCondition = [...conditionMap.values()]
    .map((entry) => ({
      ...entry,
      sensitivity: (entry.correctDss / entry.count) * 100,
      share: (entry.count / total) * 100,
    }))
    .sort((a, b) => b.count - a.count);

  const top3Inclusions = enriched.filter((c) =>
    c.dssTopSuggestions.some((s) => s.name === c.referenceDiagnosis),
  ).length;

  return {
    cases: enriched,
    stats: {
      total,
      manualCorrect,
      dssCorrect,
      manualAccuracy: (manualCorrect / total) * 100,
      dssAccuracy: (dssCorrect / total) * 100,
      deltaPp: ((dssCorrect - manualCorrect) / total) * 100,
      manualAvgLatencySec,
      dssAvgLatencySec,
      top3Inclusions,
      top3Ratio: (top3Inclusions / total) * 100,
      byCondition,
    },
  };
}