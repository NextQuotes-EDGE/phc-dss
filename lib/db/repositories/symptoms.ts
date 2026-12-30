import { query, queryOne } from "../connection";

interface SymptomRow {
  id: string;
  name: string;
  description: string | null;
  category: string;
  is_active: boolean | number;
}

function rowToSymptom(r: SymptomRow) {
  return {
    id: r.id,
    name: r.name,
    description: r.description ?? undefined,
    category: r.category,
    isActive: Boolean(r.is_active),
  };
}

export async function getAllSymptoms() {
  const rows = await query<SymptomRow>(
    "SELECT * FROM symptoms WHERE is_active = TRUE ORDER BY category, name",
  );
  return rows.map(rowToSymptom);
}

export async function getSymptomById(id: string) {
  const r = await queryOne<SymptomRow>("SELECT * FROM symptoms WHERE id = ?", [id]);
  return r ? rowToSymptom(r) : undefined;
}

export async function getSymptomNames(): Promise<Record<string, string>> {
  const rows = await query<{ id: string; name: string }>(
    "SELECT id, name FROM symptoms WHERE is_active = TRUE",
  );
  return Object.fromEntries(rows.map((r) => [r.id, r.name]));
}