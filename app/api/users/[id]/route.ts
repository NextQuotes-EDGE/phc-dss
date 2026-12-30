import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { updateUser, deleteUser, getUserById } from "@/lib/db";
import { requireRoles, unauthorized, notFound } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoles(request, ["ADMIN"]);
  if (!auth.ok) return unauthorized();

  const { id } = await params;
  const user = await getUserById(id);
  if (!user) return notFound();

  const body = (await request.json().catch(() => ({}))) as {
    role?: string;
    facilityId?: string;
    isActive?: boolean;
    phone?: string;
    jobTitle?: string;
    address?: string;
  };

  const role = body.role === undefined ? undefined : String(body.role).toUpperCase();
  if (role !== undefined && !ROLES.includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const facilityId = body.facilityId === undefined ? undefined : String(body.facilityId).trim();
  if (facilityId !== undefined && !facilityId) {
    return NextResponse.json({ error: "Facility is required" }, { status: 400 });
  }

  const isActive = body.isActive;
  if (isActive !== undefined && typeof isActive !== "boolean") {
    return NextResponse.json({ error: "isActive must be a boolean" }, { status: 400 });
  }

  if (id === auth.user.id && (isActive === false || isActive === true)) {
    return NextResponse.json({ error: "You cannot deactivate your own account" }, { status: 400 });
  }

  if (id === auth.user.id && role !== undefined && role !== auth.user.role) {
    return NextResponse.json({ error: "You cannot change your own role" }, { status: 400 });
  }

  const phone = body.phone === undefined ? undefined : String(body.phone).trim();
  const jobTitle = body.jobTitle === undefined ? undefined : String(body.jobTitle).trim();
  const address = body.address === undefined ? undefined : String(body.address).trim();

  await updateUser(id, { role, facilityId, isActive, phone, jobTitle, address });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoles(request, ["ADMIN"]);
  if (!auth.ok) return unauthorized();

  const { id } = await params;
  const user = await getUserById(id);
  if (!user) return notFound();

  if (id === auth.user.id) {
    return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
  }

  await deleteUser(id);
  return NextResponse.json({ ok: true });
}