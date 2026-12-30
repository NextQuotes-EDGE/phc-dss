import Link from "next/link";
import {
  Calendar,
  ClipboardList,
  Droplets,
  FlaskConical,
  Phone,
  Radio,
  UserRound,
} from "lucide-react";
import {
  getConsultationViewsForPatient,
  getPatientById,
  getProviderNames,
} from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { calculateAge, formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";

export const dynamic = "force-dynamic";

export default async function PatientProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const providerNamesById = await getProviderNames();
  const [patient, consultations] = await Promise.all([
    getPatientById(id),
    getConsultationViewsForPatient(id),
  ]);

  if (!patient) {
    return (
      <div className="w-full text-center">
        <EmptyState
          title="Patient not found"
          description="This record may have been removed or the link is incorrect."
        />
        <Link
          href="/patients"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Back to patients
        </Link>
      </div>
    );
  }

  const fieldIcon = "h-3.5 w-3.5 text-on-surface-variant";

  return (
    <div className="w-full">
      <PageHeader
        title={`${patient.firstName} ${patient.lastName}`}
        description={`${patient.patientNumber} · Registered ${formatDate(patient.createdAt)}`}
      >
        <Link
          href={`/consultations/new?patient=${patient.id}`}
          className={cn(buttonVariants({ variant: "default" }))}
        >
          <ClipboardList className="h-4 w-4" /> New consultation
        </Link>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="h-4 w-4 text-secondary" /> Patient profile
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <div>
                <dt className="font-label-sm uppercase tracking-wide text-on-surface-variant">
                  Full name
                </dt>
                <dd className="mt-0.5 font-body-md font-medium text-on-surface">
                  {patient.firstName} {patient.lastName}
                </dd>
              </div>
              <div>
                <dt className="font-label-sm uppercase tracking-wide text-on-surface-variant">
                  Date of birth
                </dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-body-md text-on-surface-variant">
                  <Calendar className={fieldIcon} />
                  {formatDate(patient.dateOfBirth)} ({calculateAge(patient.dateOfBirth)} years)
                </dd>
              </div>
              <div>
                <dt className="font-label-sm uppercase tracking-wide text-on-surface-variant">
                  Gender
                </dt>
                <dd className="mt-0.5 font-body-md capitalize text-on-surface-variant">
                  {patient.gender.toLowerCase()}
                </dd>
              </div>
              <div>
                <dt className="font-label-sm uppercase tracking-wide text-on-surface-variant">
                  Phone
                </dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-body-md text-on-surface-variant">
                  <Phone className={fieldIcon} />
                  {patient.phone ?? "Not provided"}
                </dd>
              </div>
              <div>
                <dt className="font-label-sm uppercase tracking-wide text-on-surface-variant">
                  Blood group
                </dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-body-md text-on-surface-variant">
                  <Droplets className={fieldIcon} />
                  {patient.bloodGroup ?? "Unknown"}
                </dd>
              </div>
              {patient.address ? (
                <div>
                  <dt className="font-label-sm uppercase tracking-wide text-on-surface-variant">
                    Address
                  </dt>
                  <dd className="mt-0.5 font-body-md text-on-surface-variant">
                    {patient.address}
                  </dd>
                </div>
              ) : null}
            </dl>

            {patient.allergies || patient.existingConditions ? (
              <div className="mt-5 space-y-3">
                {patient.allergies ? (
                  <div className="rounded-lg bg-error-container/40 px-3 py-2 font-body-sm text-on-error-container">
                    <span className="font-semibold">Allergies:</span>{" "}
                    {patient.allergies}
                  </div>
                ) : null}
                {patient.existingConditions ? (
                  <div className="rounded-lg bg-tertiary-fixed/50 px-3 py-2 font-body-sm text-on-tertiary-container">
                    <span className="font-semibold">Existing conditions:</span>{" "}
                    {patient.existingConditions}
                  </div>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-secondary" /> Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 font-body-md">
            <div className="flex justify-between text-on-surface-variant">
              <span>Total consultations</span>
              <span className="font-semibold text-on-surface">
                {consultations.length}
              </span>
            </div>
            <div className="flex justify-between text-on-surface-variant">
              <span>Completed</span>
              <span className="font-semibold text-on-surface">
                {consultations.filter((c) => c.status === "COMPLETED").length}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <h2 className="mb-3 flex items-center gap-2 font-headline-md text-on-surface">
          <ClipboardList className="h-4 w-4 text-secondary" />
          Consultation history
        </h2>

        {consultations.length === 0 ? (
          <div className="rounded-xl border border-outline-variant bg-surface-container-lowest px-6 py-10 shadow-sm">
            <EmptyState
              title="No consultations yet"
              description="Start a new consultation for this patient to begin the diagnostic workflow."
            />
          </div>
        ) : (
          <div className="space-y-3">
            {consultations.map((c) => (
              <Link
                key={c.id}
                href={c.status === "DRAFT" ? `/consultations/new?id=${c.id}` : `/diagnosis/${c.id}`}
                className="flex items-center justify-between rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm transition-colors hover:bg-surface-container-low"
              >
                <div>
                  <p className="font-headline-sm text-on-surface">
                    {formatDate(c.startedAt)}
                  </p>
                  <p className="mt-0.5 font-body-sm text-on-surface-variant">
                    {c.symptomNames.join(" + ") || "No symptoms recorded"}{" "}
                    · {providerNamesById[c.providerId] ?? "Unknown"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {c.resultTop ? (
                    <Badge variant="default">
                      <FlaskConical className="mr-1 h-3 w-3" />
                      {c.resultTop.diseaseName} · {c.resultTop.matchScore}%
                    </Badge>
                  ) : (
                    <Badge variant="secondary">No analysis</Badge>
                  )}
                  {c.status === "DRAFT" ? (
                    <Badge variant="success">{c.status} · Continue</Badge>
                  ) : (
                    <Badge variant="outline">{c.status}</Badge>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}