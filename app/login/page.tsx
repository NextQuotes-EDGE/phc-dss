import Link from "next/link";
import { Suspense } from "react";
import { Activity, ArrowLeft, ShieldCheck, Stethoscope } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";
import { LoginHero, type LoginHeroStats } from "@/components/auth/login-hero";
import { LoginCard } from "@/components/auth/login-card";
import { getAllConsultations, getAllPatients, getAllRedFlags, getEvaluationSnapshot } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  let stats: LoginHeroStats = {
    rollingConsultations: 0,
    avgInferenceSec: 0,
    dssAccuracyPct: 0,
    patientsRegistered: 0,
    consultationsLogged: 0,
    redFlagRules: 0,
  };
  try {
    const [consultations, patients, redFlags, snapshot] = await Promise.all([
      getAllConsultations(),
      getAllPatients(),
      getAllRedFlags(),
      getEvaluationSnapshot(),
    ]);
    stats = {
      rollingConsultations: consultations.length,
      avgInferenceSec: snapshot.stats.dssAvgLatencySec,
      dssAccuracyPct: Math.round(snapshot.stats.dssAccuracy),
      patientsRegistered: patients.length,
      consultationsLogged: consultations.length,
      redFlagRules: redFlags.length,
    };
  } catch {
    // Public page stays available with defaults if the database is unreachable.
  }

  return (
    <div className="bg-clinical-grid relative flex min-h-screen items-center justify-center overflow-hidden bg-surface p-4 lg:p-8">
      {/* Ambient glow orbs */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary-container/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-secondary-container/50 blur-3xl" />
      <div className="pointer-events-none absolute right-1/4 top-1/4 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />

      <div className="relative w-full max-w-[1560px] lg:grid lg:grid-cols-2 lg:items-center lg:gap-12">
        {/* Back button */}
        <Link
          href="/"
          className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-lg border border-outline bg-surface-bright px-3 py-2 font-label-md text-on-surface transition-colors hover:border-primary hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        {/* Brand / value proposition panel */}
        <LoginHero stats={stats} />

        {/* Login card */}
        <div className="mx-auto w-full max-w-md">
          {/* Compact brand header for small screens */}
          <div className="mb-6 text-center lg:hidden">
            <div className="glow-red mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
              <Activity className="h-6 w-6" />
            </div>
            <h1 className="font-headline-lg text-primary">
              PHC Decision Support System
            </h1>
            <p className="mt-1 font-body-sm text-on-surface-variant">
              Improving diagnosis accuracy in primary health care
            </p>
          </div>

          <LoginCard>
            <Suspense fallback={null}>
              <LoginForm />
            </Suspense>
          </LoginCard>

          <div className="mt-5 flex flex-col items-center gap-2 font-body-sm text-on-surface-variant">
            <div className="flex items-start justify-center gap-4">
              <span className="flex items-center gap-1.5">
                <Stethoscope className="h-3.5 w-3.5 text-secondary" />
                Assists providers
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
                Never decides alone
              </span>
            </div>
            <p>
              Demo by{" "}
              <a
                href="https://nextquotesedge.vercel.app/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                NextQuotesEdge
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}