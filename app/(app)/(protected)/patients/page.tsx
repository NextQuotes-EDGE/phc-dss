import { Suspense } from "react";
import { PageHeader } from "@/components/ui/page-header";
import { PatientsClient } from "@/components/patients/patients-client";

export default function PatientsPage() {
  return (
    <div className="w-full">
      <PageHeader
        title="Patients"
        description="Search and manage patient records at this facility."
      />
      <Suspense>
        <PatientsClient />
      </Suspense>
    </div>
  );
}