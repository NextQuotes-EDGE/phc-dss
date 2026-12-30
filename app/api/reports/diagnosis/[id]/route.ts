import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  getAllGuidance,
  getConsultationViewById,
  getPatientById,
  getProviderName,
  getSymptomNames,
} from "@/lib/db";
import { getAllDiseases } from "@/lib/db/repositories/diseases";
import { getAllRedFlags } from "@/lib/db/repositories/red-flags";
import { buildDiagnosisReportPdf } from "@/lib/diagnosis-report-pdf";
import { requireRoles, unauthorized } from "@/lib/auth";
import { analyze } from "@/lib/diagnosis/engine";
import { buildMLEngine, cosineRerank } from "@/lib/diagnosis/ml";
import { calculateAge } from "@/lib/format";
import type { Disease, RedFlag } from "@/types";

export const dynamic = "force-dynamic";

const ALL_ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();

  const { id } = await params;
  const consultation = await getConsultationViewById(id);
  if (!consultation) {
    return NextResponse.json({ error: "Consultation not found" }, { status: 404 });
  }

  if (auth.user.role === "HEALTH_WORKER" && consultation.providerId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [patient, providerName] = await Promise.all([
    getPatientById(consultation.patientId),
    getProviderName(consultation.providerId),
  ]);
  if (!patient) {
    return NextResponse.json({ error: "Patient not found" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    finalDiagnosis?: string;
    notes?: string;
  };

  const [diseases, redFlags, symptomName, guidance] = await Promise.all([
    getAllDiseases() as Promise<Disease[]>,
    getAllRedFlags() as Promise<RedFlag[]>,
    getSymptomNames(),
    getAllGuidance(),
  ]);

  const symptomIds = consultation.symptoms.map((s) => s.symptomId);
  const analysis = analyze(
    { diseases, redFlags },
    { symptomIds, vitals: consultation.vitals },
    { severityModifier: false, ruleVersion: "v1.0", symptomNames: symptomName },
  );
  const mlEngine = buildMLEngine(diseases, symptomName);
  const mlCandidates = cosineRerank(mlEngine, symptomIds);

  const ranking = (analysis?.results ?? [])
    .slice(0, 3)
    .map((r, i) => ({
      rank: i + 1,
      diseaseName: r.diseaseName,
      category: r.diseaseCategory,
      matchScore: r.matchScore,
      supporting: r.supporting.map((s) => ({
        name: s.symptomName,
        weight: s.weight,
        contribution: s.contribution,
      })),
      missing: (r.missing ?? []).map((s) => ({ name: s.symptomName })),
    }));

  const top = analysis?.results?.[0];
  const g = guidance.find((x) => x.diseaseId === top?.diseaseId);

  const vitalsOut: { label: string; value: string }[] = [];
  const v = consultation.vitals;
  if (v.temperature != null) vitalsOut.push({ label: "TEMP", value: `${v.temperature} C` });
  if (v.bloodPressureSystolic != null && v.bloodPressureDiastolic != null) {
    vitalsOut.push({ label: "BP", value: `${v.bloodPressureSystolic}/${v.bloodPressureDiastolic}` });
  }
  if (v.pulseRate != null) vitalsOut.push({ label: "PULSE", value: `${v.pulseRate} bpm` });
  if (v.respiratoryRate != null) vitalsOut.push({ label: "RESP", value: `${v.respiratoryRate} /min` });
  if (v.weight != null) vitalsOut.push({ label: "WEIGHT", value: `${v.weight} kg` });

  const pdf = buildDiagnosisReportPdf({
    patient: {
      patientNumber: patient.patientNumber,
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      age: calculateAge(patient.dateOfBirth),
      gender: patient.gender,
      bloodGroup: patient.bloodGroup,
      allergies: patient.allergies,
    },
    consultation: {
      id: consultation.id,
      status: consultation.status,
      startedAt: consultation.startedAt,
      providerName,
      symptoms: consultation.symptoms.map((s) => ({
        name: symptomName[s.symptomId] ?? s.symptomId,
        severity: s.severity,
        duration: s.durationValue
          ? `${s.durationValue} ${String(s.durationUnit ?? "days").toLowerCase()}`
          : undefined,
      })),
      vitals: vitalsOut,
      redFlags: (consultation.redFlags ?? []).map((rf) => `${rf.name} - ${rf.reason}`),
    },
    finalDiagnosis: String(body.finalDiagnosis ?? consultation.finalDiagnosis ?? ""),
    notes: String(body.notes ?? ""),
    ranking,
    ml: mlCandidates.length
      ? mlCandidates.map((c) => ({
          rank: c.rank,
          diseaseName: c.diseaseName,
          cosine: c.cosine,
        }))
      : undefined,
    guidance: top && g
      ? {
          diseaseName: top.diseaseName,
          description: g.description ?? "",
          warning: g.warning ?? "",
        }
      : null,
  });

  return new Response(pdf, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="phc-dss-diagnosis-report-${id}.pdf"`,
    },
  });
}