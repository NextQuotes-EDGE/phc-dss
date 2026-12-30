import Link from "next/link";
import { Stethoscope } from "lucide-react";
import { ConsultationsList } from "@/components/consultations/consultations-list";
import { buttonVariants } from "@/components/ui/button";

export const metadata = {
  title: "Consultations — PHC DSS",
};

export default function ConsultationsPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div>
          <h1 className="font-headline-lg text-on-surface">Consultations</h1>
          <p className="mt-0.5 font-body-sm text-on-surface-variant">
            All diagnostic sessions recorded at this facility.
          </p>
        </div>
        <Link href="/consultations/new" className={buttonVariants()}>
          <Stethoscope className="h-4 w-4" /> New consultation
        </Link>
      </div>
      <ConsultationsList />
    </div>
  );
}