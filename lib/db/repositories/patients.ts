import { query, queryOne, execute } from "../connection";

interface PatientRow {
  id: string;
  patient_number: string;
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: string;
  phone: string | null;
  address: string | null;
  blood_group: string | null;
  allergies: string | null;
  existing_conditions: string | null;
  facility_id: string;
  created_at: string;
}

function rowToPatient(r: PatientRow) {
  return {
    id: r.id,
    patientNumber: r.patient_number,
    firstName: r.first_name,
    lastName: r.last_name,
    dateOfBirth: r.date_of_birth,
    gender: r.gender,
    phone: r.phone ?? undefined,
    address: r.address ?? undefined,
    bloodGroup: r.blood_group ?? undefined,
    allergies: r.allergies ?? undefined,
    existingConditions: r.existing_conditions ?? undefined,
    facilityId: r.facility_id,
    createdAt: r.created_at,
  };
}

export async function getAllPatients() {
  const rows = await query<PatientRow>(
    "SELECT * FROM patients ORDER BY created_at DESC",
  );
  return rows.map(rowToPatient);
}

export async function getPatientById(id: string) {
  const r = await queryOne<PatientRow>("SELECT * FROM patients WHERE id = ?", [id]);
  return r ? rowToPatient(r) : undefined;
}

export async function getPatientName(id: string) {
  const p = await getPatientById(id);
  return p ? `${p.firstName} ${p.lastName}` : "Unknown";
}

export async function getPatientNames(): Promise<Record<string, string>> {
  const rows = await query<{ id: string; first_name: string; last_name: string }>(
    "SELECT id, first_name, last_name FROM patients",
  );
  return Object.fromEntries(
    rows.map((r) => [r.id, `${r.first_name} ${r.last_name}`]),
  );
}

export async function createPatient(data: {
  id: string; patientNumber: string; firstName: string; lastName: string;
  dateOfBirth: string; gender: string; phone?: string; address?: string;
  bloodGroup?: string; allergies?: string; existingConditions?: string;
  facilityId: string; createdAt: string;
}) {
  await execute(
    "INSERT INTO patients (id, patient_number, first_name, last_name, date_of_birth, gender, phone, address, blood_group, allergies, existing_conditions, facility_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      data.id, data.patientNumber, data.firstName, data.lastName, data.dateOfBirth,
      data.gender, data.phone ?? null, data.address ?? null, data.bloodGroup ?? null,
      data.allergies ?? null, data.existingConditions ?? null, data.facilityId, data.createdAt,
    ],
  );
}