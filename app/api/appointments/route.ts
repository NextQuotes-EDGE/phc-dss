import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  createAppointment,
  getAppointmentsByDate,
  nextAppointmentId,
} from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALL_ROLES = ["ADMIN", "DOCTOR", "NURSE"];

function addMinutes(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(":").map(Number);
  const total = (h * 60 + m + minutes) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date");
  if (!date) {
    return NextResponse.json({ appointments: [] });
  }
  return NextResponse.json({ appointments: await getAppointmentsByDate(date) });
}

export async function POST(request: NextRequest) {
  const auth = await requireRoles(request, ALL_ROLES);
  if (!auth.ok) return unauthorized();

  const body = (await request.json()) as {
    date: string;
    startTime: string;
    endTime?: string;
    patientName: string;
    reason?: string;
    providerName: string;
  };

  if (!body.date || !body.startTime || !body.patientName || !body.providerName) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const id = await nextAppointmentId();
  const endTime = body.endTime ?? addMinutes(body.startTime, 30);

  await createAppointment({
    id,
    date: body.date,
    startTime: body.startTime,
    endTime,
    patientName: body.patientName,
    reason: body.reason?.trim() || "General Consultation",
    providerName: body.providerName,
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({ id });
}