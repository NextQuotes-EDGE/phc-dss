import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getAllUsers, createUser, findUserByEmail } from "@/lib/db";
import { requireRoles, unauthorized } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ROLES = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];

export async function GET(request: NextRequest) {
  const auth = await requireRoles(request, ["ADMIN"]);
  if (!auth.ok) return unauthorized();
  return NextResponse.json({ users: await getAllUsers() });
}

export async function POST(request: NextRequest) {
  const auth = await requireRoles(request, ["ADMIN"]);
  if (!auth.ok) return unauthorized();

  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    fullName?: string;
    role?: string;
    facilityId?: string;
    phone?: string;
    jobTitle?: string;
    address?: string;
  };

  const email = String(body.email ?? "").toLowerCase().trim();
  const fullName = String(body.fullName ?? "").trim();
  const role = String(body.role ?? "").toUpperCase();
  const facilityId = String(body.facilityId ?? "").trim();
  const phone = body.phone ? String(body.phone).trim() : undefined;
  const jobTitle = body.jobTitle ? String(body.jobTitle).trim() : undefined;
  const address = body.address ? String(body.address).trim() : undefined;

  if (!email || !fullName || !facilityId) {
    return NextResponse.json({ error: "Full name, email and facility are required" }, { status: 400 });
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
  }

  if (!ROLES.includes(role)) {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }

  const existing = await findUserByEmail(email);
  if (existing) {
    return NextResponse.json({ error: "An account with that email already exists" }, { status: 409 });
  }

  const id = `usr-${crypto.randomUUID().replace(/-/g, "").slice(0, 8)}`;

  try {
    await createUser({ id, email, fullName, role, facilityId, phone, jobTitle, address });
  } catch {
    return NextResponse.json({ error: "An account with that email already exists" }, { status: 409 });
  }

  return NextResponse.json(
    {
      user: {
        id,
        email,
        fullName,
        role,
        facilityId,
        phone: phone ?? null,
        jobTitle: jobTitle ?? null,
        address: address ?? null,
        isActive: true,
      },
    },
    { status: 201 },
  );
}