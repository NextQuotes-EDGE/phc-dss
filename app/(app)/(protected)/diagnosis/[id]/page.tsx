import { notFound } from "next/navigation";
import { getConsultationById } from "@/lib/db";
import { DiagnosisResults } from "@/components/diagnosis/diagnosis-results";

export const metadata = {
  title: "Diagnosis Results — PHC DSS",
};

export default async function DiagnosisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const exists = (await getConsultationById(id)) !== undefined;
  if (!exists) notFound();

  return <DiagnosisResults consultationId={id} />;
}