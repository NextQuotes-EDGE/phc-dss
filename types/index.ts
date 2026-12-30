export type Role = "ADMIN" | "DOCTOR" | "NURSE" | "HEALTH_WORKER";

export type Gender = "MALE" | "FEMALE" | "OTHER";

export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-"
  | "UNKNOWN";

export type ConsultationStatus =
  | "DRAFT"
  | "ANALYZING"
  | "REVIEW"
  | "COMPLETED"
  | "CANCELLED";

export type SeverityLevel = "MILD" | "MODERATE" | "SEVERE";

export type DurationUnit = "HOURS" | "DAYS" | "WEEKS" | "MONTHS";

export type DiseaseSeverity = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";

export type GuidanceType =
  | "SYMPTOM_MANAGEMENT"
  | "MEDICATION"
  | "HYDRATION"
  | "FOLLOW_UP"
  | "ADVICE";

export type RedFlagSeverity = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";

export type RedFlagAction = "URGENT_REFERRAL" | "ADVISE" | "MONITOR";

export type RedFlagConditionType = "SYMPTOM" | "VITALS" | "PROFILE";

export type AuditAction =
  | "AUTH_LOGIN"
  | "AUTH_LOGOUT"
  | "PATIENT_CREATED"
  | "PATIENT_VIEWED"
  | "PATIENT_UPDATED"
  | "CONSULTATION_CREATED"
  | "CONSULTATION_UPDATED"
  | "DIAGNOSIS_GENERATED"
  | "DIAGNOSIS_FINALIZED"
  | "RULE_UPDATED"
  | "DISEASE_CREATED"
  | "SYMPTOM_CREATED"
  | "USER_CREATED"
  | "EVALUATION_RUN";

export interface Facility {
  id: string;
  name: string;
  code: string;
  address: string;
  state: string;
  lga: string;
  phone: string;
  isActive: boolean;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  facilityId: string;
  phone?: string;
  jobTitle?: string;
  address?: string;
  createdAt?: string;
  lastLoginAt?: string;
  isActive: boolean;
}

export interface Patient {
  id: string;
  patientNumber: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string; // ISO date
  gender: Gender;
  phone?: string;
  address?: string;
  bloodGroup?: BloodGroup;
  allergies?: string;
  existingConditions?: string;
  facilityId: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  patientName: string;
  reason: string;
  providerName: string;
}

export interface Vitals {
  temperature?: number | null;
  bloodPressureSystolic?: number | null;
  bloodPressureDiastolic?: number | null;
  pulseRate?: number | null;
  respiratoryRate?: number | null;
  weight?: number | null;
}

export interface Consultation {
  id: string;
  patientId: string;
  providerId: string;
  facilityId: string;
  vitals: Vitals;
  medicalHistory?: string;
  currentMedication?: string;
  symptoms: ConsultationSymptom[];
  manualDiagnosis?: string;
  finalDiagnosis?: string;
  status: ConsultationStatus;
  startedAt: string;
  completedAt?: string;
}

export interface ConsultationSymptom {
  symptomId: string;
  severity: SeverityLevel;
  durationValue?: number;
  durationUnit?: DurationUnit;
}

export interface Symptom {
  id: string;
  name: string;
  description?: string;
  category: string;
  isActive: boolean;
}

export interface DiseaseRule {
  id: string;
  diseaseId: string;
  symptomId: string;
  weight: number;
  importance: "CORE" | "SUPPORTING";
}

export interface Disease {
  id: string;
  name: string;
  description?: string;
  category: string;
  severity: DiseaseSeverity;
  isActive: boolean;
  rules: DiseaseRule[];
}

export interface ManagementGuidance {
  id: string;
  diseaseId: string;
  title: string;
  description: string;
  guidanceType: GuidanceType;
  warning?: string;
  requiresReferral: boolean;
}

export interface RedFlag {
  id: string;
  name: string;
  description: string;
  conditionType: RedFlagConditionType;
  severity: RedFlagSeverity;
  action: RedFlagAction;
  isActive: boolean;
  symptomIds: string[];
  showIfAbsentSymptomId?: string;
  vitalsCheck?: {
    param: keyof Vitals;
    operator: "GTE" | "LTE";
    value: number;
  };
}

export interface DiagnosticFactor {
  symptomId: string;
  symptomName: string;
  weight: number;
  contribution: number;
  matched: boolean;
}

export interface DiagnosticResult {
  id: string;
  consultationId: string;
  diseaseId: string;
  diseaseName: string;
  rank: number;
  matchScore: number;
  factors: DiagnosticFactor[];
  generatedAt: string;
  ruleVersion: string;
}

export interface RuleVersion {
  id: string;
  version: string;
  description: string;
  isActive: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  userId: string;
  action: AuditAction;
  resourceType?: string;
  resourceId?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface EvaluationCase {
  id: string;
  title: string;
  patientProfile: string;
  symptomNames: string[];
  referenceDiagnosis: string;
  manualDiagnosis: string;
  dssDiagnosis?: string;
  dssScore?: number;
  manualSeconds?: number;
  dssSeconds?: number;
}

export type LikertValue = 1 | 2 | 3 | 4 | 5;

export interface UsabilitySurvey {
  id: string;
  easeOfUse: LikertValue;
  navigation: LikertValue;
  clarityOfResults: LikertValue;
  speed: LikertValue;
  confidence: LikertValue;
  overallSatisfaction: LikertValue;
  comment?: string;
  submittedAt: string;
}