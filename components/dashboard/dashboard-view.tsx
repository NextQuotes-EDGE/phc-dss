"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Cpu,
  FileText,
  HeartPulse,
  PieChart,
  Plus,
  Search,
  Stethoscope,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  Video,
} from "lucide-react";
import { AnimatedNumber } from "@/components/dashboard/animated-number";
import { PatientWaitingTime } from "@/components/dashboard/patient-waiting-time";
import { useSession } from "@/lib/session";
import { buttonVariants } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { api, type DashboardData } from "@/lib/api";
import { calculateAge } from "@/lib/format";

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2);
}

const ROLE_LABEL: Record<string, string> = {
  ADMIN: "Administrator",
  DOCTOR: "Physician",
  NURSE: "Nurse",
  HEALTH_WORKER: "Field Worker",
};

interface StaffRow {
  id: string;
  name: string;
  email: string;
  role: string;
  load: number;
  status: string;
  selected: boolean;
}

function buildStaff(data: DashboardData, currentUserId?: string): StaffRow[] {
  const staffLoad = data.consultations.reduce<Record<string, number>>((acc, c) => {
    acc[c.providerId] = (acc[c.providerId] ?? 0) + 1;
    return acc;
  }, {});
  return data.users.map((u) => ({
    id: u.id,
    name: u.fullName,
    email: u.email,
    role: ROLE_LABEL[u.role] ?? u.role,
    load: staffLoad[u.id] ?? 0,
    status: u.isActive ? "Active" : "Inactive",
    selected: u.id === currentUserId,
  }));
}

const APPOINTMENT_ACCENTS = [
  { accent: "border-primary-container", tint: "text-primary-container" },
  { accent: "border-tertiary-container", tint: "text-tertiary-container" },
  { accent: "border-secondary", tint: "text-secondary" },
  { accent: "border-error", tint: "text-error" },
];
const APPOINTMENT_ICONS = [Video, CalendarDays];
const APPOINTMENT_NOTE_ICONS = [HeartPulse, Stethoscope, Activity];

const TRIAGE_COLORS = ["bg-error", "bg-secondary", "bg-surface-variant", "bg-tertiary"];

function weekDays(from: Date): { label: string; num: number; date: string }[] {
  const day = new Date(from);
  day.setHours(12, 0, 0, 0);
  const dow = (day.getDay() + 6) % 7; // Monday = 0
  day.setDate(day.getDate() - dow);
  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return labels.map((label, i) => {
    const d = new Date(day);
    d.setDate(day.getDate() + i);
    return {
      label,
      num: d.getDate(),
      date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`,
    };
  });
}

function SubNavButton({
  icon: Icon,
  label,
  active = false,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center gap-2 rounded-full px-4 py-2 font-label-md transition-all",
        active
          ? "bg-surface-container-high text-primary shadow-sm"
          : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
      )}
    >
      <Icon className="h-4 w-4 text-primary" />
      <span>{label}</span>
    </button>
  );
}

function MiniBars({
  values,
  labels,
  max,
  unit,
}: {
  values: number[];
  labels: string[];
  max: number;
  unit: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const peak = values.indexOf(Math.max(...values, 0));
  return (
    <>
      <div className="relative flex h-24 items-end justify-between gap-1.5 px-1">
        {values.map((v, i) => (
          <button
            type="button"
            key={i}
            aria-label={`${v} ${unit}`}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            className="relative flex h-full flex-1 flex-col items-center justify-end"
          >
            {hover === i && v > 0 && (
              <div className="absolute -top-1 z-10 whitespace-nowrap rounded bg-surface-container-highest px-2 py-0.5 text-[10px] font-bold text-on-surface shadow-md">
                {v} {unit}
              </div>
            )}
            <div
              className={cn(
                "w-full rounded-t-md transition-all",
                v === 0
                  ? "bg-surface-container"
                  : i === peak
                    ? "bg-primary shadow-[0_0_10px_rgba(220,38,38,0.4)]"
                    : hover === i
                      ? "bg-primary/60 shadow-[0_0_8px_rgba(220,38,38,0.25)]"
                      : "bg-primary/20",
              )}
              style={{ height: `${Math.max(4, (v / max) * 96)}px` }}
            />
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between pt-1 font-label-sm text-outline">
        {labels.map((l, i) => (
          <span key={i} className={i === peak ? "font-bold text-primary" : undefined}>
            {l}
          </span>
        ))}
      </div>
    </>
  );
}

export function DashboardView() {
  const today = new Date();
  const dayStr = today.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [staffList, setStaffList] = useState<StaffRow[]>([]);
  const currentUserId = useSession()?.id;

  useEffect(() => {
    api.dashboard()
      .then((data) => {
        setDashboard(data);
        setStaffList(buildStaff(data, currentUserId));
      })
      .catch(() => {});
  }, [currentUserId]);

  const rollingTotal = dashboard
    ? dashboard.activitySeries.reduce((s, w) => s + w.consultations, 0)
    : 0;

  const baseStaff = dashboard ? buildStaff(dashboard, currentUserId) : [];
  const currentUser = baseStaff.find((s) => s.selected) ?? baseStaff[0];

  const series = dashboard?.activitySeries ?? [];
  const weekBars = series.map((s) => s.consultations);
  const patientBars = series.map((s) => s.patients);
  const maxWeekly = Math.max(...weekBars, 1);
  const maxPatient = Math.max(...patientBars, 1);
  const weekDelta =
    series.length >= 2
      ? Math.round(
          ((series[series.length - 1].consultations -
            series[series.length - 2].consultations) /
            Math.max(1, series[series.length - 2].consultations)) *
            100,
        )
      : 0;
  const activeStaff = dashboard ? dashboard.users.filter((u) => u.isActive).length : 0;
  const totalStaff = dashboard?.users.length ?? 0;
  const activePct = totalStaff ? Math.round((activeStaff / totalStaff) * 100) : 0;
  const ratingCircumference = 2 * Math.PI * 46;
  const activeDash = totalStaff ? (activeStaff / totalStaff) * ratingCircumference : 0;
  const inactiveStaff = totalStaff - activeStaff;
  const diagnosisCounts = new Map<string, number>();
  for (const c of dashboard?.consultations ?? []) {
    const key = (c.resultTop?.diseaseName ?? c.finalDiagnosis) || "Pending diagnosis";
    diagnosisCounts.set(key, (diagnosisCounts.get(key) ?? 0) + 1);
  }
  const topDiagnoses = [...diagnosisCounts.entries()].sort((a, b) => b[1] - a[1]);
  const triageTotal = topDiagnoses.reduce((s, [, n]) => s + n, 0);

  const [activeTab, setActiveTab] = useState("Main analytics");
  const [statusOpen, setStatusOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [staffQuery, setStaffQuery] = useState("");
  const [appts, setAppts] = useState<{ date: string; startTime: string; endTime: string; patientName: string; reason: string; providerName: string }[]>([]);
  const [loadedDate, setLoadedDate] = useState<string | null>(null);
  const [apptModal, setApptModal] = useState(false);
  const [newAppt, setNewAppt] = useState({ name: "", time: "10:00", note: "", doc: "Dr. Ekpenyong Effiong" });

  const week = weekDays(new Date());
  const [activeIndex, setActiveIndex] = useState(() => {
    const now = new Date();
    const ys = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const idx = week.findIndex((d) => d.date === ys);
    return idx >= 0 ? idx : 0;
  });
  const activeDate = week[activeIndex]?.date ?? week[0].date;
  const apptsLoading = loadedDate !== activeDate;

  useEffect(() => {
    let cancelled = false;
    api
      .appointments(activeDate)
      .then((data) => {
        if (cancelled) return;
        setAppts(data.appointments);
        setLoadedDate(activeDate);
      })
      .catch(() => {
        if (cancelled) return;
        setAppts([]);
        setLoadedDate(activeDate);
      });
    return () => {
      cancelled = true;
    };
  }, [activeDate]);

  const visibleAppts = !apptsLoading && showAll ? appts : appts.slice(0, 3);
  const filteredStaff = staffList.filter(
    (row) =>
      row.name.toLowerCase().includes(staffQuery.toLowerCase()) ||
      row.role.toLowerCase().includes(staffQuery.toLowerCase()),
  );

  function addAppointment(e: React.FormEvent) {
    e.preventDefault();
    const name = newAppt.name.trim();
    if (!name) return;
    api
      .createAppointment({
        date: activeDate,
        startTime: newAppt.time,
        patientName: name,
        reason: newAppt.note || "General Consultation",
        providerName: newAppt.doc,
      })
      .then(() =>
        api.appointments(activeDate).then((data) => {
          setAppts(data.appointments);
        }),
      )
      .catch(() => {});
    setNewAppt({ name: "", time: "10:00", note: "", doc: "Dr. Ekpenyong Effiong" });
    setApptModal(false);
  }

  if (!dashboard) {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <div className="h-8 w-64 animate-pulse rounded-full bg-surface-container" />
          <div className="mt-2 h-4 w-48 animate-pulse rounded-full bg-surface-container" />
        </div>
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-4 lg:col-span-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="h-44 animate-pulse rounded-xl bg-surface-container-low md:col-span-6" />
              <div className="h-44 animate-pulse rounded-xl bg-surface-container-low md:col-span-3" />
              <div className="h-44 animate-pulse rounded-xl bg-surface-container-low md:col-span-3" />
            </div>
            <div className="h-52 animate-pulse rounded-xl bg-surface-container-low" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="h-64 animate-pulse rounded-xl bg-surface-container-low md:col-span-8" />
              <div className="h-64 animate-pulse rounded-xl bg-surface-container-low md:col-span-4" />
            </div>
          </div>
          <div className="h-64 animate-pulse rounded-xl bg-surface-container-low lg:col-span-4" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Intro */}
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <h1 className="font-headline-lg text-on-surface">
            {greeting()}, {currentUser.name}
          </h1>
          <p className="mt-0.5 font-body-md text-on-surface-variant">
            Clinical activity overview at Central PHC Cross River • {dayStr}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/patients/new"
            className={cn(buttonVariants({ variant: "secondary" }), "h-9 px-3")}
          >
            <UserPlus className="h-4 w-4" /> Register patient
          </Link>
          <Link href="/consultations/new" className={cn(buttonVariants(), "h-9")}>
            <Stethoscope className="h-4 w-4" /> New consultation
          </Link>
        </div>
      </div>

      {/* Sub-navigation pill strip + real-time summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 rounded-full bg-surface-container-low p-1 shadow-sm">
          <SubNavButton icon={BarChart3} label="Main analytics" active={activeTab === "Main analytics"} onClick={() => setActiveTab("Main analytics")} />
          <SubNavButton icon={Clock} label="Consultation insights" active={activeTab === "Consultation insights"} onClick={() => setActiveTab("Consultation insights")} />
          <SubNavButton icon={Users} label="Patient statistics" active={activeTab === "Patient statistics"} onClick={() => setActiveTab("Patient statistics")} />
          <SubNavButton icon={Cpu} label="DSS Engine status" active={activeTab === "DSS Engine status"} onClick={() => setActiveTab("DSS Engine status")} />
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-2 rounded-full bg-surface-container-low px-4 py-2 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-secondary" />
            <span className="font-label-sm uppercase tracking-wider text-outline">
              {topDiagnoses.length} diagnoses recorded
            </span>
          </span>
          <span className="flex items-center gap-1.5 rounded-full bg-surface-container-low px-4 py-2 shadow-sm">
            <Activity className="h-3.5 w-3.5 text-primary" />
            <span className="font-label-sm uppercase tracking-wider text-primary">
              {activeStaff}/{totalStaff} staff on duty
            </span>
          </span>
        </div>
      </div>

      {/* Primary asymmetric grid */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        {/* LEFT / CENTER */}
        <div className="flex flex-col gap-4 lg:col-span-8">
          {activeTab === "Main analytics" ? (
            <>
          {/* Row 1: metric tiles */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Card 1: clinic intake metrics */}
            <div className="flex flex-col justify-between gap-4 rounded-xl bg-surface-container-low p-4 shadow-md md:col-span-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-baseline gap-2">
                    <AnimatedNumber
                      to={rollingTotal}
                      duration={1.6}
                      className="font-display-lg font-bold tracking-tight text-on-surface tabular"
                    />
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-label-sm",
                        weekDelta >= 0
                          ? "bg-error-container/60 text-error"
                          : "bg-primary-container/60 text-primary",
                      )}
                    >
                      {weekDelta >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                      {weekDelta >= 0 ? "+" : ""}
                      {weekDelta}%
                    </span>
                  </div>
                  <span className="mt-1 block font-body-sm text-on-surface-variant">
                    Rolling consultations vs previous week
                  </span>
                </div>
                <div className="flex flex-col items-end text-right">
                  <span className="font-headline-lg font-bold tracking-tight text-on-surface tabular">
                    {activeStaff}
                    <span className="text-on-surface-variant">/{totalStaff}</span>
                  </span>
                  <span className="mt-1 font-body-sm text-on-surface-variant">
                    Active staff
                  </span>
                </div>
              </div>
              {/* Diagnosis distribution track */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 font-label-sm text-outline">
                  {topDiagnoses.length === 0 ? (
                    <span>No diagnoses recorded yet</span>
                  ) : (
                    topDiagnoses.map(([name]) => (
                      <span key={name} className="truncate">
                        {name}
                      </span>
                    ))
                  )}
                </div>
                <div className="flex h-2.5 w-full gap-1 overflow-hidden rounded-full bg-surface-container p-0.5">
                  {triageTotal === 0 ? (
                    <div className="h-full w-full rounded-full bg-surface-container-high" />
                  ) : (
                    topDiagnoses.map(([name, n], i) => (
                      <div
                        key={name}
                        className={cn("h-full rounded-full shadow-sm", TRIAGE_COLORS[i % TRIAGE_COLORS.length])}
                        style={{ width: `${(n / triageTotal) * 100}%` }}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Card 2: patients per week */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-low p-4 shadow-md md:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-headline-sm font-semibold text-on-surface">Patients</span>
                <Users className="h-4 w-4 text-outline" />
              </div>
              <div className="py-1 text-center">
                <span className="font-label-sm uppercase tracking-wider text-outline">
                  Rolling 8 weeks
                </span>
              </div>
              <MiniBars
                values={patientBars}
                labels={series.map((s) => s.week)}
                max={maxPatient}
                unit="patients"
              />
            </div>

            {/* Card 3: consultations per week */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-low p-4 shadow-md md:col-span-3">
              <div className="flex items-center justify-between">
                <span className="font-headline-sm font-semibold text-on-surface">
                  Consultations
                </span>
                <BarChart3 className="h-4 w-4 text-outline" />
              </div>
              <div className="py-1 text-center">
                <span className="font-label-sm uppercase tracking-wider text-outline">
                  Rolling 8 weeks
                </span>
              </div>
              <MiniBars
                values={weekBars}
                labels={series.map((s) => s.week)}
                max={maxWeekly}
                unit="consults"
              />
            </div>
          </div>

          {/* Row 2: patient waiting time spline */}
          <PatientWaitingTime consultations={dashboard.consultations} />

          {/* Row 3: staff table + status donut */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            {/* Staff table */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-low p-4 shadow-md md:col-span-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="font-headline-md font-semibold text-on-surface">
                  Staff information
                </span>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 rounded-full bg-surface-container px-3 py-1">
                    <Search className="h-4 w-4 text-outline" />
                    <input
                      value={staffQuery}
                      onChange={(e) => setStaffQuery(e.target.value)}
                      placeholder="Search staff..."
                      className="w-28 bg-transparent font-body-sm text-on-surface outline-none placeholder:text-outline"
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-col">
                <div className="grid grid-cols-12 gap-2 pb-2 font-label-sm uppercase tracking-wider text-outline">
                  <div className="col-span-1 flex items-center justify-center">
                    <div className="h-3.5 w-3.5 rounded bg-surface-container" />
                  </div>
                  <div className="col-span-5">Name</div>
                  <div className="col-span-2 flex cursor-pointer items-center gap-0.5">
                    <span>Status</span>
                    <ArrowUp className="h-3 w-3" />
                  </div>
                  <div className="col-span-2">Role</div>
                  <div className="col-span-2 flex cursor-pointer items-center justify-end gap-0.5">
                    <span>Load</span>
                    <ArrowDown className="h-3 w-3" />
                  </div>
                </div>
                <div className="flex flex-col">
                  {filteredStaff.length === 0 && (
                    <p className="py-3 text-center font-body-sm text-on-surface-variant">
                      No staff match &quot;{staffQuery}&quot;
                    </p>
                  )}
                  {filteredStaff.map((row) => (
                    <div
                      key={row.name}
                      className={cn(
                        "grid grid-cols-12 items-center gap-2 rounded-lg px-1 py-1 transition-colors",
                        row.selected ? "bg-surface-container/40" : "hover:bg-surface-container/50",
                      )}
                    >
                      <div className="col-span-1 flex items-center justify-center">
                        {row.selected ? (
                          <div className="glow-red flex h-3.5 w-3.5 items-center justify-center rounded bg-primary-container text-on-primary-container">
                            <Check className="h-2.5 w-2.5 font-bold" />
                          </div>
                        ) : (
                          <div className="h-3.5 w-3.5 rounded bg-surface-container" />
                        )}
                      </div>
                      <div className="col-span-5 flex items-center gap-2.5">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label-sm font-bold text-on-secondary-container">
                          {initials(row.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-body-md font-medium text-on-surface">
                            {row.name}
                          </p>
                          <p className="truncate font-body-sm text-outline">{row.email}</p>
                        </div>
                      </div>
                      <div className="col-span-2">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-label-sm",
                            row.status === "Active"
                              ? "bg-surface-container-high text-on-surface-variant"
                              : "bg-surface-container text-outline",
                          )}
                        >
                          {row.status}
                        </span>
                      </div>
                      <div className="col-span-2 font-body-sm text-on-surface-variant">
                        {row.role}
                      </div>
                      <div className="col-span-2 text-right font-body-sm font-semibold text-on-surface tabular">
                        {row.load}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Status donut */}
            <div className="flex flex-col justify-between rounded-xl bg-surface-container-low p-4 shadow-md md:col-span-4">
              <div className="flex items-center justify-between">
                <span className="font-headline-md font-semibold text-on-surface">Status</span>
                <button
                  type="button"
                  aria-label="Status details"
                  aria-expanded={statusOpen}
                  onClick={() => setStatusOpen((v) => !v)}
                  className={cn(
                    "rounded-full p-1 transition-colors hover:bg-surface-container hover:text-on-surface",
                    statusOpen ? "text-on-surface" : "text-outline",
                  )}
                >
                  <PieChart className="h-4 w-4" />
                </button>
              </div>
              <div className="relative my-2 flex items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
                  <circle cx="60" cy="60" fill="transparent" r="46" stroke="#f1f2f4" strokeWidth="16" />
                  <circle
                    className="drop-shadow-[0_0_6px_rgba(220,38,38,0.4)]"
                    cx="60" cy="60" fill="transparent" r="46"
                    stroke="#ef4444" strokeDasharray={`${activeDash} ${ratingCircumference - activeDash}`}
                    strokeDashoffset="0" strokeWidth="16"
                  />
                  <circle
                    cx="60" cy="60" fill="transparent" r="46"
                    stroke="#fca5a5" strokeDasharray={`${ratingCircumference - activeDash} ${activeDash}`}
                    strokeDashoffset={`${-activeDash}`} strokeWidth="16"
                  />
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-headline-sm font-bold text-on-surface tabular">{activePct}%</span>
                  <span className="font-label-sm text-[9px] uppercase tracking-wider text-outline">Active</span>
                </div>
              </div>
              {statusOpen ? (
                <div className="flex flex-col gap-1.5 rounded-xl bg-surface-container/70 p-2.5">
                  <div className="flex items-center justify-between font-label-sm text-on-surface-variant">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-secondary" /> Active
                    </span>
                    <span className="font-semibold text-on-surface tabular">{activeStaff}</span>
                  </div>
                  <div className="flex items-center justify-between font-label-sm text-on-surface-variant">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-surface-variant" /> Inactive
                    </span>
                    <span className="font-semibold text-on-surface tabular">{inactiveStaff}</span>
                  </div>
                  <div className="flex items-center justify-between font-label-sm text-on-surface-variant">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-surface-container-high" /> Total
                    </span>
                    <span className="font-semibold text-on-surface tabular">{totalStaff}</span>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-4 pt-1">
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-secondary" />
                    <span className="font-label-sm text-on-surface-variant">Active</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-surface-variant" />
                    <span className="font-label-sm text-on-surface-variant">Inactive</span>
                  </div>
                </div>
              )}
            </div>
          </div>
            </>
          ) : activeTab === "Consultation insights" ? (
            <ConsultationInsights consultations={dashboard.consultations} users={dashboard.users} />
          ) : activeTab === "Patient statistics" ? (
            <PatientStats consultations={dashboard.consultations} patients={dashboard.patients} />
          ) : (
            <DssEngineStatus consultations={dashboard.consultations} users={dashboard.users} />
          )}
        </div>

        {/* RIGHT / SIDEBAR: schedule panel */}
        <div className="flex flex-col gap-4 rounded-xl bg-surface-container-low p-4 shadow-md lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="font-headline-lg font-semibold text-on-surface">Schedule</span>
            <div className="flex items-center gap-2">
              <Link
                href="/consultations"
                aria-label="Schedule documents"
                title="Open consultation records"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-outline transition-colors hover:text-on-surface"
              >
                <FileText className="h-4 w-4" />
              </Link>
              <button
                type="button"
                aria-label="Add appointment"
                onClick={() => setApptModal(true)}
                className="glow-red flex h-8 w-8 items-center justify-center rounded-full bg-primary-container text-on-primary-container transition-all hover:bg-primary hover:text-on-primary"
              >
                <Plus className="h-4 w-4 font-bold" />
              </button>
            </div>
          </div>

          {/* Day strip */}
          <div className="flex items-center justify-between rounded-xl bg-surface-container/60 px-2 py-1">
            {week.map((d, i) => {
              const active = i === activeIndex;
              return (
                <button
                  type="button"
                  key={d.date}
                  aria-pressed={active}
                  onClick={() => setActiveIndex(i)}
                  className={cn(
                    "flex min-w-12 cursor-pointer flex-col items-center gap-1 rounded-xl px-2 py-1",
                    active
                      ? "bg-surface-container-high text-primary shadow-sm"
                      : "text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface",
                  )}
                >
                  <span className="font-label-sm">{d.label}</span>
                  <span
                    className={cn(
                      active ? "font-headline-sm font-bold text-on-surface" : "font-label-lg",
                    )}
                  >
                    {d.num}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Timeline */}
          <div className="relative flex flex-col gap-4 pl-14">
            <div className="absolute bottom-4 left-6 top-2 w-px border-l border-dashed border-outline" />
            {apptsLoading ? (
              <p className="pt-2 font-body-sm text-on-surface-variant">Loading appointments...</p>
            ) : visibleAppts.length === 0 ? (
              <p className="pt-2 font-body-sm text-on-surface-variant">
                No appointments scheduled for this day.
              </p>
            ) : (
              visibleAppts.map((appt, i) => {
                const meta = APPOINTMENT_ACCENTS[i % APPOINTMENT_ACCENTS.length];
                const Icon = APPOINTMENT_ICONS[i % APPOINTMENT_ICONS.length];
                const NoteIcon = APPOINTMENT_NOTE_ICONS[i % APPOINTMENT_NOTE_ICONS.length];
                return (
                  <div key={appt.startTime} className="relative flex flex-col gap-4">
                    <div className="absolute -left-14 top-1 rounded bg-surface-container px-1.5 py-0.5 font-label-sm text-outline">
                      {appt.startTime}
                    </div>
                    <div
                      className={cn(
                        "flex flex-col gap-2 rounded-xl border-l-4 bg-surface-container p-3 shadow-sm transition-all hover:bg-surface-container-high/40",
                        meta.accent,
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-body-md font-semibold text-on-surface">{appt.patientName}</span>
                        <Icon className="h-4 w-4 text-outline" />
                      </div>
                      <div className={cn("flex items-center gap-1", meta.tint)}>
                        <NoteIcon className="h-3.5 w-3.5" />
                        <span className="font-label-sm font-medium">{appt.reason}</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-surface-container-high pt-2">
                        <div className="flex items-center gap-1.5">
                          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-surface-container-highest text-[9px] font-semibold text-on-surface">
                            {initials(appt.providerName)}
                          </div>
                          <span className="text-[11px] font-body-sm text-on-surface-variant">
                            {appt.providerName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 font-label-sm text-[10px] text-outline">
                          <Clock className="h-3 w-3" />
                          <span>{appt.startTime}-{appt.endTime}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div className="relative flex items-center">
              <div className="absolute -left-14 rounded bg-surface-container px-1 py-0.5 font-label-sm text-on-surface-variant">
                11:00
              </div>
            </div>
          </div>

          <div className="flex items-center justify-center pt-1">
            <button
              type="button"
              aria-label={showAll ? "Show fewer appointments" : "View more appointments"}
              aria-expanded={showAll}
              onClick={() => setShowAll((v) => !v)}
              className="glow-red flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-primary transition-all hover:bg-surface-container-high"
            >
              <ChevronDown
                className={cn("h-4 w-4 transition-transform", showAll && "rotate-180")}
              />
            </button>
          </div>
        </div>
      </div>

      <Sheet
        open={apptModal}
        title="New appointment"
        onClose={() => setApptModal(false)}
      >
          <form onSubmit={addAppointment} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="font-label-md text-on-surface-variant">Patient name</span>
              <input
                autoFocus
                value={newAppt.name}
                onChange={(e) => setNewAppt((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Yemi Olawale"
                className="rounded-xl bg-surface-container px-3 py-2.5 font-body-sm text-on-surface outline-none ring-1 ring-inset ring-outline-variant placeholder:text-outline focus:ring-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-label-md text-on-surface-variant">Start time</span>
                <input
                  type="time"
                  value={newAppt.time}
                  onChange={(e) => setNewAppt((p) => ({ ...p, time: e.target.value }))}
                  className="rounded-xl bg-surface-container px-3 py-2.5 font-body-sm text-on-surface outline-none ring-1 ring-inset ring-outline-variant focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-label-md text-on-surface-variant">Assignee</span>
                <select
                  value={newAppt.doc}
                  onChange={(e) => setNewAppt((p) => ({ ...p, doc: e.target.value }))}
                  className="rounded-xl bg-surface-container px-3 py-2.5 font-body-sm text-on-surface outline-none ring-1 ring-inset ring-outline-variant focus:ring-primary"
                >
                  {baseStaff.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1.5">
              <span className="font-label-md text-on-surface-variant">Reason</span>
              <input
                value={newAppt.note}
                onChange={(e) => setNewAppt((p) => ({ ...p, note: e.target.value }))}
                placeholder="General Consultation"
                className="rounded-xl bg-surface-container px-3 py-2.5 font-body-sm text-on-surface outline-none ring-1 ring-inset ring-outline-variant placeholder:text-outline focus:ring-primary"
              />
            </label>
            <button type="submit" className={cn(buttonVariants(), "mt-1")}>
              <Plus className="h-4 w-4" /> Book appointment
            </button>
          </form>
      </Sheet>
    </div>
  );
}

function ConsultationInsights({
  consultations,
  users,
}: {
  consultations: DashboardData["consultations"];
  users: DashboardData["users"];
}) {
  const providerCounts: Record<string, number> = {};
  for (const c of consultations) {
    providerCounts[c.providerId] = (providerCounts[c.providerId] ?? 0) + 1;
  }
  const workload = users
    .map((u) => ({
      name: u.fullName,
      role: ROLE_LABEL[u.role] ?? u.role,
      count: providerCounts[u.id] ?? 0,
    }))
    .sort((a, b) => b.count - a.count);
  const maxLoad = Math.max(...workload.map((w) => w.count), 1);

  const statusCounts = new Map<string, number>();
  for (const c of consultations) {
    statusCounts.set(c.status, (statusCounts.get(c.status) ?? 0) + 1);
  }
  const statusOrder = ["COMPLETED", "REVIEW", "DRAFT", "ANALYZING", "CANCELLED"];
  const statusMeta: Record<string, { label: string; dot: string }> = {
    COMPLETED: { label: "Completed", dot: "bg-secondary" },
    REVIEW: { label: "Under review", dot: "bg-outline" },
    DRAFT: { label: "Draft", dot: "bg-outline-variant" },
    ANALYZING: { label: "Analyzing", dot: "bg-secondary" },
    CANCELLED: { label: "Cancelled", dot: "bg-error" },
  };
  const statusTotal = consultations.length || 1;
  const uniquePatients = new Set(consultations.map((c) => c.patientId)).size;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="rounded-xl bg-surface-container-low p-4 shadow-md md:col-span-7">
          <span className="font-headline-md font-semibold text-on-surface">Clinician workload</span>
          <p className="mt-0.5 font-body-sm text-on-surface-variant">
            Consultations handled per provider
          </p>
          <div className="mt-3 flex flex-col gap-2.5">
            {workload.map((w) => (
              <div key={w.name} className="flex items-center gap-3">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary-container font-label-sm font-bold text-on-secondary-container">
                  {initials(w.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-body-md font-medium text-on-surface">
                      {w.name}
                    </span>
                    <span className="font-label-sm text-on-surface-variant">
                      {w.role}
                      {w.count > 0
                        ? ` · ${w.count} consult${w.count === 1 ? "" : "s"}`
                        : ""}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-container">
                    <div
                      className="h-full rounded-full bg-primary/60"
                      style={{ width: `${(w.count / maxLoad) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-4 md:col-span-5">
          <div className="rounded-xl bg-surface-container-low p-4 shadow-md">
            <span className="font-headline-sm font-semibold text-on-surface">
              Consultations by status
            </span>
            <div className="mt-3 flex flex-col gap-2">
              {statusOrder
                .filter((s) => (statusCounts.get(s) ?? 0) > 0)
                .map((s) => {
                  const meta = statusMeta[s];
                  const n = statusCounts.get(s) ?? 0;
                  return (
                    <div key={s} className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      <span className="flex-1 font-label-sm text-on-surface-variant">
                        {meta.label}
                      </span>
                      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-surface-container">
                        <div
                          className="h-full rounded-full bg-secondary/70"
                          style={{ width: `${(n / statusTotal) * 100}%` }}
                        />
                      </div>
                      <span className="w-6 text-right font-label-sm font-semibold text-on-surface tabular">
                        {n}
                      </span>
                    </div>
                  );
                })}
            </div>
            {statusCounts.size === 0 && (
              <p className="mt-2 font-body-sm text-on-surface-variant">
                No consultations logged yet.
              </p>
            )}
          </div>
          <div className="rounded-xl bg-surface-container-low p-4 shadow-md">
            <span className="font-label-sm uppercase tracking-wider text-outline">
              Unique patients seen
            </span>
            <p className="mt-1 font-display-lg font-bold tracking-tight text-on-surface tabular">
              {uniquePatients}
            </p>
            <span className="font-label-sm text-on-surface-variant">
              across {consultations.length} consultations
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PatientStats({
  consultations,
  patients,
}: {
  consultations: DashboardData["consultations"];
  patients: DashboardData["patients"];
}) {
  const genderCounts = { FEMALE: 0, MALE: 0, OTHER: 0 };
  for (const p of patients) {
    genderCounts[p.gender] = (genderCounts[p.gender] ?? 0) + 1;
  }
  const { FEMALE: female, MALE: male, OTHER: other } = genderCounts;
  const genderTotal = female + male + other || 1;

  const buckets = [
    { label: "< 5 yrs", count: 0, color: "bg-primary" },
    { label: "5-15", count: 0, color: "bg-secondary" },
    { label: "15-60", count: 0, color: "bg-tertiary" },
    { label: "60+", count: 0, color: "bg-outline" },
  ];
  for (const p of patients) {
    const age = calculateAge(p.dateOfBirth);
    if (age < 5) buckets[0].count++;
    else if (age < 15) buckets[1].count++;
    else if (age < 60) buckets[2].count++;
    else buckets[3].count++;
  }
  const ageTotal = patients.length || 1;

  const diagnosisCounts = new Map<string, number>();
  for (const c of consultations) {
    const key = (c.resultTop?.diseaseName ?? c.finalDiagnosis) || "Pending diagnosis";
    diagnosisCounts.set(key, (diagnosisCounts.get(key) ?? 0) + 1);
  }
  const topDiagnosis = [...diagnosisCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const uniquePatients = new Set(consultations.map((c) => c.patientId)).size;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: "Patients registered", value: patients.length },
          { label: "Unique patients seen", value: uniquePatients },
          { label: "Consultations logged", value: consultations.length },
        ].map((s) => (
          <div key={s.label} className="rounded-xl bg-surface-container-low p-4 shadow-md">
            <span className="font-label-sm uppercase tracking-wider text-outline">{s.label}</span>
            <p className="mt-1 font-display-lg font-bold tracking-tight text-on-surface tabular">
              {s.value}
            </p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-surface-container-low p-4 shadow-md">
          <span className="font-headline-sm font-semibold text-on-surface">Gender split</span>
          <p className="mt-0.5 font-label-sm text-on-surface-variant">Registered patients</p>
          <div className="mt-3 flex h-2.5 gap-1 overflow-hidden rounded-full bg-surface-container">
            {female > 0 && (
              <div className="h-full rounded-full bg-error" style={{ width: `${(female / genderTotal) * 100}%` }} />
            )}
            {male > 0 && (
              <div className="h-full rounded-full bg-secondary/70" style={{ width: `${(male / genderTotal) * 100}%` }} />
            )}
            {other > 0 && (
              <div className="h-full rounded-full bg-surface-variant" style={{ width: `${(other / genderTotal) * 100}%` }} />
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-label-sm text-on-surface-variant">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-error" /> Female {female}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-secondary/70" /> Male {male}
            </span>
            {other > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-surface-variant" /> Other {other}
              </span>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-surface-container-low p-4 shadow-md">
          <span className="font-headline-sm font-semibold text-on-surface">Age structure</span>
          <p className="mt-0.5 font-label-sm text-on-surface-variant">Registered patients</p>
          <div className="mt-3 flex flex-col gap-2">
            {buckets.map((b) => (
              <div key={b.label} className="flex items-center gap-2">
                <span className="w-14 shrink-0 font-label-sm text-on-surface-variant">
                  {b.label}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container">
                  <div
                    className={cn("h-full rounded-full", b.color)}
                    style={{ width: `${(b.count / ageTotal) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-right font-label-sm text-on-surface tabular">
                  {b.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-xl bg-surface-container-low p-4 shadow-md">
        <span className="font-headline-sm font-semibold text-on-surface">Top DSS diagnosis</span>
        {topDiagnosis ? (
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display-lg font-bold tracking-tight text-on-surface">
              {topDiagnosis[0]}
            </span>
            <span className="font-label-sm text-on-surface-variant">
              {topDiagnosis[1]} consultation{topDiagnosis[1] === 1 ? "" : "s"}
            </span>
          </div>
        ) : (
          <p className="mt-1 font-body-sm text-on-surface-variant">No DSS results yet.</p>
        )}
      </div>
    </div>
  );
}

function DssEngineStatus({
  consultations,
  users,
}: {
  consultations: DashboardData["consultations"];
  users: DashboardData["users"];
}) {
  const analyzed = consultations.filter((c) => c.resultTop);
  const countByDisease = new Map<string, number>();
  for (const c of analyzed) {
    const name = c.resultTop?.diseaseName ?? "Unknown";
    countByDisease.set(name, (countByDisease.get(name) ?? 0) + 1);
  }
  const top = [...countByDisease.entries()].sort((a, b) => b[1] - a[1]);
  const total = analyzed.length || 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: "Consultations analyzed", value: analyzed.length },
          { label: "Distinct DSS diagnoses", value: countByDisease.size },
          { label: "Active clinicians", value: users.filter((u) => u.isActive).length },
        ].map((m) => (
          <div key={m.label} className="rounded-xl bg-surface-container-low p-4 shadow-md">
            <span className="font-label-sm uppercase tracking-wider text-outline">{m.label}</span>
            <p className="mt-1 font-display-lg font-bold tracking-tight text-on-surface tabular">
              {m.value}
            </p>
          </div>
        ))}
      </div>
      <div className="rounded-xl bg-surface-container-low p-4 shadow-md">
        <span className="font-headline-md font-semibold text-on-surface">
          Top DSS recommendations
        </span>
        <p className="mt-0.5 font-body-sm text-on-surface-variant">
          Distribution of the DSS top match across logged consultations
        </p>
        {top.length === 0 ? (
          <p className="mt-3 font-body-sm text-on-surface-variant">
            No DSS analyses recorded yet. Complete a consultation to generate results.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2.5">
            {top.map(([name, n]) => (
              <div key={name} className="flex items-center gap-3">
                <span className="w-32 shrink-0 truncate font-body-md font-medium text-on-surface">
                  {name}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-container">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(n / total) * 100}%` }}
                  />
                </div>
                <span className="w-8 text-right font-label-sm text-on-surface tabular">{n}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
