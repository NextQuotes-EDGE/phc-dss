import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { ConsultationSymptom, Vitals } from "@/types";
import {
  getAllDiseases,
  getAllGuidance,
  getAllRedFlags,
  getConsultationViewById,
  getPatientById,
  getProviderName,
  getSymptomNames,
  updateConsultation,
} from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALL_ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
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

  const [patient, providerName, diseases, redFlags, symptomName, guidance] =
    await Promise.all([
      getPatientById(consultation.patientId),
      getProviderName(consultation.providerId),
      getAllDiseases(),
      getAllRedFlags(),
      getSymptomNames(),
      getAllGuidance(),
    ]);

  return NextResponse.json({
    consultation,
    patient,
    providerName,
    diseases,
    redFlags,
    symptomName,
    guidance,
  });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();

  const { id } = await params;
  const existing = await getConsultationViewById(id);
  if (!existing) {
    return NextResponse.json({ error: "Consultation not found" }, { status: 404 });
  }

  if (auth.user.role === "HEALTH_WORKER" && existing.providerId !== auth.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = (await request.json()) as {
    patientId?: string;
    vitals?: Vitals;
    medicalHistory?: string;
    currentMedication?: string;
    symptoms?: ConsultationSymptom[];
    finalDiagnosis?: string;
    status?: string;
  };

  await updateConsultation(id, {
    patientId: body.patientId ?? existing.patientId,
    providerId: existing.providerId,
    facilityId: existing.facilityId,
    vitals: body.vitals ?? existing.vitals,
    medicalHistory: body.medicalHistory ?? existing.medicalHistory,
    currentMedication: body.currentMedication ?? existing.currentMedication,
    symptoms: (body.symptoms ?? existing.symptoms).map((s) => ({
      symptomId: s.symptomId,
      severity: s.severity,
      durationValue: s.durationValue ?? 1,
      durationUnit: s.durationUnit ?? "DAYS",
    })),
    finalDiagnosis: body.finalDiagnosis ?? existing.finalDiagnosis,
    status: body.status ?? existing.status,
  });

  return NextResponse.json({ id });
}