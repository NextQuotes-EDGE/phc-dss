import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { SCHEMA_SQL } from "../lib/db/schema.ts";
import { hashPassword } from "../lib/password.ts";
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
} from "../lib/db/seed-data.ts";

const DEMO_PASSWORD = "demo-pass";

/** Tables wiped before reseeding. Order is irrelevant: foreign keys are off. */
const TABLES = [
  "appointments",
  "usability_surveys",
  "evaluation_cases",
  "audit_logs",
  "consultations",
  "management_guidance",
  "red_flags",
  "disease_rules",
  "diseases",
  "symptoms",
  "patients",
  "rule_versions",
  "users",
  "facilities",
];

const dbFile =
  process.env.PHC_DSS_DB_PATH ?? join(process.cwd(), ".data", "phc-dss.sqlite");

async function main() {
  mkdirSync(dirname(dbFile), { recursive: true });
  const db = new DatabaseSync(dbFile);
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA busy_timeout = 5000");

  db.exec("BEGIN");
  try {
    db.exec(SCHEMA_SQL);

    db.exec("PRAGMA foreign_keys = OFF");
    for (const table of TABLES) {
      db.prepare(`DELETE FROM ${table}`).run();
    }
    db.exec("PRAGMA foreign_keys = ON");

    const passwordHash = await hashPassword(DEMO_PASSWORD);

    db.prepare(
      "INSERT INTO facilities (id, name, code, address, state, lga, phone, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(
      FACILITY.id, FACILITY.name, FACILITY.code, FACILITY.address,
      FACILITY.state, FACILITY.lga, FACILITY.phone, FACILITY.isActive,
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
        passwordHash, u.isActive,
      );
    }

    const insertSymptom = db.prepare(
      "INSERT INTO symptoms (id, name, description, category, is_active) VALUES (?, ?, ?, ?, ?)",
    );
    for (const s of SYMPTOMS) {
      insertSymptom.run(s.id, s.name, s.description ?? null, s.category, s.isActive);
    }

    const insertDisease = db.prepare(
      "INSERT INTO diseases (id, name, description, category, severity, is_active) VALUES (?, ?, ?, ?, ?, ?)",
    );
    const insertRule = db.prepare(
      "INSERT INTO disease_rules (id, disease_id, symptom_id, weight, importance) VALUES (?, ?, ?, ?, ?)",
    );
    for (const d of DISEASES) {
      insertDisease.run(d.id, d.name, d.description ?? null, d.category, d.severity, d.isActive);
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
        f.isActive,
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
        g.id, g.diseaseId, g.title, g.description, g.guidanceType, g.warning ?? null, g.requiresReferral,
      );
    }

    const insertRuleVersion = db.prepare(
      "INSERT INTO rule_versions (id, version, description, is_active, created_at) VALUES (?, ?, ?, ?, ?)",
    );
    for (const rv of RULE_VERSIONS) {
      insertRuleVersion.run(rv.id, rv.version, rv.description, rv.isActive, rv.createdAt);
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
        durationUnit: "DAYS",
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

    const today = new Date();
    const insertAppointment = db.prepare(
      "INSERT INTO appointments (id, date, start_time, end_time, patient_name, reason, provider_name, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    );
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

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    db.close();
    throw err;
  }

  const counts = {};
  for (const table of TABLES) {
    const row = db.prepare(`SELECT COUNT(*) AS c FROM ${table}`).get();
    counts[table] = row.c;
  }
  db.close();
  console.log("Reseed complete:", counts);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
