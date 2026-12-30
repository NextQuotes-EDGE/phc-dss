import type { Disease, DiseaseRule, RedFlag, Vitals } from "@/types";

export interface AnalysisOptions {
  /** Minimum normalized match score for a disease to be reported. */
  minMatchScore?: number;
  /** Number of top candidates to return. */
  topN?: number;
  /** Optional severity multiplier applied to matched weights (default disabled). */
  severityModifier?: boolean;
  ruleVersion?: string;
  /** Map of symptomId -> human-readable symptom name. */
  symptomNames?: Record<string, string>;
}

export interface ScoreLine {
  symptomId: string;
  symptomName: string;
  weight: number;
  contribution: number;
  matched: boolean;
}

export interface DiseaseScore {
  diseaseId: string;
  diseaseName: string;
  diseaseCategory: string;
  diseaseSeverity: string;
  rawScore: number;
  maxScore: number;
  matchScore: number;
  rank: number;
  supporting: ScoreLine[];
  missing: ScoreLine[];
}

export interface RedFlagHit {
  id: string;
  name: string;
  description: string;
  severity: string;
  action: string;
  reason: string;
}

export interface AnalysisResult {
  generatedAt: string;
  ruleVersion: string;
  results: DiseaseScore[];
  redFlags: RedFlagHit[];
  analyzedSymptoms: number;
  note?: string;
}

const SEVERITY_MULTIPLIER: Record<string, number> = {
  MILD: 1,
  MODERATE: 1,
  SEVERE: 1,
};

const redFlagSeverityOrder: Record<string, number> = {
  LOW: 1,
  MODERATE: 2,
  HIGH: 3,
  CRITICAL: 4,
};

function buildScores(
  diseases: Disease[],
  nameFor: (symptomId: string) => string,
  symptomIds: string[],
  severityModifier: boolean,
  selectedSeverities: Record<string, string>,
): DiseaseScore[] {
  const selected = new Set(symptomIds);

  return diseases
    .filter((d) => d.isActive)
    .map((disease) => {
      const lines: ScoreLine[] = disease.rules
        .filter((r) => r.weight > 0)
        .sort((a, b) => b.weight - a.weight)
        .map((rule: DiseaseRule) => {
          const matched = selected.has(rule.symptomId);
          const multiplier = severityModifier
            ? SEVERITY_MULTIPLIER[selectedSeverities[rule.symptomId] ?? "MODERATE"] ?? 1
            : 1;
          const contribution = matched ? rule.weight * multiplier : 0;
          return {
            symptomId: rule.symptomId,
            symptomName: nameFor(rule.symptomId),
            weight: rule.weight,
            contribution,
            matched,
          };
        });

      const maxScore = lines.reduce((sum, l) => sum + l.weight, 0);
      const rawScore = lines.reduce((sum, l) => sum + l.contribution, 0);
      const matchScore =
        maxScore > 0 ? Math.round((rawScore / maxScore) * 100) : 0;

      return {
        diseaseId: disease.id,
        diseaseName: disease.name,
        diseaseCategory: disease.category,
        diseaseSeverity: disease.severity,
        rawScore,
        maxScore,
        matchScore,
        rank: 0,
        supporting: lines.filter((l) => l.matched),
        missing: lines.filter((l) => !l.matched),
      };
    });
}

function detectRedFlags(
  redFlags: RedFlag[],
  symptomIds: string[],
  vitals: Vitals | undefined,
  nameFor: (symptomId: string) => string,
): RedFlagHit[] {
  const selected = new Set(symptomIds);
  const hits: RedFlagHit[] = [];

  for (const flag of redFlags) {
    if (!flag.isActive) continue;

    if (flag.conditionType === "SYMPTOM") {
      if (flag.showIfAbsentSymptomId) {
        const requires = flag.symptomIds.every((id) => selected.has(id));
        const absent = !selected.has(flag.showIfAbsentSymptomId);
        if (requires && absent) {
          hits.push({
            ...toHit(flag),
            reason: `${flag.name} — a required symptom is not recorded.`,
          });
        }
      } else if (flag.symptomIds.every((id) => selected.has(id))) {
        hits.push({
          ...toHit(flag),
          reason: `Presenting symptoms match: ${flag.symptomIds
            .map((id) => nameFor(id))
            .join(", ")}.`,
        });
      }
    }

    if (flag.conditionType === "VITALS" && flag.vitalsCheck && vitals) {
      const { param, operator, value } = flag.vitalsCheck;
      const actual = vitals[param];
      if (actual !== null && actual !== undefined) {
        const triggered =
          operator === "GTE" ? actual >= value : actual <= value;
        if (triggered) {
          hits.push({
            ...toHit(flag),
            reason: `${param} is ${actual} (threshold ${operator} ${value}).`,
          });
        }
      }
    }
  }

  return hits.sort(
    (a, b) =>
      (redFlagSeverityOrder[b.severity] ?? 0) -
      (redFlagSeverityOrder[a.severity] ?? 0),
  );
}

function toHit(flag: RedFlag) {
  return {
    id: flag.id,
    name: flag.name,
    description: flag.description,
    severity: flag.severity,
    action: flag.action,
  };
}

/**
 * Knowledge-based weighted rule engine.
 *
 * Deterministic: identical input + identical rules → identical result.
 *
 * The match score is a configurable rule-based score, not a calibrated
 * medical probability.
 */
export function analyze(
  knowledge: {
    diseases: Disease[];
    redFlags: RedFlag[];
  },
  input: {
    symptomIds: string[];
    selectedSeverities?: Record<string, string>;
    vitals?: Vitals;
  },
  options: AnalysisOptions = {},
): AnalysisResult {
  const {
    minMatchScore = 30,
    topN = 3,
    severityModifier = false,
    ruleVersion = "1.0",
    symptomNames,
  } = options;

  const nameFor = (symptomId: string) =>
    symptomNames?.[symptomId] ?? symptomId;

  const scored = buildScores(
    knowledge.diseases,
    nameFor,
    input.symptomIds,
    severityModifier,
    input.selectedSeverities ?? {},
  )
    .sort((a, b) => b.matchScore - a.matchScore)
    .filter((d) => d.matchScore >= minMatchScore)
    .slice(0, topN)
    .map((d, i) => ({ ...d, rank: i + 1 }));

  const redFlags = detectRedFlags(
    knowledge.redFlags,
    input.symptomIds,
    input.vitals,
    nameFor,
  );

  const note =
    scored.length === 0
      ? "No sufficiently matching condition identified. Please conduct further clinical assessment."
      : undefined;

  return {
    generatedAt: new Date().toISOString(),
    ruleVersion,
    results: scored,
    redFlags,
    analyzedSymptoms: input.symptomIds.length,
    note,
  };
}