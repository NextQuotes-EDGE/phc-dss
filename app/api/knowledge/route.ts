import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  getAllDiseases,
  getAllGuidance,
  getAllRedFlags,
  getAllSymptoms,
  getSymptomNames,
} from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALL_ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();
  const [diseases, redFlags, symptoms, symptomName, guidance] = await Promise.all([
    getAllDiseases(),
    getAllRedFlags(),
    getAllSymptoms(),
    getSymptomNames(),
    getAllGuidance(),
  ]);
  return NextResponse.json({
    diseases,
    redFlags,
    symptoms,
    symptomName,
    guidance,
  });
}