import { PageHeader } from "@/components/ui/page-header";
import { ConsultationsList } from "@/components/consultations/consultations-list";

export const metadata = {
  title: "Diagnosis Registry — PHC DSS",
};

export default function DiagnosisRegistryPage() {
  return (
    <div className="w-full">
      <PageHeader
        title="Diagnosis Registry"
        description="Review DSS analyses, verify diagnoses and manage outstanding decisions."
      />
      <ConsultationsList />
    </div>
  );
}