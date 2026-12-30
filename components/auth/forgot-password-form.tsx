"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  KeyRound,
  Loader2,
  Mail,
  MailCheck,
} from "lucide-react";
import { LoginCard } from "@/components/auth/login-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [resetUrl, setResetUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        resetUrl?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Could not start the password reset.");
        return;
      }
      setSent(true);
      setResetUrl(data.resetUrl ?? null);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fullUrl = resetUrl
    ? typeof window !== "undefined"
      ? `${window.location.origin}${resetUrl}`
      : resetUrl
    : "";

  return (
    <div className="bg-clinical-grid relative flex min-h-screen items-center justify-center overflow-hidden bg-surface p-4">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary-container/60 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[28rem] w-[28rem] rounded-full bg-secondary-container/50 blur-3xl" />

      <Link
        href="/login"
        className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-lg border border-outline bg-surface-bright px-3 py-2 font-label-md text-on-surface transition-colors hover:border-primary hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to sign in
      </Link>

      <div className="relative w-full max-w-md">
        <LoginCard>
          {!sent ? (
            <form onSubmit={submit} className="space-y-4">
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-primary-container text-on-primary-container">
                  <KeyRound className="h-6 w-6" />
                </div>
                <p className="font-body-sm text-on-surface-variant">
                  Enter your staff email and we&apos;ll create a one-time password reset link.
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="forgot-email">Email address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" />
                  <Input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@phc.local"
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
              {error ? (
                <p className="rounded-lg border border-error/30 bg-error-container/30 p-3 font-body-sm text-on-error-container">
                  {error}
                </p>
              ) : null}
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MailCheck className="h-4 w-4" />
                )}
                {loading ? "Generating link…" : "Send reset link"}
              </Button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col items-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-container text-on-secondary-container">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <p className="font-body-sm text-on-surface-variant">
                  {resetUrl
                    ? "Reset link created. It expires in 30 minutes and can be used once."
                    : "If that email belongs to an active account, a reset link has been created."}
                </p>
              </div>
              {resetUrl ? (
                <div className="space-y-2">
                  <p className="font-label-sm text-on-surface-variant">
                    Demo mode — in production this link is emailed. Copy it here:
                  </p>
                  <div className="flex items-center gap-2 rounded-lg border border-outline bg-surface-container px-3 py-2">
                    <code className="min-w-0 flex-1 truncate font-code-metric text-xs text-on-surface">
                      {fullUrl}
                    </code>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(fullUrl);
                          setCopied(true);
                        } catch {
                          setCopied(false);
                        }
                      }}
                      className="shrink-0 rounded-md p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
                      aria-label="Copy reset link"
                    >
                      {copied ? (
                        <CheckCircle2 className="h-4 w-4 text-secondary" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <Button className="w-full" onClick={() => router.push(resetUrl)}>
                    <KeyRound className="h-4 w-4" />
                    Open reset page
                  </Button>
                </div>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setSent(false);
                  setResetUrl(null);
                }}
              >
                Use a different email
              </Button>
            </div>
          )}
        </LoginCard>
      </div>
    </div>
  );
}