"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  BookOpen,
  ClipboardEdit,
  ClipboardList,
  FlaskConical,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Microscope,
  Settings,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { clearSession, useSession } from "@/lib/session";
import { downloadBlob } from "@/lib/pdf";
import type { User } from "@/types";

type NavAccess = (role: User["role"]) => boolean;
type NavItem = { href: string; label: string; icon: React.ElementType; allowed?: NavAccess };

const ADMIN = "ADMIN";
const CLINICAL_REPORT_ROLES: User["role"][] = ["ADMIN", "DOCTOR", "NURSE"];
const ALL_ROLES: User["role"][] = ["ADMIN", "DOCTOR", "NURSE", "HEALTH_WORKER"];
const SURVEY_ROLES: User["role"][] = ["DOCTOR", "NURSE", "HEALTH_WORKER"];

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, allowed: (r) => ALL_ROLES.includes(r) },
  { href: "/consultations", label: "Consultations", icon: ClipboardList, allowed: (r) => ALL_ROLES.includes(r) },
  { href: "/diagnosis", label: "Diagnosis", icon: FlaskConical, allowed: (r) => ALL_ROLES.includes(r) },
  { href: "/patients", label: "Patients", icon: Users, allowed: (r) => ALL_ROLES.includes(r) },
  { href: "/history", label: "History", icon: History, allowed: (r) => CLINICAL_REPORT_ROLES.includes(r) },
  { href: "/evaluation", label: "Evaluation", icon: Microscope, allowed: (r) => CLINICAL_REPORT_ROLES.includes(r) },
  { href: "/survey", label: "Survey", icon: ClipboardEdit, allowed: (r) => SURVEY_ROLES.includes(r) },
  { href: "/admin", label: "Admin", icon: Settings, allowed: (r) => r === ADMIN },
  { href: "/admin/survey", label: "Survey Report", icon: BarChart3, allowed: (r) => r === ADMIN },
];

function activeNavHref(pathname: string, items: NavItem[]): string | undefined {
  const matches = items.filter(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return matches.sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession();
  const [menuOpen, setMenuOpen] = useState(false);

  function handleSignOut() {
    api.logout().catch(() => {});
    clearSession();
    router.push("/login");
  }

  function handleManual() {
    fetch("/api/reports/manual", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Manual failed");
        return res.blob();
      })
      .then((blob) => downloadBlob("phc-dss-user-manual.pdf", blob))
      .catch(() => {});
  }

  const items = NAV_ITEMS.filter(
    (item) => !item.allowed || (session && item.allowed(session.role)),
  );
  const activeHref = activeNavHref(pathname, items);

  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant/60 bg-surface/85 backdrop-blur-md">
      <div className="relative mx-auto flex h-16 max-w-[1560px] items-center justify-between gap-3 px-4 lg:px-8">
        {/* Brand */}
        <Link href="/dashboard" className="flex shrink-0 items-center gap-2.5">
          <div className="glow-red flex h-9 w-9 items-center justify-center rounded-full bg-primary text-on-primary">
            <Activity className="h-5 w-5" />
          </div>
          <div className="flex flex-col leading-tight">
            <span className="flex items-center gap-1.5 font-headline-sm font-bold tracking-tight text-on-surface">
              PHC DSS
              <span className="glow-red h-1.5 w-1.5 rounded-full bg-primary" />
            </span>
            <span className="font-label-sm text-outline uppercase tracking-wider">
              Primary Healthcare Platform
            </span>
          </div>
        </Link>

        {/* Center pill nav */}
        <nav className="hidden items-center gap-0.5 rounded-full bg-surface-container-low p-1 shadow-sm lg:flex">
          {items.map((item) => {
            const active = item.href === activeHref;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-4 py-1.5 font-label-md transition-all",
                  active
                    ? "glow-red bg-surface-container font-semibold text-primary"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span className="hidden xl:inline">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User + sign out */}
        <div className="flex shrink-0 items-center gap-2">
          {session ? (
            <div className="hidden flex-col items-end leading-tight md:flex">
              <span className="font-label-sm font-semibold text-on-surface">
                {session.fullName}
              </span>
              <span className="font-label-sm uppercase tracking-wider text-on-surface-variant">
                {session.role.replace("_", " ")}
              </span>
            </div>
          ) : null}
          <button
            type="button"
            onClick={handleManual}
            aria-label="Download user manual"
            title="Download user manual (PDF)"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:text-primary"
          >
            <BookOpen className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:text-error"
          >
            <LogOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-container text-on-surface-variant transition-colors hover:text-on-surface lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {/* Mobile nav panel */}
        {menuOpen ? (
          <div
            id="mobile-nav"
            className="absolute inset-x-0 top-full border-b border-outline-variant/60 bg-surface/95 px-4 pb-4 pt-2 shadow-lg backdrop-blur-md lg:hidden"
          >
            <nav className="flex flex-col gap-1 rounded-2xl bg-surface-container-low p-2">
              {items.map((item) => {
                const active = item.href === activeHref;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2.5 font-label-md transition-colors",
                      active
                        ? "glow-red bg-surface-container font-semibold text-primary"
                        : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface",
                    )}
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        ) : null}
      </div>
    </header>
  );
}