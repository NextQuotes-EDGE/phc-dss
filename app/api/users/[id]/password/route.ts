import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getUserById, setPassword } from "@/lib/db";
import { requireRoles, unauthorized, notFound } from "@/lib/auth";
import { generatePassword, hashPassword } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRoles(request, ["ADMIN"]);
  if (!auth.ok) return unauthorized();

  const { id } = await params;
  const user = await getUserById(id);
  if (!user) return notFound();

  const password = generatePassword();
  await setPassword(id, await hashPassword(password));

  return NextResponse.json({ ok: true, email: user.email, password });
}