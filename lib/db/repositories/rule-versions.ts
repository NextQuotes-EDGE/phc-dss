import { query, queryOne } from "../connection";

interface RuleVersionRow {
  id: string;
  version: string;
  description: string | null;
  is_active: boolean | number;
  created_at: string;
}

function rowToRuleVersion(r: RuleVersionRow) {
  return {
    id: r.id,
    version: r.version,
    description: r.description ?? undefined,
    isActive: Boolean(r.is_active),
    createdAt: r.created_at,
  };
}

export async function getAllRuleVersions() {
  const rows = await query<RuleVersionRow>(
    "SELECT * FROM rule_versions ORDER BY created_at DESC",
  );
  return rows.map(rowToRuleVersion);
}

export async function getActiveRuleVersion() {
  const r = await queryOne<RuleVersionRow>(
    "SELECT * FROM rule_versions WHERE is_active = TRUE ORDER BY created_at DESC LIMIT 1",
  );
  return r ? rowToRuleVersion(r) : undefined;
}