import { redirect } from "next/navigation";
import { readSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

const ALLOWED = ["ADMIN", "DOCTOR", "NURSE"];

export default async function HistoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await readSession();
  if (!session || !ALLOWED.includes(session.role)) redirect("/dashboard");

  return <>{children}</>;
}