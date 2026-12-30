import { NextResponse } from "next/server";
import { findUserByEmail, createPasswordReset } from "@/lib/db";
import { generateResetToken, resetTokenExpiry } from "@/lib/password";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { email?: string };
  const email = String(body.email ?? "").toLowerCase().trim();

  if (!email) {
    return NextResponse.json({ error: "Enter your email address" }, { status: 400 });
  }

  const user = await findUserByEmail(email);
  if (!user || !user.isActive) {
    return NextResponse.json({ ok: true }, { status: 202 });
  }

  const token = generateResetToken();
  await createPasswordReset(user.id, token, resetTokenExpiry());

  return NextResponse.json({
    ok: true,
    email: user.email,
    resetUrl: `/reset-password?token=${token}`,
  });
}