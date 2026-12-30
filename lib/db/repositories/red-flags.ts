import { query, queryOne } from "../connection";

interface RedFlagRow {
  id: string;
  name: string;
  description: string;
  condition_type: string;
  severity: string;
  action: string;
  is_active: boolean | number;
  symptom_ids: string;
  show_if_absent_symptom_id: string | null;
  vitals_check: string | null;
}

function rowToRedFlag(r: RedFlagRow) {
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    conditionType: r.condition_type,
    severity: r.severity,
    action: r.action,
    isActive: Boolean(r.is_active),
    symptomIds: JSON.parse(r.symptom_ids) as string[],
    showIfAbsentSymptomId: r.show_if_absent_symptom_id ?? undefined,
    vitalsCheck: r.vitals_check ? JSON.parse(r.vitals_check) : undefined,
  };
}

export async function getAllRedFlags() {
  const rows = await query<RedFlagRow>(
    "SELECT * FROM red_flags WHERE is_active = TRUE",
  );
  return rows.map(rowToRedFlag);
}

interface GuidanceRow {
  id: string;
  disease_id: string;
  title: string;
  description: string;
  guidance_type: string;
  warning: string | null;
  requires_referral: boolean | number;
}

function rowToGuidance(r: GuidanceRow) {
  return {
    id: r.id,
    diseaseId: r.disease_id,
    title: r.title,
    description: r.description,
    guidanceType: r.guidance_type,
    warning: r.warning ?? undefined,
    requiresReferral: Boolean(r.requires_referral),
  };
}

export async function getAllGuidance() {
  const rows = await query<GuidanceRow>("SELECT * FROM management_guidance");
  return rows.map(rowToGuidance);
}

export async function getGuidanceForDisease(diseaseId: string) {
  const r = await queryOne<GuidanceRow>(
    "SELECT * FROM management_guidance WHERE disease_id = ?",
    [diseaseId],
  );
  return r ? rowToGuidance(r) : undefined;
}

interface AuditLogRow {
  id: string;
  user_id: string;
  action: string;
  resource_type: string | null;
  resource_id: string | null;
  ip_address: string | null;
  created_at: string;
}

export async function getAllAuditLogs() {
  const rows = await query<AuditLogRow>(
    "SELECT * FROM audit_logs ORDER BY created_at DESC",
  );
  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    action: r.action,
    resourceType: r.resource_type ?? undefined,
    resourceId: r.resource_id ?? undefined,
    ipAddress: r.ip_address ?? undefined,
    createdAt: r.created_at,
  }));
}