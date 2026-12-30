export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS facilities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL,
  address TEXT,
  state TEXT,
  lga TEXT,
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT facilities_code_key UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL,
  facility_id TEXT NOT NULL,
  phone TEXT,
  job_title TEXT,
  address TEXT,
  created_at TEXT,
  last_login_at TEXT,
  password_hash TEXT,
  password_reset_token TEXT,
  password_reset_expires_at TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT users_email_key UNIQUE (email),
  CONSTRAINT users_facility_id_fkey FOREIGN KEY (facility_id) REFERENCES facilities(id)
);

CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  patient_number TEXT NOT NULL,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  date_of_birth TEXT NOT NULL,
  gender TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  blood_group TEXT,
  allergies TEXT,
  existing_conditions TEXT,
  facility_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CONSTRAINT patients_facility_id_fkey FOREIGN KEY (facility_id) REFERENCES facilities(id)
);

CREATE INDEX IF NOT EXISTS patients_facility_id_idx ON patients (facility_id);

CREATE TABLE IF NOT EXISTS symptoms (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS diseases (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  severity TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS disease_rules (
  id TEXT PRIMARY KEY,
  disease_id TEXT NOT NULL,
  symptom_id TEXT NOT NULL,
  weight INTEGER NOT NULL,
  importance TEXT NOT NULL,
  CONSTRAINT disease_rules_disease_id_fkey FOREIGN KEY (disease_id) REFERENCES diseases(id),
  CONSTRAINT disease_rules_symptom_id_fkey FOREIGN KEY (symptom_id) REFERENCES symptoms(id)
);

CREATE INDEX IF NOT EXISTS disease_rules_disease_id_idx ON disease_rules (disease_id);
CREATE INDEX IF NOT EXISTS disease_rules_symptom_id_idx ON disease_rules (symptom_id);

CREATE TABLE IF NOT EXISTS red_flags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  condition_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  action TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  symptom_ids TEXT NOT NULL DEFAULT '[]',
  show_if_absent_symptom_id TEXT,
  vitals_check TEXT
);

CREATE TABLE IF NOT EXISTS management_guidance (
  id TEXT PRIMARY KEY,
  disease_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  guidance_type TEXT NOT NULL,
  warning TEXT,
  requires_referral BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT management_guidance_disease_id_fkey FOREIGN KEY (disease_id) REFERENCES diseases(id)
);

CREATE INDEX IF NOT EXISTS management_guidance_disease_id_idx ON management_guidance (disease_id);

CREATE TABLE IF NOT EXISTS consultations (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  facility_id TEXT NOT NULL,
  vitals_json TEXT NOT NULL DEFAULT '{}',
  medical_history TEXT,
  current_medication TEXT,
  symptoms_json TEXT NOT NULL DEFAULT '[]',
  manual_diagnosis TEXT,
  final_diagnosis TEXT,
  status TEXT NOT NULL DEFAULT 'DRAFT',
  started_at TEXT NOT NULL,
  completed_at TEXT,
  CONSTRAINT consultations_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patients(id),
  CONSTRAINT consultations_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES users(id),
  CONSTRAINT consultations_facility_id_fkey FOREIGN KEY (facility_id) REFERENCES facilities(id)
);

CREATE INDEX IF NOT EXISTS consultations_patient_id_idx ON consultations (patient_id);
CREATE INDEX IF NOT EXISTS consultations_provider_id_idx ON consultations (provider_id);
CREATE INDEX IF NOT EXISTS consultations_facility_id_idx ON consultations (facility_id);

CREATE TABLE IF NOT EXISTS rule_versions (
  id TEXT PRIMARY KEY,
  version TEXT NOT NULL,
  description TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  resource_type TEXT,
  resource_id TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL,
  CONSTRAINT audit_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS audit_logs_user_id_idx ON audit_logs (user_id);

CREATE TABLE IF NOT EXISTS evaluation_cases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  patient_profile TEXT NOT NULL,
  symptom_names TEXT NOT NULL DEFAULT '[]',
  reference_diagnosis TEXT NOT NULL,
  manual_diagnosis TEXT NOT NULL,
  dss_diagnosis TEXT,
  dss_score INTEGER,
  manual_seconds INTEGER,
  dss_seconds INTEGER
);

CREATE TABLE IF NOT EXISTS usability_surveys (
  id TEXT PRIMARY KEY,
  ease_of_use INTEGER NOT NULL,
  navigation INTEGER NOT NULL,
  clarity_of_results INTEGER NOT NULL,
  speed INTEGER NOT NULL,
  confidence INTEGER NOT NULL,
  overall_satisfaction INTEGER NOT NULL,
  comment TEXT,
  submitted_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  start_time TEXT NOT NULL,
  end_time TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  provider_name TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS appointments_date_idx ON appointments (date);
`;