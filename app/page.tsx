import type { Metadata } from "next";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  ClipboardList,
  Database,
  FileText,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from "lucide-react";

export const metadata: Metadata = {
  title: "PHC DSS — Primary Healthcare Decision Support Demo",
  description:
    "A demo side project exploring symptom-driven clinical decision support with a local rule engine and sample data.",
};

const features = [
  {
    icon: BrainCircuit,
    title: "Symptom-Driven Reasoning",
    description:
      "Clinicians enter patient symptoms and the system evaluates them against a structured clinical knowledge base.",
  },
  {
    icon: ClipboardList,
    title: "Differential Diagnosis",
    description:
      "Ranked diagnostic suggestions help providers consider conditions they might otherwise overlook.",
  },
  {
    icon: Database,
    title: "Clinical Knowledge Base",
    description:
      "A curated knowledge base of diseases, symptoms, and treatment recommendations keeps support accurate.",
  },
  {
    icon: FileText,
    title: "Guided Treatment Plans",
    description:
      "Suggested treatments accompany each diagnosis, supporting consistent and complete care.",
  },
  {
    icon: Activity,
    title: "Patient Records",
    description:
      "Encounter history is preserved, giving providers full context for follow-up care and referrals.",
  },
  {
    icon: ShieldCheck,
    title: "Provider in Control",
    description:
      "The system assists — it never decides alone. The clinician always makes the final call.",
  },
];

const steps = [
  {
    number: "01",
    title: "Record the consultation",
    description:
      "The provider begins a new consultation and captures the patient's presenting symptoms.",
  },
  {
    number: "02",
    title: "Get diagnostic suggestions",
    description:
      "The system matches symptoms against the knowledge base and returns ranked possible diagnoses.",
  },
  {
    number: "03",
    title: "Review and confirm",
    description:
      "The provider reviews suggestions, applies clinical judgment, confirms the diagnosis, and records treatment.",
  },
  {
    number: "04",
    title: "Keep the record",
    description:
      "The consultation is saved to patient history for future reference and continuity of care.",
  },
];

const stats = [
  { value: "Ranked", label: "diagnostic suggestions per encounter" },
  { value: "Rule-based", label: "deterministic reasoning engine" },
  { value: "Offline", label: "no external services required" },
  { value: "Seeded", label: "sample patients & demo accounts" },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-background">
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface-bright/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary font-headline-md text-on-primary">
              <HeartPulse className="h-5 w-5" />
            </span>
            <span className="font-headline-md uppercase tracking-wide text-on-surface">
              PHC&nbsp;DSS
            </span>
          </div>
          <nav className="hidden items-center gap-6 font-body-sm text-on-surface-variant md:flex">
            <a href="#features" className="transition-colors hover:text-primary">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-primary">
              How It Works
            </a>
            <a href="#demo" className="transition-colors hover:text-primary">
              Try the Demo
            </a>
          </nav>
        </div>
      </header>

      <section className="bg-clinical-grid relative overflow-hidden">
        <div className="pointer-events-none absolute -right-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-primary-container/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-primary/5 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-6 py-24 sm:py-32">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary-container px-3 py-1 font-label-sm text-on-primary-container">
            <Sparkles className="h-3.5 w-3.5" />
            Demo Side Project · Runs Offline
          </div>

          <h1 className="font-display-lg mt-8 max-w-4xl text-balance uppercase text-on-surface">
            Symptom-driven decision support for primary health care
          </h1>

          <p className="font-body-md mt-6 max-w-2xl text-on-surface-variant">
            PHC DSS is a hands-on demo exploring how a structured knowledge base
            and a weighted rule engine can suggest differential diagnoses and
            guided treatment plans at the point of care.
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href="/login"
              className="flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-headline-sm text-on-primary transition-opacity hover:opacity-90"
            >
              Open the Demo
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#how-it-works"
              className="rounded-lg border border-outline bg-surface-bright px-6 py-3 font-headline-sm text-on-surface transition-colors hover:border-primary hover:text-primary"
            >
              Explore the System
            </a>
          </div>

          <p className="mt-4 flex items-center gap-1.5 font-body-sm text-on-surface-variant">
            <ShieldCheck className="h-4 w-4 text-secondary" />
            Sample data only · Not for clinical use
          </p>

          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-outline-variant bg-surface-bright px-5 py-4"
              >
                <p className="font-headline-lg text-primary">{stat.value}</p>
                <p className="font-body-sm mt-1 text-on-surface-variant">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-outline-variant bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="font-headline-sm uppercase tracking-[0.15em] text-on-surface-variant">
              What It Does
            </p>
            <h2 className="font-display-lg mt-4 text-on-surface">
              Built to support, not replace, clinical judgment
            </h2>
            <p className="font-body-md mt-4 text-on-surface-variant">
              Every feature is designed around a simple principle: the system
              assists providers so that diagnosis accuracy improves while the
              clinician remains in control.
            </p>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div
                key={feature.title}
                className="group rounded-xl border border-outline-variant bg-surface-bright p-6 transition-all hover:border-primary/40 hover:shadow-md"
              >
                <span className="flex size-11 items-center justify-center rounded-lg bg-primary-container text-primary transition-colors group-hover:bg-primary group-hover:text-on-primary">
                  <feature.icon className="h-5 w-5" />
                </span>
                <h3 className="font-headline-md mt-5 text-on-surface">
                  {feature.title}
                </h3>
                <p className="font-body-sm mt-2 text-on-surface-variant">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-t border-outline-variant bg-surface-bright">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="font-headline-sm uppercase tracking-[0.15em] text-on-surface-variant">
              How It Works
            </p>
            <h2 className="font-display-lg mt-4 text-on-surface">
              From symptoms to a supported decision
            </h2>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <div key={step.number} className="relative rounded-xl border border-outline-variant bg-surface p-6">
                <span className="font-code-metric text-3xl text-primary/30">
                  {step.number}
                </span>
                <h3 className="font-headline-md mt-4 text-on-surface">
                  {step.title}
                </h3>
                <p className="font-body-sm mt-2 text-on-surface-variant">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className="bg-clinical-grid border-t border-outline-variant">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="rounded-xl border border-primary/25 bg-surface-bright p-8 sm:p-10">
            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-5">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary">
                  <Stethoscope className="h-7 w-7" />
                </span>
                <div>
                  <h2 className="font-headline-lg max-w-2xl text-balance text-on-surface">
                    Try the demo
                  </h2>
                  <p className="font-body-md mt-2 max-w-xl text-on-surface-variant">
                    Sign in with a seeded demo account to explore consultations,
                    diagnosis support, patient records, and evaluation tools. No
                    setup, no internet, no real patient data.
                  </p>
                  <p className="font-body-sm mt-3 text-on-surface-variant">
                    Doctor:{" "}
                    <span className="font-code-metric text-on-surface">
                      dr.ekpenyong@phc.local
                    </span>{" "}
                    · Admin:{" "}
                    <span className="font-code-metric text-on-surface">
                      admin@phc.local
                    </span>{" "}
                    · Password:{" "}
                    <span className="font-code-metric text-on-surface">
                      demo-pass
                    </span>
                  </p>
                </div>
              </div>
              <a
                href="/login"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-6 py-3 font-headline-sm text-on-primary transition-opacity hover:opacity-90"
              >
                Open the Demo
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-outline-variant bg-surface">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary font-headline-sm text-on-primary">
                <HeartPulse className="h-4 w-4" />
              </span>
              <span className="font-headline-md uppercase tracking-wide text-on-surface">
                PHC&nbsp;DSS
              </span>
            </div>
            <p className="font-body-sm text-on-surface-variant">
              Made by{" "}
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
          <div className="mt-6 flex flex-col items-center justify-between gap-2 border-t border-outline-variant pt-6 font-body-sm text-on-surface-variant sm:flex-row">
            <p className="flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
              Demo side project · Assists providers, never decides alone
            </p>
            <p className="uppercase tracking-widest">Not for clinical use</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
