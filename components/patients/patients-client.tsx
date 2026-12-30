"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Search, UserPlus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import type { Patient } from "@/types";
import { calculateAge } from "@/lib/format";

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function PatientsClient() {
  const searchParams = useSearchParams();
  const created = searchParams.get("created");
  const [query, setQuery] = useState("");
  const [patients, setPatients] = useState<Patient[]>([]);

  useEffect(() => {
    api.patients()
      .then(({ patients }) => setPatients(patients))
      .catch(() => {});
  }, []);

  const filtered = patients.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      `${p.firstName} ${p.lastName}`.toLowerCase().includes(q) ||
      p.patientNumber.toLowerCase().includes(q) ||
      p.phone?.toLowerCase().includes(q)
    );
  });

  return (
    <>
      {created ? (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-secondary-container/60 bg-secondary-container/30 px-4 py-3 font-body-sm text-on-secondary-container">
          <span className="h-2 w-2 rounded-full bg-secondary" />
          Patient <span className="font-semibold">{created}</span> was created
          successfully.
        </div>
      ) : null}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <Input
            placeholder="Search by name, number or phone…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Link
          href="/patients/new"
          className={cn(buttonVariants({ variant: "default" }))}
        >
          <UserPlus className="h-4 w-4" /> New patient
        </Link>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-lowest px-6 py-14 text-center shadow-sm">
          <p className="font-headline-md text-on-surface">
            No patients match “{query}”
          </p>
          <p className="mt-1 font-body-sm text-on-surface-variant">
            Try a different search or register a new patient.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body-md">
              <thead>
                <tr className="border-b border-outline-variant bg-surface-container font-label-sm uppercase tracking-wider text-on-surface-variant">
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">No.</th>
                  <th className="hidden px-5 py-3 md:table-cell">Age · Sex</th>
                  <th className="hidden px-5 py-3 lg:table-cell">Phone</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, i) => (
                  <tr
                    key={p.id}
                    className={cn(
                      "border-b border-outline-variant/60 transition-colors last:border-0 hover:bg-surface-container-low",
                      i % 2 === 1 && "bg-surface-container/30",
                    )}
                  >
                    <td className="px-5 py-3">
                      <Link
                        href={`/patients/${p.id}`}
                        className="flex items-center gap-3"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-container font-label-sm font-bold text-on-primary-container">
                          {initials(`${p.firstName} ${p.lastName}`)}
                        </div>
                        <div>
                          <p className="font-headline-sm text-on-surface">
                            {p.firstName} {p.lastName}
                          </p>
                          <p className="font-body-sm capitalize text-on-surface-variant">
                            {p.gender.toLowerCase()}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-5 py-3 font-code-metric text-on-surface-variant">
                      {p.patientNumber}
                    </td>
                    <td className="hidden px-5 py-3 font-body-sm text-on-surface-variant md:table-cell">
                      {calculateAge(p.dateOfBirth)} / {p.gender[0]}
                    </td>
                    <td className="hidden px-5 py-3 font-body-sm text-on-surface-variant lg:table-cell">
                      {p.phone ?? "—"}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        href={`/patients/${p.id}`}
                        className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-label-sm font-semibold text-primary transition-colors hover:text-secondary"
                      >
                        View profile
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-outline-variant bg-surface-container-low px-5 py-2 font-body-sm text-on-surface-variant">
            Showing {filtered.length} of {patients.length} patients
          </div>
        </div>
      )}
    </>
  );
}