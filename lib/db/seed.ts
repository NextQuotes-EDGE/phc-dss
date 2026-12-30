import { hashPassword } from "../password";
import {
  FACILITY,
  USERS,
  SYMPTOMS,
  DISEASES,
  RED_FLAGS,
  MANAGEMENT_GUIDANCE,
  RULE_VERSIONS,
  PATIENTS,
  AUDIT_LOGS,
  EVALUATION_CASES,
  USABILITY_SURVEYS,
  CONSULTATION_INPUTS,
  APPOINTMENTS,
} from "./seed-data";
import type { Db } from "./connection";

/** Password every seeded demo account is created with. */
export const DEMO_PASSWORD = "demo-pass";

/**
 * SQLite stores booleans as 0/1. The driver coerces JavaScript booleans at
 * runtime, but the bindings are typed, so convert at the call site.
 */
const flag = (value: boolean) => (value ? 1 : 0);

function countRows(db: Db, table: string): number {
  const row = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as { c: number } | undefined;
  return Number(row?.c ?? 0);
}

export async function seedDatabase(db: Db) {
  if (countRows(db, "facilities") > 0) return;

  // One scrypt round for the whole demo set: every seeded account shares the
  // documented demo password, so there is nothing to differentiate.
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  db.prepare(
    "INSERT INTO facilities (id, name, code, address, state, lga, phone, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).run(
    FACILITY.id, FACILITY.name, FACILITY.code, FACILITY.address,
    FACILITY.state, FACILITY.lga, FACILITY.phone, flag(FACILITY.isActive),
  );

  const insertUser = db.prepare(
    `INSERT INTO users (id, email, full_name, role, facility_id, phone, job_title, address, created_at, last_login_at, password_hash, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  for (const u of USERS) {
    insertUser.run(
      u.id, u.email, u.fullName, u.role, u.facilityId,
      u.phone ?? null, u.jobTitle ?? null, u.address ?? null,
      u.createdAt ?? null, u.lastLoginAt ?? null,
      passwordHash, flag(u.isActive),
    );
  }

  const insertSymptom = db.prepare(
    "INSERT INTO symptoms (id, name, description, category, is_active) VALUES (?, ?, ?, ?, ?)",
  );
  for (const s of SYMPTOMS) {
    insertSymptom.run(s.id, s.name, s.description ?? null, s.category, flag(s.isActive));
  }

  const insertDisease = db.prepare(
    "INSERT INTO diseases (id, name, description, category, severity, is_active) VALUES (?, ?, ?, ?, ?, ?)",
  );
  const insertRule = db.prepare(
    "INSERT INTO disease_rules (id, disease_id, symptom_id, weight, importance) VALUES (?, ?, ?, ?, ?)",
  );
  for (const d of DISEASES) {
    insertDisease.run(d.id, d.name, d.description ?? null, d.category, d.severity, flag(d.isActive));
    for (const r of d.rules) {
      insertRule.run(`${r.diseaseId}-${r.id}`, r.diseaseId, r.symptomId, r.weight, r.importance);
    }
  }

  const insertRedFlag = db.prepare(
    "INSERT INTO red_flags (id, name, description, condition_type, severity, action, is_active, symptom_ids, show_if_absent_symptom_id, vitals_check) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const f of RED_FLAGS) {
    insertRedFlag.run(
      f.id, f.name, f.description, f.conditionType, f.severity, f.action,
      flag(f.isActive),
      JSON.stringify(f.symptomIds),
      f.showIfAbsentSymptomId ?? null,
      f.vitalsCheck ? JSON.stringify(f.vitalsCheck) : null,
    );
  }

  const insertGuidance = db.prepare(
    "INSERT INTO management_guidance (id, disease_id, title, description, guidance_type, warning, requires_referral) VALUES (?, ?, ?, ?, ?, ?, ?)",
  );
  for (const g of MANAGEMENT_GUIDANCE) {
    insertGuidance.run(
      g.id, g.diseaseId, g.title, g.description, g.guidanceType, g.warning ?? null, flag(g.requiresReferral),
    );
  }

  const insertRuleVersion = db.prepare(
    "INSERT INTO rule_versions (id, version, description, is_active, created_at) VALUES (?, ?, ?, ?, ?)",
  );
  for (const rv of RULE_VERSIONS) {
    insertRuleVersion.run(rv.id, rv.version, rv.description, flag(rv.isActive), rv.createdAt);
  }

  const insertPatient = db.prepare(
    "INSERT INTO patients (id, patient_number, first_name, last_name, date_of_birth, gender, phone, address, blood_group, allergies, existing_conditions, facility_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const p of PATIENTS) {
    insertPatient.run(
      p.id, p.patientNumber, p.firstName, p.lastName, p.dateOfBirth, p.gender,
      p.phone ?? null, p.address ?? null, p.bloodGroup ?? null,
      p.allergies ?? null, p.existingConditions ?? null,
      p.facilityId, p.createdAt,
    );
  }

  const insertConsultation = db.prepare(
    "INSERT INTO consultations (id, patient_id, provider_id, facility_id, vitals_json, medical_history, current_medication, symptoms_json, manual_diagnosis, final_diagnosis, status, started_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const c of CONSULTATION_INPUTS) {
    const symptoms = c.symptomIds.map((symptomId, i) => ({
      symptomId,
      severity: i === 0 ? "MODERATE" : "MILD",
      durationValue: 3,
      durationUnit: "DAYS" as const,
    }));
    insertConsultation.run(
      c.id, c.patientId, c.providerId, c.facilityId,
      JSON.stringify(c.vitals),
      c.medicalHistory ?? null, c.currentMedication ?? null,
      JSON.stringify(symptoms),
      c.manualDiagnosis ?? null, c.finalDiagnosis ?? null,
      c.status, c.startedAt, c.completedAt ?? null,
    );
  }

  const insertAuditLog = db.prepare(
    "INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  );
  for (const a of AUDIT_LOGS) {
    insertAuditLog.run(a.id, a.userId, a.action, a.resourceType ?? null, a.resourceId ?? null, a.createdAt);
  }

  const insertCase = db.prepare(
    "INSERT INTO evaluation_cases (id, title, patient_profile, symptom_names, reference_diagnosis, manual_diagnosis, manual_seconds, dss_seconds) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const e of EVALUATION_CASES) {
    insertCase.run(
      e.id, e.title, e.patientProfile, JSON.stringify(e.symptomNames),
      e.referenceDiagnosis, e.manualDiagnosis, e.manualSeconds ?? null, e.dssSeconds ?? null,
    );
  }

  const insertSurvey = db.prepare(
    "INSERT INTO usability_surveys (id, ease_of_use, navigation, clarity_of_results, speed, confidence, overall_satisfaction, comment, submitted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const s of USABILITY_SURVEYS) {
    insertSurvey.run(
      s.id, s.easeOfUse, s.navigation, s.clarityOfResults, s.speed,
      s.confidence, s.overallSatisfaction, s.comment ?? null, s.submittedAt,
    );
  }
}

/** Idempotent: seeds the appointments table on both fresh and existing databases.
 *  Dates are computed relative to "today" so the dashboard schedule stays populated. */
export async function seedAppointments(db: Db) {
  if (countRows(db, "appointments") > 0) return;

  const insertAppointment = db.prepare(
    "INSERT INTO appointments (id, date, start_time, end_time, patient_name, reason, provider_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  );
  const today = new Date();
  for (const a of APPOINTMENTS) {
    const day = new Date(today);
    day.setDate(today.getDate() + a.dayOffset);
    const date = day.toISOString().slice(0, 10);
    insertAppointment.run(
      a.id, date, a.startTime, a.endTime,
      a.patientName, a.reason, a.providerName,
      new Date().toISOString(),
    );
  }
}
