import { PageHeader } from "@/components/ui/page-header";
import { PatientForm } from "@/components/patients/patient-form";

export default function NewPatientPage() {
  return (
    <div className="w-full">
      <PageHeader
        title="New patient"
        description="Register a new patient record. Fields marked with * are required."
      />
      <PatientForm />
    </div>
  );
}