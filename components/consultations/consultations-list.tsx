"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { api, type ConsultationsData } from "@/lib/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { calculateAge, formatDateTime } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";
import { cn } from "@/lib/utils";

const FILTERS = [
  { key: "all", label: "All", count: null },
  { key: "COMPLETED", label: "Completed", count: null },
  { key: "REVIEW", label: "Under Review", count: null },
  { key: "DRAFT", label: "Draft", count: null },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

function statusPill(status: string) {
  if (status === "COMPLETED")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary-container/30 px-2.5 py-0.5 font-label-sm font-medium text-on-secondary-container">
        <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
        Completed
      </span>
    );
  if (status === "REVIEW")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm font-medium text-on-surface-variant">
        <span className="h-1.5 w-1.5 rounded-full bg-outline" />
        Under Review
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-high px-2.5 py-0.5 font-label-sm font-medium text-on-surface-variant">
      <span className="h-1.5 w-1.5 rounded-full bg-outline-variant" />
      Draft
    </span>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function ConsultationsList() {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [data, setData] = useState<ConsultationsData | null>(null);

  useEffect(() => {
    api.consultations().then(setData).catch(() => {});
  }, []);

  const CONSULTATIONS = data?.consultations ?? [];
  const PATIENT_NAME = data?.patientName ?? {};
  const PATIENTS = data?.patients ?? [];
  const getProviderName = (id: string) => data?.providers[id] ?? id;

  const counts = {
    all: CONSULTATIONS.length,
    COMPLETED: CONSULTATIONS.filter((c) => c.status === "COMPLETED").length,
    REVIEW: CONSULTATIONS.filter((c) => c.status === "REVIEW").length,
    DRAFT: CONSULTATIONS.filter((c) => c.status === "DRAFT").length,
  };

  const items = [...CONSULTATIONS]
    .filter((c) => filter === "all" || c.status === filter)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  return (
    <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
      <div className="flex flex-col gap-3 border-b border-outline-variant p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="font-headline-md text-on-surface">
            Consultation Registry
          </span>
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-label-sm text-on-surface-variant">
            {counts.all} sessions
          </span>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={cn(
                "whitespace-nowrap rounded px-3 py-1 font-label-sm transition-colors",
                filter === f.key
                  ? "bg-primary text-on-primary"
                  : "bg-surface-container text-on-surface-variant hover:text-on-surface",
              )}
            >
              {f.label} ({counts[f.key]})
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <div className="p-6 text-center font-body-sm text-on-surface-variant">
          Loading consultations...
        </div>
      ) : items.length === 0 ? (
        <div className="p-6">
          <EmptyState
            title="No consultations"
            description="Start a new consultation to begin the diagnostic workflow."
          />
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-5">Patient</TableHead>
              <TableHead>Age / Sex</TableHead>
              <TableHead>Presenting Symptoms</TableHead>
              <TableHead>DSS Recommendation</TableHead>
              <TableHead>Attending</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Started</TableHead>
              <TableHead className="pr-5 text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((c) => {
              const patient = PATIENTS.find((p) => p.id === c.patientId);
              const name = PATIENT_NAME[c.patientId];
              return (
                <TableRow key={c.id}>
                  <TableCell className="px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-container font-label-sm font-bold text-on-primary-container">
                        {initials(name)}
                      </div>
                      <div className="flex flex-col">
                        <span className="font-headline-sm text-on-surface">{name}</span>
                        <span className="font-code-metric text-on-surface-variant">
                          {patient?.patientNumber}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-body-sm text-on-surface-variant">
                    {patient
                      ? `${calculateAge(patient.dateOfBirth)} / ${patient.gender[0]}`
                      : "—"}
                  </TableCell>
                  <TableCell className="max-w-[240px] truncate font-body-sm" title={c.symptomNames.join(", ")}>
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
                      <span className="font-body-sm text-on-surface-variant">—</span>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-body-sm text-on-surface-variant">
                    {getProviderName(c.providerId)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{statusPill(c.status)}</TableCell>
                  <TableCell className="font-label-sm whitespace-nowrap text-right text-on-surface-variant">
                    {formatDateTime(c.startedAt)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap pr-5 text-right">
                    {c.status === "DRAFT" ? (
                      <Link
                        href={`/consultations/new?id=${c.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-secondary-container px-2.5 py-1.5 font-label-sm font-semibold text-on-secondary-container transition-colors hover:bg-secondary hover:text-on-secondary"
                      >
                        Continue
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <Link
                        href={`/diagnosis/${c.id}`}
                        className="inline-flex items-center gap-1 font-label-sm font-semibold text-primary transition-colors hover:text-secondary"
                      >
                        {c.status === "REVIEW" ? "Review" : "View"}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <div className="flex flex-col items-center justify-between gap-2 border-t border-outline-variant bg-surface-container-low p-3.5 font-body-sm text-on-surface-variant sm:flex-row">
        <div>
          Showing <span className="font-semibold text-on-surface">1</span> to{" "}
          <span className="font-semibold text-on-surface">{items.length}</span> of{" "}
          <span className="font-semibold text-on-surface">{counts.all}</span>{" "}
          consultations
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="rounded bg-surface-container-lowest px-2.5 py-1 font-label-sm text-on-surface-variant shadow-sm hover:text-on-surface disabled:opacity-40"
            disabled
          >
            Previous
          </button>
          <button
            type="button"
            className="rounded bg-primary px-2.5 py-1 font-label-sm text-on-primary shadow-sm"
          >
            1
          </button>
          <button
            type="button"
            className="rounded bg-surface-container-lowest px-2.5 py-1 font-label-sm text-on-surface shadow-sm hover:bg-surface-container"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}