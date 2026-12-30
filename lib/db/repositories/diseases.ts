import { query } from "../connection";

interface DiseaseRow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  severity: string;
  is_active: boolean | number;
}

interface RuleRow {
  id: string;
  disease_id: string;
  symptom_id: string;
  weight: number;
  importance: string;
}

function rowToDisease(d: DiseaseRow, rules: RuleRow[]) {
  return {
    id: d.id,
    name: d.name,
    description: d.description ?? undefined,
    category: d.category,
    severity: d.severity,
    isActive: Boolean(d.is_active),
    rules: rules.map((r) => ({
      id: r.id,
      diseaseId: r.disease_id,
      symptomId: r.symptom_id,
      weight: Number(r.weight),
      importance: r.importance as "CORE" | "SUPPORTING",
    })),
  };
}

export async function getAllDiseases() {
  const [diseases, rules] = await Promise.all([
    query<DiseaseRow>("SELECT * FROM diseases WHERE is_active = TRUE"),
    query<RuleRow>("SELECT * FROM disease_rules"),
  ]);
  const rulesByDisease = new Map<string, RuleRow[]>();
  for (const r of rules) {
    const list = rulesByDisease.get(r.disease_id) ?? [];
    list.push(r);
    rulesByDisease.set(r.disease_id, list);
  }
  return diseases.map((d) => rowToDisease(d, rulesByDisease.get(d.id) ?? []));
}

export async function getDiseaseById(id: string) {
  const [diseases, rules] = await Promise.all([
    query<DiseaseRow>("SELECT * FROM diseases WHERE id = ?", [id]),
    query<RuleRow>("SELECT * FROM disease_rules WHERE disease_id = ?", [id]),
  ]);
  const d = diseases[0];
  if (!d) return undefined;
  return rowToDisease(d, rules);
}