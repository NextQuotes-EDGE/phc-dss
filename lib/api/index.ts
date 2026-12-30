import type { ConsultationView } from "@/lib/db/view";
import type {
  Appointment,
  Disease,
  EvaluationCase,
  ManagementGuidance,
  Patient,
  RedFlag,
  Symptom,
  User,
  Vitals,
} from "@/types";

export interface DashboardData {
  activitySeries: { week: string; consultations: number; patients: number }[];
  consultations: ConsultationView[];
  users: User[];
  patients: Patient[];
  scope?: { providerId?: string; restricted: boolean };
}

export interface ConsultationsData {
  consultations: ConsultationView[];
  patientName: Record<string, string>;
  patients: Patient[];
  providers: Record<string, string>;
}

export interface ConsultationDetailData {
  consultation: ConsultationView;
  patient: Patient;
  providerName: string;
  diseases: Disease[];
  redFlags: RedFlag[];
  symptomName: Record<string, string>;
  guidance: ManagementGuidance[];
}

export interface KnowledgeData {
  diseases: Disease[];
  redFlags: RedFlag[];
  symptoms: Symptom[];
  symptomName: Record<string, string>;
  guidance: ManagementGuidance[];
}

export interface EvaluationData {
  cases: (EvaluationCase & {
    dssDiagnosis: string;
    dssScore: number;
    dssTopSuggestions: { name: string; score: number }[];
    dssHit: boolean;
  })[];
  stats: EvaluationStats;
}

export interface EvaluationStats {
  total: number;
  manualCorrect: number;
  dssCorrect: number;
  manualAccuracy: number;
  dssAccuracy: number;
  deltaPp: number;
  manualAvgLatencySec: number;
  dssAvgLatencySec: number;
  top3Inclusions: number;
  top3Ratio: number;
  byCondition: { name: string; count: number; correctDss: number; sensitivity: number; share: number }[];
}

async function getJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Request failed: ${url} (${res.status})`);
  }
  return res.json() as Promise<T>;
}

async function postJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Request failed: ${url} (${res.status})`);
  }
  return res.json() as Promise<T>;
}

async function patchJSON<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`Request failed: ${url} (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export interface CreateConsultationInput {
  patientId: string;
  providerId: string;
  facilityId: string;
  vitals: Vitals;
  medicalHistory?: string;
  currentMedication?: string;
  symptoms: { symptomId: string; severity: string; durationValue: number; durationUnit: string }[];
  finalDiagnosis?: string;
  status: string;
  startedAt: string;
}

export const api = {
  login: (email: string, password: string) =>
    postJSON<{ user: import("@/types").User }>("/api/auth/login", { email, password }),
  demoLogin: () =>
    postJSON<{ user: import("@/types").User; mock: boolean }>("/api/auth/demo", {}),
  logout: () => postJSON<{ ok: boolean }>("/api/auth/logout", {}),
  surveys: () => getJSON<{ surveys: import("@/types").UsabilitySurvey[] }>("/api/usability-surveys"),
  submitSurvey: (data: {
    easeOfUse: number;
    navigation: number;
    clarityOfResults: number;
    speed: number;
    confidence: number;
    overallSatisfaction: number;
    comment?: string;
  }) => postJSON<{ ok: boolean }>("/api/usability-surveys", data),
  dashboard: () => getJSON<DashboardData>("/api/dashboard"),
  appointments: (date: string) => getJSON<{ appointments: Appointment[] }>(`/api/appointments?date=${date}`),
  createAppointment: (input: { date: string; startTime: string; patientName: string; reason?: string; providerName: string }) =>
    postJSON<{ id: string }>("/api/appointments", input),
  consultations: () => getJSON<ConsultationsData>("/api/consultations"),
  consultation: (id: string) => getJSON<ConsultationDetailData>(`/api/consultations/${id}`),
  createConsultation: (input: CreateConsultationInput) =>
    postJSON<{ id: string }>("/api/consultations", input),
  updateConsultation: (id: string, input: Partial<CreateConsultationInput>) =>
    patchJSON<{ id: string }>(`/api/consultations/${id}`, input),
  knowledge: () => getJSON<KnowledgeData>("/api/knowledge"),
  patients: () => getJSON<{ patients: Patient[] }>("/api/patients"),
  users: () => getJSON<{ users: User[] }>("/api/users"),
  evaluation: () => getJSON<EvaluationData>("/api/evaluation"),
};

export type { ConsultationView };