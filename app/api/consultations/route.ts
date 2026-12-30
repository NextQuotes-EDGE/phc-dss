import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  createConsultation,
  getAllPatients,
  getConsultationViews,
  getPatientNames,
  getProviderNames,
  nextConsultationId,
} from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALL_ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();

  const all = await getConsultationViews();
  const consultations =
    auth.user.role === "HEALTH_WORKER"
      ? all.filter((c) => c.providerId === auth.user.id)
      : all;

  const [patientName, patients, providers] = await Promise.all([
    getPatientNames(),
    getAllPatients(),
    getProviderNames(),
  ]);

  return NextResponse.json({
    consultations,
    patientName,
    patients,
    providers,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();

  const body = (await request.json()) as {
    patientId: string;
    facilityId: string;
    vitals: Record<string, unknown>;
    medicalHistory?: string;
    currentMedication?: string;
    symptoms: { symptomId: string; severity: string; durationValue: number; durationUnit: string }[];
    finalDiagnosis?: string;
    status: string;
    startedAt: string;
  };

  if (!body.patientId || !Array.isArray(body.symptoms)) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const id = await nextConsultationId();
  await createConsultation({
    id,
    patientId: body.patientId,
    providerId: auth.user.id,
    facilityId: body.facilityId || auth.user.facilityId,
    vitals: body.vitals as never,
    medicalHistory: body.medicalHistory,
    currentMedication: body.currentMedication,
    symptoms: body.symptoms,
    finalDiagnosis: body.finalDiagnosis,
    status: body.status,
    startedAt: body.startedAt,
  });

  return NextResponse.json({ id });
}