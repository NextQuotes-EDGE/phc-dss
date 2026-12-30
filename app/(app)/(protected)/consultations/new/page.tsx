import { ConsultationWizard } from "@/components/consultations/consultation-wizard";

export const metadata = {
  title: "New Consultation — PHC DSS",
};

export default async function NewConsultationPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  return <ConsultationWizard consultationId={id} />;
}