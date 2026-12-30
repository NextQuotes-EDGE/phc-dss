import type {
  Facility,
  User,
  Symptom,
  Disease,
  RedFlag,
  ManagementGuidance,
  RuleVersion,
  Patient,
  AuditLogEntry,
  EvaluationCase,
  UsabilitySurvey,
  Gender,
  BloodGroup,
} from "@/types";

export const FACILITY: Facility = {
  id: "fac-001",
  name: "Central PHC Cross River",
  code: "PHC-CRS-001",
  address: "Zone 4, Calabar, Cross River",
  state: "Cross River",
  lga: "Calabar Municipal",
  phone: "+234 800 000 0000",
  isActive: true,
};

export const USERS: User[] = [
  { id: "usr-admin", email: "admin@phc.local", fullName: "Ekaette Bassey", role: "ADMIN", facilityId: FACILITY.id, phone: "+234 801 234 5678", jobTitle: "Facility Manager", address: "12 Education Close, Calabar", createdAt: "2025-11-03T09:00:00.000Z", lastLoginAt: "2026-09-24T15:42:00.000Z", isActive: true },
  { id: "usr-doctor1", email: "dr.ekpenyong@phc.local", fullName: "Dr. Ekpenyong Effiong", role: "DOCTOR", facilityId: FACILITY.id, phone: "+234 802 345 6789", jobTitle: "Medical Officer", address: "5 Ekpo Abasi Street, Calabar", createdAt: "2025-12-01T10:00:00.000Z", lastLoginAt: "2026-09-25T08:10:00.000Z", isActive: true },
  { id: "usr-doctor2", email: "dr.imaobong@phc.local", fullName: "Dr. Imaobong Ekanem", role: "DOCTOR", facilityId: FACILITY.id, phone: "+234 803 456 7890", jobTitle: "Medical Officer", address: "22 Goldie Street, Calabar", createdAt: "2025-12-01T10:05:00.000Z", lastLoginAt: "2026-09-24T16:30:00.000Z", isActive: true },
  { id: "usr-doctor3", email: "dr.ofonime@phc.local", fullName: "Dr. Ofonime Okon", role: "DOCTOR", facilityId: FACILITY.id, phone: "+234 804 567 8901", jobTitle: "Senior Medical Officer", address: "3 Murtala Muhammed Way, Calabar", createdAt: "2026-01-15T09:30:00.000Z", lastLoginAt: "2026-09-23T12:05:00.000Z", isActive: true },
  { id: "usr-doctor4", email: "dr.ubong@phc.local", fullName: "Dr. Ubong Akpan", role: "DOCTOR", facilityId: FACILITY.id, phone: "+234 805 678 9012", jobTitle: "Resident Doctor", address: "41 Ndidem Usang Iso Road, Calabar", createdAt: "2026-02-10T14:00:00.000Z", lastLoginAt: "2026-09-25T07:55:00.000Z", isActive: true },
  { id: "usr-demo", email: "demo@phc.local", fullName: "Demo Visitor", role: "DOCTOR", facilityId: FACILITY.id, jobTitle: "Mock Data Explorer", createdAt: "2026-12-30T00:00:00.000Z", isActive: true },
];

const SY = {
  fever: "sym-fever",
  headache: "sym-headache",
  chills: "sym-chills",
  weakness: "sym-weakness",
  vomiting: "sym-vomiting",
  diarrhea: "sym-diarrhea",
  cough: "sym-cough",
  abdominalPain: "sym-abd-pain",
  bodyPain: "sym-body-pain",
  lossAppetite: "sym-loss-appetite",
  sweating: "sym-sweating",
  nausea: "sym-nausea",
} as const;

export const SYMPTOMS: Symptom[] = [
  { id: SY.fever, name: "Fever", description: "Elevated body temperature", category: "General", isActive: true },
  { id: SY.headache, name: "Headache", description: "Pain in the head", category: "Neurological", isActive: true },
  { id: SY.chills, name: "Chills", description: "Sensation of cold with shivering", category: "General", isActive: true },
  { id: SY.weakness, name: "Weakness", description: "Loss of strength or energy", category: "General", isActive: true },
  { id: SY.vomiting, name: "Vomiting", description: "Expelling stomach contents", category: "Gastrointestinal", isActive: true },
  { id: SY.diarrhea, name: "Diarrhea", description: "Frequent loose or watery stools", category: "Gastrointestinal", isActive: true },
  { id: SY.cough, name: "Cough", description: "Expelling air from the lungs forcefully", category: "Respiratory", isActive: true },
  { id: SY.abdominalPain, name: "Abdominal pain", description: "Pain in the abdominal region", category: "Gastrointestinal", isActive: true },
  { id: SY.bodyPain, name: "Body pain", description: "Generalized muscle or body aches", category: "General", isActive: true },
  { id: SY.lossAppetite, name: "Loss of appetite", description: "Reduced desire to eat", category: "General", isActive: true },
  { id: SY.sweating, name: "Sweating", description: "Excessive perspiration", category: "General", isActive: true },
  { id: SY.nausea, name: "Nausea", description: "Feeling of wanting to vomit", category: "Gastrointestinal", isActive: true },
];

export const SYMPTOM_NAME: Record<string, string> = Object.fromEntries(
  SYMPTOMS.map((s) => [s.id, s.name]),
);

const D = (symptomId: (typeof SY)[keyof typeof SY], weight: number) => ({
  id: `${symptomId}-w${weight}`,
  diseaseId: "",
  symptomId,
  weight,
  importance: weight >= 15 ? ("CORE" as const) : ("SUPPORTING" as const),
});

export const DISEASES: Disease[] = [
  {
    id: "dis-malaria", name: "Malaria",
    description: "Parasitic infection transmitted by mosquito bites. Common presenting features include fever, chills and headache.",
    category: "Parasitic", severity: "HIGH", isActive: true,
    rules: [D(SY.fever, 30), D(SY.chills, 20), D(SY.headache, 15), D(SY.weakness, 10), D(SY.vomiting, 10), D(SY.sweating, 5)].map((r) => ({ ...r, diseaseId: "dis-malaria" })),
  },
  {
    id: "dis-typhoid", name: "Typhoid",
    description: "Bacterial infection from contaminated food or water. Features include prolonged fever, abdominal pain and appetite loss.",
    category: "Bacterial", severity: "HIGH", isActive: true,
    rules: [D(SY.fever, 25), D(SY.abdominalPain, 15), D(SY.headache, 15), D(SY.lossAppetite, 10), D(SY.weakness, 10), D(SY.diarrhea, 10), D(SY.bodyPain, 5), D(SY.vomiting, 5), D(SY.sweating, 5)].map((r) => ({ ...r, diseaseId: "dis-typhoid" })),
  },
  {
    id: "dis-influenza", name: "Influenza",
    description: "Viral respiratory infection with cough, fever and body aches. Usually self-limiting with supportive care.",
    category: "Viral", severity: "MODERATE", isActive: true,
    rules: [D(SY.cough, 25), D(SY.fever, 20), D(SY.bodyPain, 15), D(SY.headache, 10), D(SY.weakness, 10), D(SY.chills, 5), D(SY.lossAppetite, 5)].map((r) => ({ ...r, diseaseId: "dis-influenza" })),
  },
  {
    id: "dis-diarrhea", name: "Diarrhea",
    description: "Loose or watery stools, often with vomiting and abdominal pain. Risk of dehydration is the main concern.",
    category: "Gastrointestinal", severity: "MODERATE", isActive: true,
    rules: [D(SY.diarrhea, 30), D(SY.vomiting, 20), D(SY.abdominalPain, 20), D(SY.fever, 10), D(SY.weakness, 10), D(SY.lossAppetite, 10)].map((r) => ({ ...r, diseaseId: "dis-diarrhea" })),
  },
];

export const RED_FLAGS: RedFlag[] = [
  { id: "rf-dehydration", name: "Signs of dehydration", description: "Combined diarrhea and vomiting increase the risk of dehydration, especially in children.", conditionType: "SYMPTOM", severity: "CRITICAL", action: "URGENT_REFERRAL", isActive: true, symptomIds: [SY.diarrhea, SY.vomiting] },
  { id: "rf-high-fever", name: "Very high fever", description: "Rectal or oral temperature of 40\u00b0C or above requires prompt assessment.", conditionType: "VITALS", severity: "HIGH", action: "URGENT_REFERRAL", isActive: true, symptomIds: [], vitalsCheck: { param: "temperature", operator: "GTE", value: 40 } },
  { id: "rf-fever-no-chills", name: "Fever without chills", description: "Fever without chills may indicate a non-malarial cause; consider further assessment.", conditionType: "SYMPTOM", severity: "LOW", action: "ADVISE", isActive: true, symptomIds: [SY.fever], showIfAbsentSymptomId: SY.chills },
];

export const MANAGEMENT_GUIDANCE: ManagementGuidance[] = [
  { id: "mg-malaria-1", diseaseId: "dis-malaria", title: "Uncomplicated malaria guidance", description: "Confirm with malaria rapid diagnostic test where available. Provide antimalarial per national protocol. Advise paracetamol for fever and adequate oral fluids.", guidanceType: "MEDICATION", warning: "Weights and guidance are demo parameters for this side project — not clinical guidance.", requiresReferral: false },
  { id: "mg-typhoid-1", diseaseId: "dis-typhoid", title: "Suspected typhoid guidance", description: "Arrange laboratory confirmation (Widal / blood culture) where available. Hydration and supportive care; treat per national protocol.", guidanceType: "FOLLOW_UP", requiresReferral: false },
  { id: "mg-flu-1", diseaseId: "dis-influenza", title: "Influenza supportive care", description: "Rest, fluids, and antipyretics for fever. Advise hand hygiene and isolation while symptomatic.", guidanceType: "ADVICE", requiresReferral: false },
  { id: "mg-diarrhea-1", diseaseId: "dis-diarrhea", title: "Rehydration guidance", description: "Start oral rehydration solution. Continue feeding. Monitor urine output and hydration status.", guidanceType: "HYDRATION", warning: "Refer immediately if signs of severe dehydration are present.", requiresReferral: false },
];

export const RULE_VERSIONS: RuleVersion[] = [
  { id: "rv-1", version: "1.0", description: "Baseline rule set \u2014 initial project-defined weights.", isActive: true, createdAt: "2026-01-01T00:00:00.000Z" },
];

const SOUTH_SOUTH_MALE_FIRST = [
  "Aniefiok", "Ekpenyong", "Ofonime", "Ubong", "Aniekan", "Etido", "Imoh", "Ime",
  "Edem", "Efiok", "Udo", "Okon", "Etim", "Effiong", "Eyo", "Esu",
  "Orok", "Ebong", "Ibiang", "Ndarake", "Unwana", "Edidiong", "Kufre", "Asuquo",
  "Ewa", "Ntiero", "Godswill", "Otu", "Ekuma", "Udofia", "Nsikak", "Akaninyene",
  "Etuk", "Bassey", "Sunday", "Friday", "Gift", "Prince", "Emmanuel", "Samuel",
  "Daniel", "David", "Michael", "Joseph", "Peter", "Felix", "Martin", "Ita",
  "Nsidibe", "Otuekong", "Udeme", "Efiom", "Efia", "Asukwo",
] as const;

const SOUTH_SOUTH_FEMALE_FIRST = [
  "Imaobong", "Iniobong", "Idara", "Mfon", "Mfoniso", "Ekaette", "Afiong", "Abasiama",
  "Emem", "Uduak", "Inemesit", "Ene", "Nkoyo", "Nse", "Mbe", "Asana",
  "Uyai", "Ekanem", "Ebiere", "Iyanam", "Imabasi", "Aniekeme", "Blessing", "Precious",
  "Victory", "Esther", "Mary", "Sarah", "Grace", "Joy", "Peace", "Love",
  "Faith", "Patience", "Comfort", "Elizabeth", "Ruth", "Dorothy", "Mercy", "Hannah",
  "Udoakasi", "Iboro", "Ekama", "Edisi", "Opiyo", "Tonye", "Ufuoma", "Omasan",
  "Jadesola", "Ese", "Toritseju", "Amarasebe",
] as const;

const SOUTH_SOUTH_SURNAMES = [
  "Bassey", "Effiong", "Ekpo", "Ekanem", "Udo", "Udoh", "Akpan", "Inyang",
  "Etim", "Essien", "Esu", "Eyo", "Okon", "Archibong", "Asuquo", "Ene",
  "Ebong", "Orok", "Umo", "Otu", "Iwara", "Edem", "Ukpong", "Umoren",
  "Isong", "Offiong", "Edet", "Antigha", "Eyamba", "Henshaw", "Duke", "Briggs",
  "Ebi", "Kema", "Ovie", "Osaro",
] as const;

const HOMETOWNS = [
  "Calabar Municipal, Cross River", "Calabar South, Cross River", "Akamkpa, Cross River", "Odukpani, Cross River",
  "Ikom, Cross River", "Ogoja, Cross River", "Obudu, Cross River", "Ugep, Cross River",
  "Obubra, Cross River", "Boki, Cross River", "Etung, Cross River", "Bekwarra, Cross River",
  "Yala, Cross River", "Uyo, Akwa Ibom", "Eket, Akwa Ibom", "Ikot Ekpene, Akwa Ibom",
  "Abak, Akwa Ibom", "Oron, Akwa Ibom", "Nsit-Atai, Akwa Ibom", "Ibeno, Akwa Ibom",
  "Port Harcourt, Rivers", "Obio-Akpor, Rivers", "Eleme, Rivers", "Yenagoa, Bayelsa",
  "Warri, Delta", "Effurun, Delta", "Sapele, Delta", "Asaba, Delta", "Benin City, Edo",
] as const;

const BLOOD_POOL: BloodGroup[] = ["O+", "O+", "A+", "A+", "B+", "O+", "AB+", "A+", "B+", "O+", "O-", "A-"];

const ALLERGY_POOL = ["", "", "Penicillin", "", "Sulfa drugs", "", "NSAIDs", ""];

const ADULT_CONDITIONS = ["", "Hypertension", "Asthma", "", "Type 2 diabetes", "Sickle cell disease", "", "", "Peptic ulcer disease", ""];

const pad4 = (n: number) => String(n).padStart(4, "0");
const pad2 = (n: number) => String(n).padStart(2, "0");

export const PATIENTS: Patient[] = Array.from({ length: 100 }, (_, i) => {
  const index = Math.floor(i / 2);
  const gender: Gender = i % 2 === 0 ? "MALE" : "FEMALE";
  const firstName = (gender === "MALE" ? SOUTH_SOUTH_MALE_FIRST : SOUTH_SOUTH_FEMALE_FIRST)[index % 50];
  const lastName = SOUTH_SOUTH_SURNAMES[(i * 7 + 3) % SOUTH_SOUTH_SURNAMES.length];
  const bucket = i % 10;
  const age = bucket < 2 ? 1 + ((i * 13) % 12) : bucket < 8 ? 18 + ((i * 7) % 43) : 61 + ((i * 3) % 25);
  const birthYear = 2026 - age;
  const birthMonth = pad2((i % 12) + 1);
  const birthDay = pad2(((i * 11) % 28) + 1);
  const regMonth = pad2((i % 9) + 1);
  const regDay = pad2(((i * 5) % 28) + 1);
  const areaCode = 803 + (i % 7);
  const phoneSuffix = String(4000000 + (i * 15371) % 6000000);
  const conditions = age >= 30 ? ADULT_CONDITIONS[(i * 3) % ADULT_CONDITIONS.length] : "";
  return {
    id: `pat-${pad4(i + 1)}`,
    patientNumber: `PHC-2026-${pad4(i + 1)}`,
    firstName,
    lastName,
    dateOfBirth: `${birthYear}-${birthMonth}-${birthDay}`,
    gender,
    phone: `+234 ${areaCode} ${phoneSuffix}`,
    address: HOMETOWNS[(i * 5) % HOMETOWNS.length],
    bloodGroup: BLOOD_POOL[(i * 3) % BLOOD_POOL.length],
    allergies: ALLERGY_POOL[(i * 5) % ALLERGY_POOL.length] || undefined,
    existingConditions: conditions || undefined,
    facilityId: FACILITY.id,
    createdAt: `2026-${regMonth}-${regDay}T09:00:00.000Z`,
  };
});

export const AUDIT_LOGS: AuditLogEntry[] = [
  { id: "aud-1", userId: "usr-doctor1", action: "CONSULTATION_CREATED", resourceType: "Consultation", resourceId: "con-0001", createdAt: "2026-09-19T09:31:00.000Z" },
  { id: "aud-2", userId: "usr-doctor1", action: "DIAGNOSIS_GENERATED", resourceType: "Consultation", resourceId: "con-0001", createdAt: "2026-09-19T09:41:00.000Z" },
  { id: "aud-3", userId: "usr-doctor1", action: "DIAGNOSIS_FINALIZED", resourceType: "Consultation", resourceId: "con-0001", createdAt: "2026-09-19T10:05:00.000Z" },
  { id: "aud-4", userId: "usr-doctor2", action: "PATIENT_CREATED", resourceType: "Patient", resourceId: "pat-0002", createdAt: "2026-03-02T08:00:00.000Z" },
  { id: "aud-5", userId: "usr-doctor3", action: "PATIENT_CREATED", resourceType: "Patient", resourceId: "pat-0003", createdAt: "2026-04-12T10:15:00.000Z" },
  { id: "aud-6", userId: "usr-admin", action: "RULE_UPDATED", resourceType: "RuleVersion", resourceId: "rv-1", createdAt: "2026-01-01T10:00:00.000Z" },
];

const CASE = (id: string, title: string, patientProfile: string, symptomNames: string[], reference: string, manual: string, manualSeconds: number, dssSeconds: number): EvaluationCase => ({
  id, title, patientProfile, symptomNames, referenceDiagnosis: reference, manualDiagnosis: manual, manualSeconds, dssSeconds,
});

export const EVALUATION_CASES: EvaluationCase[] = [
  CASE("ev-01", "Feverish adult male", "34y male, no significant history", ["Fever", "Chills", "Headache", "Weakness"], "Malaria", "Malaria", 240, 45),
  CASE("ev-02", "Child with loose stools", "6y female, unvaccinated", ["Diarrhea", "Vomiting", "Abdominal pain"], "Diarrhea", "Diarrhea", 180, 40),
  CASE("ev-03", "Cough + body aches", "29y female, asthmatic", ["Cough", "Fever", "Body pain"], "Influenza", "Influenza", 200, 50),
  CASE("ev-04", "Prolonged fever", "41y male", ["Fever", "Abdominal pain", "Headache", "Loss of appetite"], "Typhoid", "Typhoid", 300, 55),
  CASE("ev-05", "Recurrent fever", "22y male student", ["Fever", "Sweating", "Weakness", "Headache"], "Malaria", "Typhoid", 260, 48),
  CASE("ev-06", "Watery diarrhea", "3y male", ["Diarrhea", "Vomiting"], "Diarrhea", "Diarrhea", 170, 42),
  CASE("ev-07", "Malaise + cough", "45y female", ["Cough", "Weakness", "Body pain", "Headache"], "Influenza", "Malaria", 230, 47),
  CASE("ev-08", "Fever and vomiting", "31y male", ["Fever", "Vomiting", "Headache"], "Malaria", "Malaria", 250, 44),
  CASE("ev-09", "Dysenteric episode", "28y female", ["Diarrhea", "Abdominal pain", "Fever"], "Typhoid", "Diarrhea", 220, 52),
  CASE("ev-10", "Dry cough", "36y male", ["Cough", "Fever", "Chills", "Weakness"], "Influenza", "Influenza", 210, 46),
];

interface ConsultationProfile {
  syndrome: string;
  symptoms: string[];
  ids: string[];
  temperature: number;
  systolic: number | null;
  diastolic: number | null;
  pulse: number;
  respiratory: number;
  weight: number;
  history: string;
  medication: string;
}

const CONSULTATION_PROFILES: ConsultationProfile[] = [
  { syndrome: "Malaria", symptoms: ["Fever", "Chills", "Headache", "Weakness"], ids: [SY.fever, SY.chills, SY.headache, SY.weakness], temperature: 38.9, systolic: 120, diastolic: 78, pulse: 96, respiratory: 20, weight: 72, history: "No significant past illness.", medication: "None" },
  { syndrome: "Influenza", symptoms: ["Fever", "Cough", "Body pain", "Weakness"], ids: [SY.fever, SY.cough, SY.bodyPain, SY.weakness], temperature: 38.2, systolic: 118, diastolic: 76, pulse: 88, respiratory: 18, weight: 66, history: "No chronic illness.", medication: "Paracetamol" },
  { syndrome: "Typhoid", symptoms: ["Fever", "Headache", "Abdominal pain", "Loss of appetite"], ids: [SY.fever, SY.headache, SY.abdominalPain, SY.lossAppetite], temperature: 38.6, systolic: 122, diastolic: 80, pulse: 92, respiratory: 19, weight: 68, history: "Occasional heartburn.", medication: "None" },
  { syndrome: "Diarrhea", symptoms: ["Diarrhea", "Vomiting", "Abdominal pain"], ids: [SY.diarrhea, SY.vomiting, SY.abdominalPain], temperature: 38.4, systolic: null, diastolic: null, pulse: 110, respiratory: 24, weight: 16, history: "Vaccinations up to date.", medication: "ORS" },
];

const CONSULT_ORDER = [0, 0, 1, 2, 0, 1, 0, 2, 3, 0, 1, 2, 0, 0, 1, 3, 0, 2, 1, 0, 2, 1, 0, 3];

export const CONSULTATION_INPUTS: Array<{
  id: string;
  patientId: string;
  providerId: string;
  facilityId: string;
  vitals: { temperature: number; bloodPressureSystolic: number | null; bloodPressureDiastolic: number | null; pulseRate: number; respiratoryRate: number; weight: number };
  medicalHistory: string;
  currentMedication: string;
  manualDiagnosis: string;
  finalDiagnosis: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  symptomNames: string[];
  symptomIds: string[];
}> = CONSULT_ORDER.map((profileIndex, k) => {
  const profile = CONSULTATION_PROFILES[profileIndex];
  const patientIdx = ((k * 13) % 100) + 1;
  const review = k % 8 === 5;
  const dayOffset = Math.floor(k * 2.5);
  const base = new Date(Date.UTC(2026, 6, 27));
  base.setUTCDate(base.getUTCDate() + dayOffset);
  const startedAt = `${base.toISOString().slice(0, 10)}T${pad2(8 + (k % 6))}:${String((k % 4) * 15).padStart(2, "0")}:00.000Z`;
  const completedAt = review ? null : `${startedAt.slice(0, 11)}${String(parseInt(startedAt.slice(11, 13), 10) + 1).padStart(2, "0")}${startedAt.slice(13)}`;
  return {
    id: `con-${pad4(k + 1)}`,
    patientId: `pat-${pad4(patientIdx)}`,
    providerId: `usr-doctor${(k % 4) + 1}`,
    facilityId: FACILITY.id,
    vitals: {
      temperature: profile.temperature,
      bloodPressureSystolic: profile.systolic,
      bloodPressureDiastolic: profile.diastolic,
      pulseRate: profile.pulse,
      respiratoryRate: profile.respiratory,
      weight: profile.weight,
    },
    medicalHistory: profile.history,
    currentMedication: profile.medication,
    manualDiagnosis: review ? "" : profile.syndrome,
    finalDiagnosis: review ? "" : profile.syndrome,
    status: review ? "REVIEW" : "COMPLETED",
    startedAt,
    completedAt,
    symptomNames: profile.symptoms,
    symptomIds: profile.ids,
  };
});

export const USABILITY_SURVEYS: UsabilitySurvey[] = [
  { id: "us-1", easeOfUse: 4, navigation: 4, clarityOfResults: 5, speed: 4, confidence: 4, overallSatisfaction: 4, comment: "Results were easy to interpret.", submittedAt: "2026-09-01T12:00:00.000Z" },
  { id: "us-2", easeOfUse: 5, navigation: 4, clarityOfResults: 4, speed: 5, confidence: 4, overallSatisfaction: 4, submittedAt: "2026-09-02T14:30:00.000Z" },
  { id: "us-3", easeOfUse: 4, navigation: 5, clarityOfResults: 4, speed: 4, confidence: 5, overallSatisfaction: 5, comment: "Red flag warnings are very useful.", submittedAt: "2026-09-03T10:15:00.000Z" },
  { id: "us-4", easeOfUse: 3, navigation: 4, clarityOfResults: 4, speed: 3, confidence: 3, overallSatisfaction: 4, submittedAt: "2026-09-04T09:45:00.000Z" },
];

export interface AppointmentSeed {
  id: string;
  dayOffset: number;
  startTime: string;
  endTime: string;
  patientName: string;
  reason: string;
  providerName: string;
}

/** dayOffset = days from "today"; negative = earlier, 0 = today, positive = later. */
export const APPOINTMENTS: AppointmentSeed[] = [
  { id: "appt-0001", dayOffset: 0, startTime: "08:00", endTime: "09:00", patientName: `${PATIENTS[4].firstName} ${PATIENTS[4].lastName}`, reason: "Antenatal Booking", providerName: USERS[1].fullName },
  { id: "appt-0002", dayOffset: 0, startTime: "09:00", endTime: "09:30", patientName: `${PATIENTS[11].firstName} ${PATIENTS[11].lastName}`, reason: "Immunization Review", providerName: USERS[2].fullName },
  { id: "appt-0003", dayOffset: 0, startTime: "09:40", endTime: "10:00", patientName: `${PATIENTS[23].firstName} ${PATIENTS[23].lastName}`, reason: "Diabetes Counselling", providerName: USERS[3].fullName },
  { id: "appt-0004", dayOffset: 0, startTime: "10:15", endTime: "11:00", patientName: `${PATIENTS[46].firstName} ${PATIENTS[46].lastName}`, reason: "Malaria Follow-Up", providerName: USERS[4].fullName },
  { id: "appt-0005", dayOffset: 1, startTime: "10:30", endTime: "11:00", patientName: `${PATIENTS[58].firstName} ${PATIENTS[58].lastName}`, reason: "Hygiene Counselling", providerName: USERS[2].fullName },
  { id: "appt-0006", dayOffset: 2, startTime: "12:00", endTime: "12:45", patientName: `${PATIENTS[72].firstName} ${PATIENTS[72].lastName}`, reason: "Hypertension Review", providerName: USERS[1].fullName },
  { id: "appt-0007", dayOffset: 3, startTime: "16:00", endTime: "16:30", patientName: `${PATIENTS[88].firstName} ${PATIENTS[88].lastName}`, reason: "Postnatal Check", providerName: USERS[3].fullName },
  { id: "appt-0008", dayOffset: 4, startTime: "11:30", endTime: "12:00", patientName: `${PATIENTS[95].firstName} ${PATIENTS[95].lastName}`, reason: "Malaria Follow-Up", providerName: USERS[4].fullName },
];