"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import type { User } from "@/types";
import {
  clearRememberedEmail,
  getRememberedEmail,
  setRememberedEmail,
  setSession,
} from "@/lib/session";

const DEMO_PASSWORD = "demo-pass";

const DEMO_CARDS = [
  {
    role: "Doctor",
    email: "dr.ekpenyong@phc.local",
    title: "Dr. Ekpenyong Effiong",
    initials: "EE",
    dot: "bg-secondary",
    ring: "ring-secondary/30",
  },
  {
    role: "Doctor",
    email: "dr.imaobong@phc.local",
    title: "Dr. Imaobong Ekanem",
    initials: "IE",
    dot: "bg-tertiary-fixed-dim",
    ring: "ring-tertiary-fixed-dim/30",
  },
  {
    role: "Admin",
    email: "admin@phc.local",
    title: "Ekaette Bassey",
    initials: "EB",
    dot: "bg-primary",
    ring: "ring-primary/30",
  },
];

async function signInAs({ email, password }: { email: string; password: string }) {
  const { user } = await api.login(email, password);
  return user;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(() => getRememberedEmail());
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() => getRememberedEmail().length > 0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [quickLoading, setQuickLoading] = useState<string | null>(null);
  const [mockLoading, setMockLoading] = useState(false);

  function completeLogin(user: User) {
    setSession(user);
    if (remember) setRememberedEmail(user.email);
    else clearRememberedEmail();
    const next = searchParams.get("next");
    router.push(next && next.startsWith("/") ? next : "/dashboard");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    setLoading(true);
    signInAs({ email, password })
      .then((user) => {
        setTimeout(() => {
          if (!user) {
            setError("No account found for that email. Pick a demo account below.");
            setLoading(false);
            return;
          }
          completeLogin(user);
        }, 400);
      })
      .catch(() => {
        setError("Invalid credentials. Check your email and password.");
        setLoading(false);
      });
  }

  function handleQuickSignIn(demoEmail: string) {
    setError("");
    setQuickLoading(demoEmail);
    signInAs({ email: demoEmail, password: DEMO_PASSWORD })
      .then((user) => {
        setTimeout(() => {
          if (user) {
            completeLogin(user);
          } else {
            setQuickLoading(null);
            setError("No account found for that email.");
          }
        }, 350);
      })
      .catch(() => {
        setQuickLoading(null);
        setError("Could not verify credentials. Check the server connection.");
      });
  }

  function handleMockSignIn() {
    setError("");
    setMockLoading(true);
    api.demoLogin()
      .then(({ user }) => completeLogin(user))
      .catch(() => {
        setMockLoading(false);
        setError("Could not start mock-data mode. Check the server connection.");
      });
  }

  const selectedEmail = email.toLowerCase();

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Email address</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="dr.ekpenyong@phc.local"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            required
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="password">Password</Label>
          <Link
            href="/forgot-password"
            className="font-label-sm font-medium text-primary transition-colors hover:text-secondary"
          >
            Forgot password?
          </Link>
        </div>
        <div className="mt-1.5 mb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1 font-label-sm text-on-surface-variant">
            <ShieldCheck className="h-3.5 w-3.5 text-secondary" />
            Demo accounts without a personal password use: {DEMO_PASSWORD}
          </span>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
          <Input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="demo-pass"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
            required
            className="pl-9 pr-10"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-on-surface-variant transition-colors hover:text-on-surface"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <label className="flex cursor-pointer items-center gap-2 font-body-sm text-on-surface-variant">
        <input
          type="checkbox"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="h-4 w-4 rounded border-outline accent-secondary"
        />
        Remember my email on this device
      </label>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-error/30 bg-error-container/30 p-3 font-body-sm text-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <Button type="submit" className="w-full" size="lg" disabled={loading}>
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <LogIn className="h-4 w-4" />
        )}
        {loading ? "Signing in…" : "Sign in to PHC DSS"}
      </Button>

      <button
        type="button"
        disabled={loading || quickLoading !== null || mockLoading}
        onClick={handleMockSignIn}
        className="flex w-full items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary-container/40 px-4 py-3 text-left transition-colors hover:bg-primary-container disabled:cursor-wait disabled:opacity-70"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
            {mockLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-body-md font-semibold text-on-surface">
              Explore with mock data (no database)
            </span>
            <span className="font-label-sm text-on-surface-variant">
              demo@phc.local · seeded sample data in memory
            </span>
          </span>
        </span>
        <ArrowRight className="h-4 w-4 shrink-0 text-primary" />
      </button>

      <div>
        <div className="mb-2 flex items-center gap-2 font-label-sm uppercase tracking-wider text-on-surface-variant">
          <span className="h-px flex-1 bg-outline-variant" />
          One-click demo access
          <span className="h-px flex-1 bg-outline-variant" />
        </div>
        <div className="grid grid-cols-1 gap-2">
          {DEMO_CARDS.map((demo) => {
            const selected = selectedEmail === demo.email;
            const busy = quickLoading === demo.email;
            return (
              <button
                key={demo.email}
                type="button"
                disabled={loading || quickLoading !== null}
                onClick={() => handleQuickSignIn(demo.email)}
                aria-pressed={selected}
                className={`flex items-center justify-between gap-3 rounded-lg border bg-surface-container-lowest px-3 py-2 text-left font-body-md transition-all hover:bg-surface-container disabled:cursor-wait disabled:opacity-70 ${selected ? "ring-2 " + demo.ring : "border-outline-variant"}`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${demo.dot} font-label-sm font-semibold text-on-primary`}
                  >
                    {busy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      demo.initials
                    )}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium text-on-surface">{demo.title}</span>
                    <span className="truncate font-label-sm text-on-surface-variant">
                      {demo.role} • {demo.email}
                    </span>
                  </span>
                </span>
                {selected && !busy ? (
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                ) : (
                  <span className="h-2 w-2 shrink-0 rounded-full bg-outline-variant" />
                )}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-center font-label-sm text-on-surface-variant">
          Click any account to sign in instantly, or use the form above.
        </p>
      </div>
    </form>
  );
}