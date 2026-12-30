import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getAllPatients, getConsultationViews, getPatientNames, getProviderNames } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatTime, calculateAge } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";

const statusDot: Record<string, string> = {
  COMPLETED: "bg-secondary",
  REVIEW: "bg-outline",
  DRAFT: "bg-outline-variant",
  ANALYZING: "bg-secondary",
  CANCELLED: "bg-error",
};

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function avatarClass(id: string) {
  const n = id.charCodeAt(id.length - 1) % 3;
  if (n === 0) return "bg-primary-container text-on-primary-container";
  if (n === 1) return "bg-surface-container-high text-on-surface";
  return "bg-surface-container text-on-surface";
}

export async function RecentConsultations({ limit = 5 }: { limit?: number }) {
  const [patientName, patients, views, providerNamesById] = await Promise.all([
    getPatientNames(),
    getAllPatients(),
    getConsultationViews(),
    getProviderNames(),
  ]);
  const items = [...views]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .slice(0, limit);

  const providerName = (id: string) => providerNamesById[id] ?? "Unknown";

  if (items.length === 0) {
    return (
      <EmptyState
        title="No consultations yet"
        description="Start a new consultation to begin the diagnostic workflow."
      />
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
      <div className="flex items-center justify-between border-b border-outline-variant px-5 py-4">
        <div className="flex items-center gap-2">
          <h2 className="font-headline-md text-on-surface">Recent Consultations</h2>
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {items.length} shown
          </span>
        </div>
        <Link
          href="/consultations"
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-secondary hover:bg-secondary-container/30"
        >
          View all <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="px-5">Patient</TableHead>
            <TableHead>Age / Sex</TableHead>
            <TableHead>Presenting Symptoms</TableHead>
            <TableHead>DSS Recommendation</TableHead>
            <TableHead>Attending</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Time</TableHead>
            <TableHead className="pr-5 text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((c) => {
            const patient = patients.find((p) => p.id === c.patientId);
            return (
              <TableRow key={c.id}>
                <TableCell className="px-5">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-full font-label-sm font-bold ${avatarClass(c.patientId)}`}
                    >
                      {initials(patientName[c.patientId] ?? "?")}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-headline-sm text-on-surface">
                        {patientName[c.patientId]}
                      </span>
                      <span className="font-code-metric text-on-surface-variant">
                        {patient?.patientNumber}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="font-body-sm whitespace-nowrap text-on-surface-variant">
                  {patient ? `${calculateAge(patient.dateOfBirth)} / ${patient.gender[0]}` : "—"}
                </TableCell>
                <TableCell className="max-w-xs truncate font-body-sm" title={c.symptomNames.join(", ")}>
                  {c.symptomNames.join(", ")}
                </TableCell>
                <TableCell>
                  {c.resultTop ? (
                    <div className="flex flex-col gap-1">
                      <span className="font-body-sm font-semibold text-secondary">
                        {c.resultTop.diseaseName}
                      </span>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-container-high">
                        <div
                          className="h-1.5 rounded-full bg-secondary"
                          style={{ width: `${c.resultTop.matchScore}%` }}
                        />
                      </div>
                      <span className="font-label-sm text-on-surface-variant">
                        {c.resultTop.matchScore}% match
                      </span>
                    </div>
                  ) : (
                    <Badge variant="secondary">No analysis</Badge>
                  )}
                </TableCell>
                <TableCell className="whitespace-nowrap font-body-sm text-on-surface-variant">
                  {providerName(c.providerId)}
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-label-sm font-medium ${
                      c.status === "COMPLETED"
                        ? "bg-secondary-container/30 text-on-secondary-container"
                        : c.status === "REVIEW"
                          ? "bg-surface-container text-on-surface-variant"
                          : "bg-surface-container-high text-on-surface-variant"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${statusDot[c.status] ?? "bg-outline"}`} />
                    {c.status === "REVIEW" ? "Under Review" : c.status[0] + c.status.slice(1).toLowerCase()}
                  </span>
                </TableCell>
                <TableCell className="font-label-sm whitespace-nowrap text-right text-on-surface-variant">
                  {formatTime(c.startedAt)}
                </TableCell>
                <TableCell className="whitespace-nowrap pr-5 text-right">
                  <Link
                    href={`/diagnosis/${c.id}`}
                    className="inline-flex items-center gap-1 font-label-sm font-semibold text-primary transition-colors hover:text-secondary"
                  >
                    {c.status === "REVIEW" ? "Review" : "View"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}