"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  BrainCircuit,
  Check,
  ChevronsUpDown,
  ClipboardList,
  Heart,
  HeartPulse,
  Info,
  Loader2,
  Network,
  Pencil,
  Plus,
  Save,
  Search,
  Stethoscope,
  Thermometer,
  Trash2,
  UserRound,
  Weight,
  Wind,
  X,
} from "lucide-react";
import { analyze } from "@/lib/diagnosis/engine";
import { buildMLEngine, cosineRerank } from "@/lib/diagnosis/ml";
import { api, type KnowledgeData } from "@/lib/api";
import type { Patient } from "@/types";
import { calculateAge } from "@/lib/format";
import type { DurationUnit, SeverityLevel, Vitals } from "@/types";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/session";

const SEVERITY_RANGES: Record<SeverityLevel, string> = {
  MILD: "37.2–37.7°C",
  MODERATE: "37.8–38.9°C",
  SEVERE: "> 39.0°C",
};

const SEVERITY_HINT: Record<SeverityLevel, string> = {
  MILD: "Recognized, minimal impact",
  MODERATE: "Interferes with daily activity",
  SEVERE: "Prevents normal function",
};

const PATTERNS = [
  "Onset gradual, peaking in evening",
  "Continuous / Unremitting",
  "Episodic / Quotidian spikes",
  "Step-ladder pattern (Typhoid trajectory)",
];

const CATEGORIES = ["All", "General", "Respiratory", "Gastrointestinal", "Neurological"] as const;

const STEP_TIPS: Record<number, string> = {
  0: "Choose a patient to begin, or register a new one from the catalog.",
  1: "Capture what vitals you can — readings outside the normal range are flagged automatically on the patient strip.",
  3: "Note chronic conditions and current medication; both feed the final review.",
  4: "Rule matches and the ML re-rank are computed as soon as at least one symptom is recorded.",
  5: "Review the ranked suggestions, confirm the diagnosis and record treatment before completing.",
};

interface SelectedSymptom {
  symptomId: string;
  severity: SeverityLevel;
  durationValue: number;
  durationUnit: DurationUnit;
  pattern: string;
  notes: string;
}

const SYMPTOM_DESC: Record<string, string> = {
  "sym-fever": "Elevated body temperature, chills sensation.",
  "sym-headache": "Frontal and retro-orbital throbbing tension.",
  "sym-chills": "Involuntary shivering and severe cold perception.",
  "sym-weakness": "Generalized malaise impacting normal ambulation.",
  "sym-vomiting": "Gastric contents expulsion, episodes frequency.",
  "sym-diarrhea": "Frequent loose or watery stools.",
  "sym-cough": "Non-productive, dry pharyngeal irritation.",
  "sym-abd-pain": "Epigastric or generalized cramp discomfort.",
  "sym-body-pain": "Myalgia across calves, lower back, or knees.",
  "sym-loss-appetite": "Reduced desire to eat, early satiety.",
  "sym-sweating": "Excessive perspiration, drenching episodes.",
  "sym-nausea": "Queasiness without immediate emesis.",
};

type VitalTone = "ok" | "abnormal";

interface VitalRange {
  tone: VitalTone;
  label: string;
}

function tempRange(t?: number | null): VitalRange {
  if (t == null) return { tone: "ok", label: "" };
  if (t >= 37.5) return { tone: "abnormal", label: " (Elevated)" };
  if (t < 36.0) return { tone: "abnormal", label: " (Low)" };
  return { tone: "ok", label: "" };
}

function bpRange(sys?: number | null, dia?: number | null): VitalRange {
  if (sys == null || dia == null) return { tone: "ok", label: "" };
  if (sys >= 140 || dia >= 90) return { tone: "abnormal", label: " (High)" };
  if (sys >= 130 || dia >= 80) return { tone: "abnormal", label: " (Above normal)" };
  if (sys >= 120 && dia < 80) return { tone: "abnormal", label: " (Elevated)" };
  if (sys < 90 || dia < 60) return { tone: "abnormal", label: " (Low)" };
  return { tone: "ok", label: "" };
}

function pulseRange(p?: number | null): VitalRange {
  if (p == null) return { tone: "ok", label: "" };
  if (p < 60) return { tone: "abnormal", label: " (Low)" };
  if (p > 100) return { tone: "abnormal", label: " (High)" };
  return { tone: "ok", label: "" };
}

function respRange(r?: number | null): VitalRange {
  if (r == null) return { tone: "ok", label: "" };
  if (r < 12) return { tone: "abnormal", label: " (Low)" };
  if (r > 20) return { tone: "abnormal", label: " (High)" };
  return { tone: "ok", label: "" };
}

function weightRange(w?: number | null): VitalRange {
  if (w == null) return { tone: "ok", label: "" };
  if (w < 40) return { tone: "abnormal", label: " (Low)" };
  if (w > 200) return { tone: "abnormal", label: " (High)" };
  return { tone: "ok", label: "" };
}

function vitalChipClass(tone: VitalTone): string {
  return tone === "abnormal"
    ? "inline-flex items-center gap-1.5 rounded-full bg-error-container px-2.5 py-1 font-label-sm font-semibold text-on-error-container"
    : "inline-flex items-center gap-1 rounded-full bg-surface-container-low px-2.5 py-1 font-label-sm text-on-surface";
}

export function ConsultationWizard({ consultationId }: { consultationId?: string }) {
  const router = useRouter();
  const session = useSession();

  const [PATIENTS, setPatients] = useState<Patient[]>([]);
  const [DISEASES, setDiseases] = useState<KnowledgeData["diseases"]>([]);
  const [RED_FLAGS, setRedFlags] = useState<KnowledgeData["redFlags"]>([]);
  const [SYMPTOMS, setSymptoms] = useState<KnowledgeData["symptoms"]>([]);
  const [SYMPTOM_NAME, setSymptomName] = useState<Record<string, string>>({});
  const [GUIDANCE, setGuidance] = useState<KnowledgeData["guidance"]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let mounted = true;
    Promise.all([api.knowledge(), api.patients()])
      .then(([knowledge, patients]) => {
        if (!mounted) return;
        setDiseases(knowledge.diseases);
        setRedFlags(knowledge.redFlags);
        setSymptoms(knowledge.symptoms);
        setSymptomName(knowledge.symptomName);
        setGuidance(knowledge.guidance);
        setPatients(patients.patients);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const STEPS = [
    { n: "01", label: "Patient", sub: `${PATIENTS.length} on roster` },
    { n: "02", label: "Vitals", sub: "Measurement" },
    { n: "03", label: "Symptoms", sub: "Recorded" },
    { n: "04", label: "Medical History", sub: "Chronic / Meds" },
    { n: "05", label: "Pre-Analysis", sub: "Rule Matches" },
    { n: "06", label: "Review & Rx", sub: "Final Disposition" },
  ] as const;

  const [step, setStep] = useState(0);
  const [patientId, setPatientId] = useState("");
  const [vitals, setVitals] = useState<Vitals>({
    temperature: null,
    bloodPressureSystolic: null,
    bloodPressureDiastolic: null,
    pulseRate: null,
    respiratoryRate: null,
    weight: null,
  });
  const [medicalHistory, setMedicalHistory] = useState("");
  const [currentMedication, setCurrentMedication] = useState("");
  const [finalDiagnosis, setFinalDiagnosis] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("All");
  const [selected, setSelected] = useState<Record<string, SelectedSymptom>>({});
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    if (!consultationId) return;
    let mounted = true;
    api
      .consultation(consultationId)
      .then((detail) => {
        if (!mounted) return;
        const c = detail.consultation;
        setPatientId(c.patientId);
        setVitals((prev) => ({ ...prev, ...c.vitals }));
        if (c.symptoms.length > 0) {
          const restored: Record<string, SelectedSymptom> = {};
          for (const s of c.symptoms) {
            restored[s.symptomId] = {
              symptomId: s.symptomId,
              severity: s.severity,
              durationValue: s.durationValue ?? 1,
              durationUnit: s.durationUnit ?? "DAYS",
              pattern: PATTERNS[0],
              notes: "",
            };
          }
          setSelected(restored);
          setActiveId(c.symptoms[0].symptomId);
        }
        setMedicalHistory(c.medicalHistory ?? "");
        setCurrentMedication(c.currentMedication ?? "");
        setFinalDiagnosis(c.finalDiagnosis ?? "");
        setStep(2);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [consultationId]);

  const patient = PATIENTS.find((p) => p.id === patientId) ?? PATIENTS[0];
  const selectedPatient = PATIENTS.find((p) => p.id === patientId) ?? null;
  const vitalsFilled = Object.values(vitals).filter((v) => v != null).length;

  const filtered = useMemo(
    () =>
      SYMPTOMS.filter(
        (s) =>
          (category === "All" || s.category === category) &&
          s.name.toLowerCase().includes(query.toLowerCase()),
      ),
    [query, category, SYMPTOMS],
  );

  const active = selected[activeId];

  const analysis = useMemo(() => {
    const symptomIds = Object.keys(selected);
    if (symptomIds.length === 0) return null;
    return analyze(
      { diseases: DISEASES, redFlags: RED_FLAGS },
      { symptomIds, vitals },
      { severityModifier: false, ruleVersion: "v1.0", symptomNames: SYMPTOM_NAME },
    );
  }, [selected, vitals, DISEASES, RED_FLAGS, SYMPTOM_NAME]);

  const mlEngine = useMemo(
    () => buildMLEngine(DISEASES, SYMPTOM_NAME),
    [DISEASES, SYMPTOM_NAME],
  );

  const mlCandidates = useMemo(() => {
    const symptomIds = Object.keys(selected);
    if (symptomIds.length === 0) return [];
    return cosineRerank(mlEngine, symptomIds);
  }, [mlEngine, selected]);

  function selectSymptom(symptomId: string) {
    setSelected((prev) => {
      if (prev[symptomId]) {
        const next = { ...prev };
        delete next[symptomId];
        if (activeId === symptomId) {
          const keys = Object.keys(next);
          setActiveId(keys[keys.length - 1]);
        }
        return next;
      }
      return {
        ...prev,
        [symptomId]: {
          symptomId,
          severity: "MODERATE",
          durationValue: 2,
          durationUnit: "DAYS",
          pattern: PATTERNS[0],
          notes: "",
        },
      };
    });
  }

  function updateActive(patch: Partial<SelectedSymptom>) {
    if (!active) return;
    setSelected((prev) => ({
      ...prev,
      [activeId]: { ...prev[activeId], ...patch },
    }));
  }

  function submit() {
    if (!session) {
      setSaveError("You must be signed in to start a consultation.");
      return;
    }
    if (!patient) return;
    setSaving(true);
    setSaveError("");
    const symptoms = Object.values(selected).map(
      ({ symptomId, severity, durationValue, durationUnit }) => ({
        symptomId,
        severity,
        durationValue,
        durationUnit,
      }),
    );
    const payload = {
      patientId: patient.id,
      providerId: session.id,
      facilityId: session.facilityId,
      vitals,
      medicalHistory: medicalHistory || undefined,
      currentMedication: currentMedication || undefined,
      symptoms,
      finalDiagnosis: finalDiagnosis || undefined,
      status: "REVIEW",
      startedAt: new Date().toISOString(),
    };
    const request = consultationId
      ? api.updateConsultation(consultationId, payload).then(({ id }) => id)
      : api.createConsultation(payload).then(({ id }) => id);
    request
      .then((id) => {
        router.push(`/diagnosis/${id}?fromWizard=1&patient=${patient.patientNumber}`);
      })
      .catch(() => {
        setSaveError("Failed to save the consultation. Please try again.");
        setSaving(false);
      });
  }

  function saveDraft() {
    if (!session) {
      setSaveError("You must be signed in to save a consultation.");
      return;
    }
    if (!patient) return;
    setSaving(true);
    setSaveError("");
    const symptoms = Object.values(selected).map(
      ({ symptomId, severity, durationValue, durationUnit }) => ({
        symptomId,
        severity,
        durationValue,
        durationUnit,
      }),
    );
    const payload = {
      patientId: patient.id,
      providerId: session.id,
      facilityId: session.facilityId,
      vitals,
      medicalHistory: medicalHistory || undefined,
      currentMedication: currentMedication || undefined,
      symptoms,
      status: "DRAFT",
      startedAt: new Date().toISOString(),
    };
    const request = consultationId
      ? api.updateConsultation(consultationId, payload).then(() => true)
      : api.createConsultation(payload).then(() => true);
    request
      .then(() => {
        router.push("/consultations");
      })
      .catch(() => {
        setSaveError("Failed to save the consultation. Please try again.");
        setSaving(false);
      });
  }

  const isLast = step === STEPS.length - 1;
  const nextLabel = isLast ? "Complete Consultation" : `Continue to ${STEPS[step + 1].label}`;

  if (!loading && (!patient || (SYMPTOMS.length === 0 && DISEASES.length === 0))) {
    return (
      <div className="rounded-xl border border-outline-variant bg-surface-container-lowest p-10 text-center">
        <p className="font-headline-md text-on-surface">Consultation unavailable</p>
        <p className="mt-1 font-body-sm text-on-surface-variant">
          Knowledge base could not be loaded. Please try again.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-flex items-center gap-1 rounded-lg bg-surface-container-low px-3 py-2 font-label-md text-on-surface"
        >
          <ArrowLeft className="h-4 w-4" /> Back to dashboard
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <p className="font-body-sm text-on-surface-variant">
          Loading knowledge base and patient roster...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-24">
      {/* STEP 1: Stepper */}
      <div className="w-full rounded-xl bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
          {STEPS.map((s, i) => (
            <div
              key={s.n}
              className="flex shrink-0 items-center gap-2"
            >
              {i === 0 ? null : (
                <div
                  className={cn(
                    "h-0.5 w-6 shrink-0",
                    i <= step ? "bg-secondary" : "bg-surface-container-high",
                  )}
                />
              )}
              <button
                type="button"
                onClick={() => i < step && setStep(i)}
                className={cn(
                  "flex items-center gap-2 text-left",
                  i === step
                    ? "rounded-full bg-primary-container px-3 py-1.5 shadow-sm"
                    : "cursor-pointer opacity-80",
                )}
              >
                <div
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-label-sm font-bold",
                    i < step
                      ? "bg-secondary text-on-secondary shadow-sm"
                      : i === step
                        ? "bg-secondary-container text-on-secondary-container"
                        : "bg-surface-container-high text-on-surface-variant",
                  )}
                >
                  {i < step ? <Check className="h-4 w-4" /> : s.n}
                </div>
                <div className={cn("flex flex-col", i === step && "pr-1")}>
                  <span
                    className={cn(
                      "font-label-sm whitespace-nowrap",
                      i === step
                        ? "font-bold uppercase tracking-wider text-on-primary"
                        : "font-medium text-on-surface",
                    )}
                  >
                    {s.label}
                  </span>
                  <span
                    className={cn(
                      "font-body-sm leading-none",
                      i === step ? "text-on-primary-container" : "text-on-surface-variant",
                    )}
                  >
                    {s.sub}
                  </span>
                </div>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* STEP 2: Patient context strip */}
      {step >= 1 && (
        <div className="sticky top-16 z-20 flex w-full flex-col justify-between gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-sm md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-container-high font-headline-sm font-bold text-primary">
                {patient.firstName[0]}
                {patient.lastName[0]}
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-2">
                  <span className="font-headline-sm text-on-surface">
                    {patient.firstName} {patient.lastName}
                  </span>
                  <span className="rounded bg-surface-container px-1.5 py-0.5 font-code-metric text-on-surface-variant">
                    {patient.patientNumber}
                  </span>
                </div>
                <span className="font-body-sm text-on-surface-variant">
                  {calculateAge(patient.dateOfBirth)} yrs • {patient.gender} •{" "}
                  {patient.bloodGroup} • Walk-in Triage
                </span>
              </div>
            </div>
            <div className="hidden h-8 w-px bg-surface-container-high xl:block" />
            <div className="flex min-h-16 flex-wrap content-start items-start gap-2">
              {tempRange(vitals.temperature).tone === "abnormal" ? (
                <span className={vitalChipClass("abnormal")}>
                  <Thermometer className="h-3.5 w-3.5" />
                  Temp: {vitals.temperature ?? "—"}°C
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
                  <span className="font-normal opacity-90">
                    {tempRange(vitals.temperature).label}
                  </span>
                </span>
              ) : (
                <span className={vitalChipClass("ok")}>
                  <Thermometer className="h-3.5 w-3.5 text-on-surface-variant" />
                  Temp: {vitals.temperature ?? "—"}°C
                  <span className="font-medium text-secondary">✓</span>
                </span>
              )}
              {bpRange(vitals.bloodPressureSystolic, vitals.bloodPressureDiastolic).tone === "abnormal" ? (
                <span className={vitalChipClass("abnormal")}>
                  <Heart className="h-3.5 w-3.5" />
                  BP: {vitals.bloodPressureSystolic ?? "—"}/
                  {vitals.bloodPressureDiastolic ?? "—"} mmHg
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
                  <span className="font-normal opacity-90">
                    {bpRange(vitals.bloodPressureSystolic, vitals.bloodPressureDiastolic).label}
                  </span>
                </span>
              ) : (
                <span className={vitalChipClass("ok")}>
                  <Heart className="h-3.5 w-3.5 text-on-surface-variant" />
                  BP: {vitals.bloodPressureSystolic ?? "—"}/
                  {vitals.bloodPressureDiastolic ?? "—"} mmHg
                  <span className="font-medium text-secondary">✓</span>
                </span>
              )}
              {pulseRange(vitals.pulseRate).tone === "abnormal" ? (
                <span className={vitalChipClass("abnormal")}>
                  <HeartPulse className="h-3.5 w-3.5" />
                  Pulse: {vitals.pulseRate ?? "—"} bpm
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
                  <span className="font-normal opacity-90">
                    {pulseRange(vitals.pulseRate).label}
                  </span>
                </span>
              ) : (
                <span className={vitalChipClass("ok")}>
                  <HeartPulse className="h-3.5 w-3.5 text-on-surface-variant" />
                  Pulse: {vitals.pulseRate ?? "—"} bpm
                  <span className="font-medium text-secondary">✓</span>
                </span>
              )}
              {respRange(vitals.respiratoryRate).tone === "abnormal" ? (
                <span className={vitalChipClass("abnormal")}>
                  <Wind className="h-3.5 w-3.5" />
                  Resp: {vitals.respiratoryRate ?? "—"}/min
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
                  <span className="font-normal opacity-90">
                    {respRange(vitals.respiratoryRate).label}
                  </span>
                </span>
              ) : (
                <span className={vitalChipClass("ok")}>
                  <Wind className="h-3.5 w-3.5 text-on-surface-variant" />
                  Resp: {vitals.respiratoryRate ?? "—"}/min
                  <span className="font-medium text-secondary">✓</span>
                </span>
              )}
              {weightRange(vitals.weight).tone === "abnormal" ? (
                <span className={vitalChipClass("abnormal")}>
                  <Weight className="h-3.5 w-3.5" />
                  Weight: {vitals.weight ?? "—"} kg
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-error" />
                  <span className="font-normal opacity-90">
                    {weightRange(vitals.weight).label}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-container-low px-2.5 py-1 font-label-sm text-on-surface">
                  <Weight className="h-3.5 w-3.5 text-on-surface-variant" />
                  Weight: {vitals.weight ?? "—"} kg
                  <span className="font-medium text-secondary">✓</span>
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: Main workspace */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Left: catalog (7 cols) */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {step === 0 && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <UserRound className="h-5 w-5 text-secondary" />
                <span className="font-headline-sm text-on-surface">
                  Select Patient for Triage
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {PATIENTS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPatientId(p.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 text-left shadow-sm transition-all",
                      patientId === p.id
                        ? "border-secondary bg-secondary-container/20"
                        : "border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low",
                    )}
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container font-label-sm font-bold text-on-primary-container">
                      {p.firstName[0]}
                      {p.lastName[0]}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-headline-sm truncate text-on-surface">
                        {p.firstName} {p.lastName}
                      </p>
                      <p className="font-code-metric text-on-surface-variant">
                        {p.patientNumber} • {calculateAge(p.dateOfBirth)}y {p.gender[0]}
                      </p>
                    </div>
                    {patientId === p.id && (
                      <Check className="h-4 w-4 shrink-0 text-secondary" />
                    )}
                  </button>
                ))}
              </div>
              <Link
                href="/patients/new"
                className="inline-flex items-center gap-1 rounded-lg border border-outline-variant px-3 py-2 text-sm text-on-surface transition-colors hover:bg-surface-container-low"
              >
                <Plus className="h-4 w-4" />
                Or register a new patient
              </Link>
            </div>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
              <span className="font-headline-sm text-on-surface">
                Record Vitals
              </span>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Temperature (°C)
                  </span>
                  <input
                    type="number"
                    step="0.1"
                    value={vitals.temperature ?? ""}
                    onChange={(e) =>
                      setVitals((v) => ({ ...v, temperature: e.target.value ? Number(e.target.value) : null }))
                    }
                    className="mt-1 h-10 w-full rounded-lg bg-surface-container-low px-3 font-code-metric text-on-surface focus:bg-surface-container-lowest focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Systolic BP
                  </span>
                  <input
                    type="number"
                    value={vitals.bloodPressureSystolic ?? ""}
                    onChange={(e) =>
                      setVitals((v) => ({ ...v, bloodPressureSystolic: e.target.value ? Number(e.target.value) : null }))
                    }
                    className="mt-1 h-10 w-full rounded-lg bg-surface-container-low px-3 font-code-metric text-on-surface focus:bg-surface-container-lowest focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Diastolic BP
                  </span>
                  <input
                    type="number"
                    value={vitals.bloodPressureDiastolic ?? ""}
                    onChange={(e) =>
                      setVitals((v) => ({ ...v, bloodPressureDiastolic: e.target.value ? Number(e.target.value) : null }))
                    }
                    className="mt-1 h-10 w-full rounded-lg bg-surface-container-low px-3 font-code-metric text-on-surface focus:bg-surface-container-lowest focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Pulse (bpm)
                  </span>
                  <input
                    type="number"
                    value={vitals.pulseRate ?? ""}
                    onChange={(e) =>
                      setVitals((v) => ({ ...v, pulseRate: e.target.value ? Number(e.target.value) : null }))
                    }
                    className="mt-1 h-10 w-full rounded-lg bg-surface-container-low px-3 font-code-metric text-on-surface focus:bg-surface-container-lowest focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Respiratory rate
                  </span>
                  <input
                    type="number"
                    value={vitals.respiratoryRate ?? ""}
                    onChange={(e) =>
                      setVitals((v) => ({ ...v, respiratoryRate: e.target.value ? Number(e.target.value) : null }))
                    }
                    className="mt-1 h-10 w-full rounded-lg bg-surface-container-low px-3 font-code-metric text-on-surface focus:bg-surface-container-lowest focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Weight (kg)
                  </span>
                  <input
                    type="number"
                    value={vitals.weight ?? ""}
                    onChange={(e) =>
                      setVitals((v) => ({ ...v, weight: e.target.value ? Number(e.target.value) : null }))
                    }
                    className="mt-1 h-10 w-full rounded-lg bg-surface-container-low px-3 font-code-metric text-on-surface focus:bg-surface-container-lowest focus:outline-none"
                  />
                </label>
              </div>
            </div>
          )}

          {step === 2 && (
            <>
              <div className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-secondary" />
                    <span className="font-headline-sm text-on-surface">
                      Clinical Symptom Catalog
                    </span>
                  </div>
                  <span className="rounded-full bg-secondary-container px-2 py-0.5 font-label-sm font-semibold text-on-secondary-container">
                    {Object.keys(selected).length} Selected
                  </span>
                </div>
                <div className="relative w-full">
                  <Search className="absolute left-3 top-2.5 h-5 w-5 text-on-surface-variant" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search symptoms (e.g. fever, headache, cough, abdominal pain)..."
                    className="h-10 w-full rounded-lg bg-surface-container-low pl-10 pr-3 font-body-sm text-on-surface shadow-sm transition-colors placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCategory(c)}
                      className={cn(
                        "whitespace-nowrap rounded-full px-3 py-1 font-label-sm shadow-sm transition-colors",
                        category === c
                          ? "bg-primary-container text-on-primary-container"
                          : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container",
                      )}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {filtered.map((s) => {
                  const isSel = Boolean(selected[s.id]);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => selectSymptom(s.id)}
                      className={cn(
                        "relative rounded-xl bg-surface-container-lowest p-4 text-left shadow-sm transition-all",
                        isSel
                          ? "cursor-pointer hover:shadow-md"
                          : "cursor-pointer hover:bg-surface-container-low",
                      )}
                    >
                      <div className="mb-2 flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <div
                            className={cn(
                              "flex h-5 w-5 items-center justify-center rounded",
                              isSel
                                ? "bg-secondary text-on-secondary"
                                : "bg-surface-container-high text-transparent",
                            )}
                          >
                            {isSel ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Plus className="h-3.5 w-3.5" />
                            )}
                          </div>
                          <span className="font-label-lg font-semibold text-on-surface">
                            {s.name}
                          </span>
                        </div>
                        {activeId === s.id ? (
                          <span className="rounded-full bg-error-container px-2 py-0.5 font-label-sm font-semibold text-on-error-container">
                            Active Edit
                          </span>
                        ) : isSel ? (
                          <BadgeCheck className="h-4 w-4 text-secondary" />
                        ) : (
                          <span className="rounded-full bg-surface-container-low px-2 py-0.5 font-label-sm text-on-surface-variant">
                            + Add
                          </span>
                        )}
                      </div>
                      <p className="mb-2 font-body-sm text-on-surface-variant">
                        {SYMPTOM_DESC[s.id] ?? s.description}
                      </p>
                      {isSel && (
                        <div className="flex items-center gap-1.5">
                          <span
                            className={cn(
                              "rounded px-2 py-0.5 font-label-sm font-medium",
                              selected[s.id].severity === "SEVERE"
                                ? "bg-error-container font-semibold text-on-error-container"
                                : "bg-surface-container text-on-surface",
                            )}
                          >
                            {selected[s.id].severity}
                          </span>
                          <span className="font-label-sm text-on-surface-variant">•</span>
                          <span className="rounded bg-surface-container px-2 py-0.5 font-label-sm font-medium text-on-surface">
                            {selected[s.id].durationValue}{" "}
                            {selected[s.id].durationUnit.toLowerCase()}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 rounded-xl bg-surface-container-low p-4 text-on-surface-variant">
                <Info className="h-5 w-5 shrink-0 text-secondary" />
                <span className="font-body-sm">
                  Selecting a symptom transfers it to the configuration editor
                  on the right for precise severity grading and duration
                  modeling.
                </span>
              </div>
            </>
          )}

          {step === 3 && (
            <div className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
              <span className="font-headline-sm text-on-surface">
                Medical History
              </span>
              <label className="block">
                <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                  Chronic Conditions &amp; Past Illness
                </span>
                <textarea
                  rows={3}
                  value={medicalHistory}
                  onChange={(e) => setMedicalHistory(e.target.value)}
                  placeholder={patient.existingConditions || "No significant past illness..."}
                  className="mt-1 w-full resize-none rounded-lg bg-surface-container-low p-3 font-body-sm text-on-surface shadow-sm placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                  Current Medication
                </span>
                <textarea
                  rows={2}
                  value={currentMedication}
                  onChange={(e) => setCurrentMedication(e.target.value)}
                  placeholder="List current medications with dosage..."
                  className="mt-1 w-full resize-none rounded-lg bg-surface-container-low p-3 font-body-sm text-on-surface shadow-sm placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
                />
              </label>
              {patient.allergies && (
                <div className="flex items-center gap-2 rounded-lg bg-error-container/60 p-3 text-on-error-container">
                  <Info className="h-4 w-4 shrink-0" />
                  <span className="font-body-sm">
                    <strong>Allergy on record:</strong> {patient.allergies}
                  </span>
                </div>
              )}
            </div>
          )}

          {step === 4 && (
            <div className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5 text-secondary" />
                <span className="font-headline-sm text-on-surface">
                  Pre-Analysis — Rule Matches
                </span>
              </div>
              <p className="font-body-sm text-on-surface-variant">
                Deterministic weighted-rule analysis over{" "}
                {analysis?.analyzedSymptoms ?? 0} recorded symptom(s). The match
                score is a configurable knowledge-based score, not a calibrated
                medical probability.
              </p>
              {analysis?.results.map((r) => (
                <div key={r.diseaseId} className="flex flex-col gap-1.5 rounded-lg border border-outline-variant p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-headline-sm text-on-surface">
                      {r.diseaseName}
                      <span className="ml-2 font-body-sm font-normal text-on-surface-variant">
                        {r.diseaseCategory}
                      </span>
                    </span>
                    <span className="font-label-lg font-bold text-secondary">
                      {r.matchScore}% match
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className={cn("h-2 rounded-full", r.matchScore >= 60 ? "bg-secondary" : "bg-outline-variant")}
                      style={{ width: `${r.matchScore}%` }}
                    />
                  </div>
                  <p className="font-body-sm text-on-surface-variant">
                    Matched: {r.supporting.map((s) => s.symptomName).join(", ") || "—"}
                  </p>
                </div>
              ))}

              <div className="flex items-center gap-2">
                <Network className="h-5 w-5 text-primary" />
                <span className="font-headline-sm text-on-surface">
                  ML Second Opinion — TF-IDF Similarity
                </span>
              </div>
              <p className="font-body-sm text-on-surface-variant">
                Offline text-retrieval similarity re-ranking over the same clinical
                knowledge base. Rare, discriminative symptoms are up-weighted via
                inverse document frequency. Experimental — not a calibrated medical
                probability, and the provider retains the final call.
              </p>
              {mlCandidates.length === 0 ? (
                <p className="font-body-sm text-on-surface-variant">
                  Select at least one symptom to compute similar-feature ranking.
                </p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {mlCandidates.map((c) => {
                    const ruleMatch = analysis?.results.find(
                      (r) => r.diseaseId === c.diseaseId,
                    )?.matchScore;
                    return (
                      <div
                        key={c.diseaseId}
                        className={cn(
                          "flex flex-col gap-1.5 rounded-lg border p-3.5",
                          c.rank === 1
                            ? "border-primary/40 bg-primary-container/20"
                            : "border-outline-variant",
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-headline-sm text-on-surface">
                            ML #{c.rank} · {c.diseaseName}
                            <span className="ml-2 font-body-sm font-normal text-on-surface-variant">
                              {c.diseaseCategory}
                            </span>
                          </span>
                          <span className="font-label-lg font-bold text-primary">
                            {(c.cosine * 100).toFixed(1)}% sim
                          </span>
                        </div>
                        <p className="font-body-sm text-on-surface-variant">
                          {ruleMatch !== undefined
                            ? `Rule engine: ${ruleMatch}% match`
                            : "Not ranked by rule engine"}
                          {" · "}
                          Discriminative:{" "}
                          {c.contributions
                            .filter((x) => x.matched)
                            .slice(0, 4)
                            .map((x) => x.symptomName)
                            .join(", ") || "—"}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
              {analysis?.redFlags.length ? (
                <div className="flex flex-col gap-2 rounded-lg bg-error-container/40 p-3.5">
                  <span className="font-label-sm font-bold uppercase tracking-wider text-on-error-container">
                    Red Flags ({analysis.redFlags.length})
                  </span>
                  {analysis.redFlags.map((rf) => (
                    <div key={rf.id} className="flex items-start gap-2 text-on-error-container">
                      <Info className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <p className="font-body-sm font-semibold">{rf.name}</p>
                        <p className="font-body-sm opacity-90">{rf.reason}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-body-sm text-on-surface-variant">
                  No red flags triggered by current symptom set.
                </p>
              )}
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-5 shadow-sm">
              <span className="font-headline-sm text-on-surface">
                Review &amp; Final Disposition
              </span>
              <div className="flex flex-col gap-2 rounded-lg bg-surface-container-low p-4">
                <span className="font-body-sm text-on-surface-variant">
                  Selected symptoms ({Object.keys(selected).length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {Object.values(selected).map((s) => (
                    <span
                      key={s.symptomId}
                      className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-lowest px-2.5 py-1 font-label-sm text-on-surface"
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          s.severity === "SEVERE"
                            ? "bg-error"
                            : s.severity === "MODERATE"
                              ? "bg-secondary"
                              : "bg-outline",
                        )}
                      />
                      {SYMPTOMS.find((x) => x.id === s.symptomId)?.name}
                      <span className="text-on-surface-variant">
                        • {s.severity} ({s.durationValue}d)
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                  Final Diagnosis
                </span>
                <select
                  value={finalDiagnosis}
                  onChange={(e) => setFinalDiagnosis(e.target.value)}
                  className="mt-1 h-10 w-full cursor-pointer appearance-none rounded-lg bg-surface-container-low px-3 pr-8 font-body-sm text-on-surface focus:bg-surface-container-lowest focus:outline-none"
                >
                  <option value="">Select the provisional diagnosis...</option>
                  {DISEASES.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({analysis?.results.find((r) => r.diseaseId === d.id)?.matchScore ?? "—"}%)
                    </option>
                  ))}
                  <option value="OTHER">Other — not listed</option>
                </select>
              </label>

              <label className="block">
                <span className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                  Management Notes
                </span>
                <textarea
                  rows={3}
                  placeholder="Prescription and follow-up instructions..."
                  className="mt-1 w-full resize-none rounded-lg bg-surface-container-low p-3 font-body-sm text-on-surface shadow-sm placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
                />
              </label>

              {(() => {
                const disease = DISEASES.find((d) => d.name === finalDiagnosis);
                const guidance = disease
                  ? GUIDANCE.find((g) => g.diseaseId === disease.id)
                  : undefined;
                if (!guidance) return null;
                return (
                  <div className="flex flex-col gap-2 rounded-lg bg-primary-container p-4">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-4 w-4 text-on-primary-container" />
                      <span className="font-label-sm font-semibold uppercase tracking-wider text-on-primary-container">
                        Decision Support Guidance — {guidance.title}
                      </span>
                    </div>
                    <p className="font-body-sm text-on-surface">
                      {guidance.description}
                    </p>
                    {guidance.warning && (
                      <p className="rounded-md bg-error-container px-2.5 py-1.5 font-body-sm text-on-error-container">
                        {guidance.warning}
                      </p>
                    )}
                    {guidance.requiresReferral && (
                      <p className="font-label-sm text-error">
                        This condition requires referral — arrange one before
                        discharge.
                      </p>
                    )}
                  </div>
                );
              })()}

              {analysis?.redFlags.some((rf) => rf.severity === "CRITICAL") && (
                <div className="flex items-start gap-2 rounded-lg bg-error-container p-3.5 text-on-error-container">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <p className="font-body-sm">
                    Critical red flags present — arrange urgent referral after
                    finalizing this consultation.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: config panel (5 cols) — symptoms step */}
        {step === 2 && !active && (
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest p-10 text-center">
              <ClipboardList className="h-8 w-8 text-on-surface-variant" />
              <span className="font-headline-sm text-on-surface">
                No symptom selected
              </span>
              <span className="font-body-sm text-on-surface-variant">
                Choose a symptom from the catalog to configure its severity,
                duration and pattern.
              </span>
            </div>
          </div>
        )}
        {step === 2 && active && (
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="sticky top-16 flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
              <div className="flex items-center justify-between pb-1">
                <div className="flex flex-col">
                  <span className="font-headline-sm text-on-surface">
                    Symptom Details
                  </span>
                  <span className="font-body-sm text-on-surface-variant">
                    Configure parameters for active item
                  </span>
                </div>
                <span className="rounded-full bg-primary-container px-2.5 py-1 font-label-sm font-semibold text-on-primary-container">
                  {Object.keys(selected).length} Active
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-surface-container-low p-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-error-container text-on-error-container">
                    <Thermometer className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label-lg font-bold text-on-surface">
                      {SYMPTOMS.find((s) => s.id === activeId)?.name ?? ""}
                      <span className="ml-1 font-normal text-on-surface-variant">
                        ({active.severity} /{" "}
                        {active.pattern.split(",")[0]})
                      </span>
                    </span>
                    <span className="font-body-sm text-on-surface-variant">
                      Category: {SYMPTOMS.find((s) => s.id === activeId)?.category}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => selectSymptom(activeId)}
                  className="rounded p-1 text-on-surface-variant transition-colors hover:bg-error-container hover:text-error"
                  title={`Remove ${SYMPTOMS.find((s) => s.id === activeId)?.name}`}
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>

              <div className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Severity Level
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["MILD", "MODERATE", "SEVERE"] as const).map((sev) => (
                      <button
                        key={sev}
                        type="button"
                        onClick={() => updateActive({ severity: sev })}
                        className={cn(
                          "flex flex-col items-center gap-0.5 rounded-lg py-2 text-center transition-colors",
                          active.severity === sev
                            ? "bg-secondary text-on-secondary shadow-sm"
                            : "bg-surface-container-low text-on-surface hover:bg-surface-container",
                        )}
                      >
                        <span
                          className={cn(
                            "font-label-sm",
                            active.severity === sev && "font-bold",
                          )}
                        >
                          {active.severity === sev && (
                            <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-surface-container-lowest align-middle" />
                          )}
                          {sev.charAt(0) + sev.slice(1).toLowerCase()}
                        </span>
                        <span
                          className={cn(
                            "text-[11px]",
                            active.severity === sev
                              ? "font-body-sm text-on-secondary opacity-90"
                              : "font-body-sm text-on-surface-variant",
                          )}
                        >
                          {SYMPTOMS.find((s) => s.id === activeId)?.name === "Fever"
                            ? SEVERITY_RANGES[sev]
                            : SEVERITY_HINT[sev]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Duration Since Onset
                  </label>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-5">
                      <input
                        type="number"
                        min={1}
                        max={90}
                        value={active.durationValue}
                        onChange={(e) =>
                          updateActive({ durationValue: Number(e.target.value) || 1 })
                        }
                        className="h-10 w-full rounded-lg bg-surface-container-low px-3 text-center font-code-metric text-on-surface shadow-sm focus:bg-surface-container-lowest focus:outline-none"
                      />
                    </div>
                    <div className="col-span-7">
                      <select
                        value={active.durationUnit}
                        onChange={(e) =>
                          updateActive({ durationUnit: e.target.value as DurationUnit })
                        }
                        className="h-10 w-full cursor-pointer rounded-lg bg-surface-container-low px-3 font-body-sm text-on-surface shadow-sm focus:bg-surface-container-lowest focus:outline-none"
                      >
                        <option value="HOURS">Hours</option>
                        <option value="DAYS">Days</option>
                        <option value="WEEKS">Weeks</option>
                        <option value="MONTHS">Months</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Pattern &amp; Progression
                  </label>
                  <div className="relative w-full">
                    <select
                      value={active.pattern}
                      onChange={(e) => updateActive({ pattern: e.target.value })}
                      className="h-10 w-full cursor-pointer appearance-none rounded-lg bg-surface-container-low pl-3 pr-10 font-body-sm text-on-surface shadow-sm focus:bg-surface-container-lowest focus:outline-none"
                    >
                      {PATTERNS.map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                    <ChevronsUpDown className="pointer-events-none absolute right-3 top-2.5 text-on-surface-variant" />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="font-label-sm font-semibold uppercase tracking-wider text-on-surface">
                    Clinical Observations
                  </label>
                  <textarea
                    rows={3}
                    value={active.notes}
                    onChange={(e) => updateActive({ notes: e.target.value })}
                    placeholder="Note aggravating factors, relieving measures..."
                    className="w-full resize-none rounded-lg bg-surface-container-low p-3 font-body-sm text-on-surface shadow-sm placeholder:text-on-surface-variant focus:bg-surface-container-lowest focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5 pt-0.5">
                <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                  Other Recorded Symptoms
                </span>
                <div className="flex flex-col gap-1.5">
                  {Object.values(selected)
                    .filter((s) => s.symptomId !== activeId)
                    .map((s) => (
                      <div
                        key={s.symptomId}
                        className="flex items-center justify-between rounded-lg bg-surface-container-low p-2 transition-colors hover:bg-surface-container"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              s.severity === "SEVERE"
                                ? "bg-error"
                                : s.severity === "MODERATE"
                                  ? "bg-secondary"
                                  : "bg-outline",
                            )}
                          />
                          <span className="font-label-sm font-semibold text-on-surface">
                            {SYMPTOMS.find((x) => x.id === s.symptomId)?.name}
                          </span>
                          <span className="font-body-sm text-on-surface-variant">
                            • {s.severity} ({s.durationValue}
                            {s.durationUnit === "HOURS" ? "h" : "d"})
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setActiveId(s.symptomId)}
                            className="rounded p-1 text-on-surface-variant transition-colors hover:text-primary"
                            title="Edit this symptom"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => selectSymptom(s.symptomId)}
                            className="rounded p-1 text-on-surface-variant transition-colors hover:text-error"
                            title="Remove"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              <div className="flex items-start gap-1.5 rounded-lg bg-secondary-container/30 p-3 text-on-secondary-container">
                <BrainCircuit className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <div className="flex flex-col">
                  <span className="font-label-sm font-semibold">
                    DSS Early Correlation
                  </span>
                  <p className="font-body-sm leading-snug">
                    Presenting symptoms trigger an Acute Febrile Illness
                    differential pathway.{" "}
                    {DISEASES.length * 2} ICD rules awaiting medical history
                    input before full analysis.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {step !== 2 && (
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="sticky top-16 flex flex-col gap-4 rounded-xl bg-surface-container-lowest p-4 shadow-sm">
              <div className="flex items-center justify-between pb-1">
                <div className="flex flex-col">
                  <span className="font-headline-sm text-on-surface">
                    Session Summary
                  </span>
                  <span className="font-body-sm text-on-surface-variant">
                    Live snapshot of this consultation
                  </span>
                </div>
                <ClipboardList className="h-5 w-5 text-secondary" />
              </div>
              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2">
                  <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Patient
                  </span>
                  <span className="font-label-sm font-semibold text-on-surface">
                    {selectedPatient
                      ? `${selectedPatient.firstName} ${selectedPatient.lastName}`
                      : "Not selected yet"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2">
                  <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Vitals
                  </span>
                  <span className="font-label-sm font-semibold text-on-surface">
                    {vitalsFilled}/6 recorded
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2">
                  <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Symptoms
                  </span>
                  <span className="font-label-sm font-semibold text-on-surface">
                    {Object.keys(selected).length} selected
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2">
                  <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Medical history
                  </span>
                  <span className="font-label-sm font-semibold text-on-surface">
                    {medicalHistory ? "Recorded" : "Not entered"}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-surface-container-low px-3 py-2">
                  <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                    Current step
                  </span>
                  <span className="font-label-sm font-semibold text-on-surface">
                    {STEPS[step].label}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg bg-primary-container/40 p-3">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="font-body-sm text-on-surface-variant">
                  {STEP_TIPS[step] ?? "Complete the current step to continue."}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STEP 4: Sticky footer */}
      <div className="fixed bottom-4 left-0 right-0 z-30 mx-auto flex w-full max-w-[1560px] flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-surface-container-lowest p-3.5 shadow-lg">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={saveDraft}
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-surface-container-low px-3 py-2 font-label-md text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="h-4.5 w-4.5 animate-spin" />
            ) : (
              <Save className="h-4.5 w-4.5" />
            )}
            Save Draft &amp; Exit
          </button>
          <span className="hidden font-body-sm text-on-surface-variant xl:inline">
            {saveError
              ? "Failed to save. Please retry."
              : "Data is saved when you click Save Draft or Complete."}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0}
            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-surface-container-low px-3 py-2 font-label-md text-on-surface transition-colors hover:bg-surface-container disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {step === 0 ? "Start" : STEPS[step - 1].label}
          </button>
          <button
            type="button"
            onClick={() => (isLast ? submit() : setStep((s) => Math.min(STEPS.length - 1, s + 1)))}
            disabled={(step === 4 && Object.keys(selected).length === 0) || saving}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-on-primary shadow-[0_0_10px_rgba(220,38,38,0.3)] transition-all hover:bg-error active:scale-95"
          >
            <div className="flex flex-col text-right">
              <span className="font-label-lg font-bold">
                {isLast && saving ? (
                  "Saving..."
                ) : (
                  nextLabel
                )}
              </span>
              <span className="text-[11px] leading-none text-on-primary-container">
                Step {step + 1} of {STEPS.length} • {patient.patientNumber}
              </span>
            </div>
            {saving ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Stethoscope className="h-5 w-5 text-secondary-container" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}