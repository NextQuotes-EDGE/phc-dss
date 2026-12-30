import { analyze, type RedFlagHit } from "@/lib/diagnosis/engine";
import type { Consultation, Disease, RedFlag } from "@/types";
import { getAllConsultations, getConsultationById, getConsultationsForPatient } from "./repositories/consultations";
import { getAllDiseases } from "./repositories/diseases";
import { getAllRedFlags } from "./repositories/red-flags";
import { getSymptomNames } from "./repositories/symptoms";
import { getActiveRuleVersion } from "./repositories/rule-versions";

export interface ConsultationView extends Consultation {
  symptomNames: string[];
  resultTop?: {
    diseaseName: string;
    matchScore: number;
  };
  redFlags: RedFlagHit[];
  resultNote?: string;
  generatedAt?: string;
}

function enrich(
  consultation: Consultation,
  symptomName: Record<string, string>,
  diseases: Disease[],
  redFlags: RedFlag[],
  ruleVersion: string,
): ConsultationView {
  const symptomIds = consultation.symptoms.map((s) => s.symptomId);
  const analysis = analyze(
    { diseases, redFlags },
    { symptomIds, vitals: consultation.vitals },
    { ruleVersion, symptomNames: symptomName },
  );
  return {
    ...consultation,
    symptomNames: symptomIds.map((id) => symptomName[id] ?? id),
    resultTop: analysis.results[0]
      ? {
          diseaseName: analysis.results[0].diseaseName,
          matchScore: analysis.results[0].matchScore,
        }
      : undefined,
    redFlags: analysis.redFlags,
    resultNote: analysis.note,
    generatedAt: analysis.generatedAt,
  };
}

async function loadKnowledge() {
  const [symptomName, diseases, redFlags, ruleVersionRow] = await Promise.all([
    getSymptomNames(),
    getAllDiseases() as Promise<Disease[]>,
    getAllRedFlags() as Promise<RedFlag[]>,
    getActiveRuleVersion(),
  ]);
  return {
    symptomName,
    diseases,
    redFlags,
    ruleVersion: ruleVersionRow?.version ?? "1.0",
  };
}

export async function getConsultationViews(): Promise<ConsultationView[]> {
  const knowledge = await loadKnowledge();
  return (await getAllConsultations() as Consultation[])
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((c) => enrich(c, knowledge.symptomName, knowledge.diseases, knowledge.redFlags, knowledge.ruleVersion));
}

export async function getConsultationViewById(id: string): Promise<ConsultationView | undefined> {
  const consultation = await getConsultationById(id) as Consultation;
  if (!consultation) return undefined;
  const knowledge = await loadKnowledge();
  return enrich(consultation, knowledge.symptomName, knowledge.diseases, knowledge.redFlags, knowledge.ruleVersion);
}

export async function getConsultationViewsForPatient(patientId: string): Promise<ConsultationView[]> {
  const knowledge = await loadKnowledge();
  return (await getConsultationsForPatient(patientId) as Consultation[]).map((c) =>
    enrich(c, knowledge.symptomName, knowledge.diseases, knowledge.redFlags, knowledge.ruleVersion),
  );
}