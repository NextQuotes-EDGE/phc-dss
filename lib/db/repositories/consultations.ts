import { query, queryOne, execute } from "../connection";
import type { Vitals } from "@/types";

export interface DbConsultation {
  id: string;
  patient_id: string;
  provider_id: string;
  facility_id: string;
  vitals_json: string;
  medical_history: string | null;
  current_medication: string | null;
  symptoms_json: string;
  manual_diagnosis: string | null;
  final_diagnosis: string | null;
  status: string;
  started_at: string;
  completed_at: string | null;
}

function rowToConsultation(r: DbConsultation) {
  return {
    id: r.id,
    patientId: r.patient_id,
    providerId: r.provider_id,
    facilityId: r.facility_id,
    vitals: JSON.parse(r.vitals_json) as Vitals,
    medicalHistory: r.medical_history ?? undefined,
    currentMedication: r.current_medication ?? undefined,
    symptoms: JSON.parse(r.symptoms_json) as { symptomId: string; severity: string; durationValue: number; durationUnit: string }[],
    manualDiagnosis: r.manual_diagnosis ?? undefined,
    finalDiagnosis: r.final_diagnosis ?? undefined,
    status: r.status as "DRAFT" | "IN_PROGRESS" | "REVIEW" | "COMPLETED" | "CANCELLED",
    startedAt: r.started_at,
    completedAt: r.completed_at ?? undefined,
  };
}

export async function getAllConsultations() {
  const rows = await query<DbConsultation>(
    "SELECT * FROM consultations ORDER BY started_at DESC",
  );
  return rows.map(rowToConsultation);
}

export async function getConsultationById(id: string) {
  const r = await queryOne<DbConsultation>(
    "SELECT * FROM consultations WHERE id = ?",
    [id],
  );
  return r ? rowToConsultation(r) : undefined;
}

export async function getConsultationsForPatient(patientId: string) {
  const rows = await query<DbConsultation>(
    "SELECT * FROM consultations WHERE patient_id = ? ORDER BY started_at DESC",
    [patientId],
  );
  return rows.map(rowToConsultation);
}

export async function getConsultationCountByProvider(): Promise<Record<string, number>> {
  const rows = await query<{ provider_id: string; count: number }>(
    "SELECT provider_id, COUNT(*) as count FROM consultations GROUP BY provider_id",
  );
  return Object.fromEntries(
    rows.map((r) => [r.provider_id, Number(r.count)]),
  ) as Record<string, number>;
}

export async function nextConsultationId() {
  const rows = await query<{ id: string }>("SELECT id FROM consultations");
  let max = 0;
  for (const r of rows) {
    const m = /^con-(\d+)$/.exec(r.id);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `con-${String(max + 1).padStart(4, "0")}`;
}

export async function createConsultation(data: {
  id: string; patientId: string; providerId: string; facilityId: string;
  vitals: Vitals; medicalHistory?: string; currentMedication?: string;
  symptoms: { symptomId: string; severity: string; durationValue: number; durationUnit: string }[];
  manualDiagnosis?: string;
  finalDiagnosis?: string; status: string; startedAt: string; completedAt?: string;
}) {
  await execute(
    "INSERT INTO consultations (id, patient_id, provider_id, facility_id, vitals_json, medical_history, current_medication, symptoms_json, manual_diagnosis, final_diagnosis, status, started_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      data.id, data.patientId, data.providerId, data.facilityId,
      JSON.stringify(data.vitals), data.medicalHistory ?? null, data.currentMedication ?? null,
      JSON.stringify(data.symptoms), data.manualDiagnosis ?? null, data.finalDiagnosis ?? null,
      data.status, data.startedAt, data.completedAt ?? null,
    ],
  );
}

export async function updateConsultation(
  id: string,
  data: {
    patientId: string; providerId: string; facilityId: string;
    vitals: Vitals; medicalHistory?: string; currentMedication?: string;
    symptoms: { symptomId: string; severity: string; durationValue: number; durationUnit: string }[];
    manualDiagnosis?: string;
    finalDiagnosis?: string; status: string; startedAt?: string; completedAt?: string;
  },
) {
  const existing = await queryOne<DbConsultation>(
    "SELECT * FROM consultations WHERE id = ?",
    [id],
  );
  const startedAt = data.startedAt ?? (existing?.started_at ?? new Date().toISOString());
  await execute(
    "UPDATE consultations SET patient_id = ?, provider_id = ?, facility_id = ?, vitals_json = ?, medical_history = ?, current_medication = ?, symptoms_json = ?, manual_diagnosis = ?, final_diagnosis = ?, status = ?, started_at = ?, completed_at = ? WHERE id = ?",
    [
      data.patientId, data.providerId, data.facilityId,
      JSON.stringify(data.vitals), data.medicalHistory ?? null, data.currentMedication ?? null,
      JSON.stringify(data.symptoms), data.manualDiagnosis ?? null, data.finalDiagnosis ?? null,
      data.status, startedAt, data.completedAt ?? null,
      id,
    ],
  );
}