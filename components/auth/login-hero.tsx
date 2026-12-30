"use client";

import { motion } from "framer-motion";
import {
  Activity,
  Bell,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { AnimatedNumber } from "@/components/dashboard/animated-number";

export interface LoginHeroStats {
  rollingConsultations: number;
  avgInferenceSec: number;
  dssAccuracyPct: number;
  patientsRegistered: number;
  consultationsLogged: number;
  redFlagRules: number;
}

const FEATURES = [
  {
    icon: Stethoscope,
    title: "Assists healthcare providers",
    desc: "Guided history-taking through symptom-driven triage at the point of care.",
  },
  {
    icon: ShieldCheck,
    title: "Recommended, never decides alone",
    desc: "The clinician stays in control. The DSS suggests, the provider decides.",
  },
  {
    icon: HeartPulse,
    title: "Evidence-based rule engine",
    desc: "Weighted symptom rules and red-flag detection tuned for primary care.",
  },
];

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
  },
};

function ECGLine() {
  return (
    <svg
      viewBox="0 0 400 48"
      className="h-12 w-full text-secondary"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M-10 24 H80 L90 24 L98 8 L110 40 L120 24 H190 L198 24 L206 14 L214 34 L222 24 H300 L308 24 L316 12 L328 36 L338 24 H410"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="ecg-path"
      />
    </svg>
  );
}

export function LoginHero({ stats }: { stats: LoginHeroStats }) {
  const TILES = [
    { label: "Rolling consultations", value: stats.rollingConsultations, suffix: "" },
    { label: "Avg DSS inference", value: stats.avgInferenceSec, decimals: 2, suffix: "s" },
    { label: "DSS accuracy (benchmark)", value: stats.dssAccuracyPct, decimals: 0, suffix: "%" },
  ];

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="hidden flex-col gap-6 lg:flex"
    >
      <motion.div
        variants={item}
        className="rounded-xl bg-surface-container-low p-5 shadow-sm"
      >
        <ECGLine />
        <div className="mt-3 flex items-center gap-3">
          <div className="glow-red flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-label-sm uppercase tracking-wider text-outline">
              Central PHC Cross River
            </span>
            <span className="font-headline-sm font-semibold text-on-surface">
              PHC Decision Support System
            </span>
          </div>
        </div>
      </motion.div>

      <motion.div variants={item}>
        <h1 className="font-display-lg text-on-surface">
          Better triage,
          <br />
          <span className="text-primary">better outcomes.</span>
        </h1>
        <p className="mt-3 max-w-md font-body-md text-on-surface-variant">
          A clinical decision support system improving diagnosis accuracy in
          primary health care — one consultation at a time.
        </p>
      </motion.div>

      <motion.div
        variants={item}
        className="grid grid-cols-3 gap-3"
      >
        {TILES.map((s) => (
          <div
            key={s.label}
            className="rounded-xl bg-surface-container-low p-4 shadow-sm"
          >
            <AnimatedNumber
              to={s.value}
              decimals={s.decimals ?? 0}
              duration={1.6}
              suffix={s.suffix}
              className="block font-display-lg font-bold tracking-tight text-on-surface tabular"
            />
            <span className="mt-1 block font-label-sm text-on-surface-variant">
              {s.label}
            </span>
          </div>
        ))}
      </motion.div>

      <motion.div variants={item} className="flex flex-col gap-3">
        {FEATURES.map((f) => (
          <div
            key={f.title}
            className="flex items-start gap-3 rounded-xl bg-surface-container-low p-4 shadow-sm transition-colors hover:bg-surface-container"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-container/70 text-primary">
              <f.icon className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-headline-sm font-semibold text-on-surface">{f.title}</h3>
              <p className="mt-0.5 font-body-sm text-on-surface-variant">{f.desc}</p>
            </div>
          </div>
        ))}
      </motion.div>

      <motion.div variants={item} className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-surface-container-low px-4 py-2 shadow-sm">
          <Users className="h-3.5 w-3.5 text-secondary" />
          <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
            {stats.patientsRegistered} patients registered
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-4 py-2 shadow-sm">
          <Activity className="h-3.5 w-3.5 text-primary" />
          <span className="font-label-sm uppercase tracking-wider text-primary">
            {stats.consultationsLogged} consultations logged
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container-low px-4 py-2 shadow-sm">
          <Bell className="h-3.5 w-3.5 text-secondary" />
          <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
            {stats.redFlagRules} red-flag rules
          </span>
        </span>
      </motion.div>
    </motion.div>
  );
}