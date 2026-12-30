"use client";

import { useSyncExternalStore } from "react";
import type { User } from "@/types";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: User["role"];
  facilityId: string;
}

const SESSION_KEY = "phc-dss-session";
const REMEMBER_KEY = "phc-dss-remembered-email";
const SESSION_EVENT = "phc-dss:session";

function readSession(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

let cachedSession: SessionUser | null = null;
let cachedSessionLoaded = false;

function subscribeSession(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", cb);
  window.addEventListener(SESSION_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(SESSION_EVENT, cb);
  };
}

function getSessionSnapshot(): SessionUser | null {
  if (!cachedSessionLoaded) {
    cachedSession = readSession();
    cachedSessionLoaded = true;
  }
  return cachedSession;
}

function emitSessionChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function useSession(): SessionUser | null {
  return useSyncExternalStore(subscribeSession, getSessionSnapshot, () => null);
}

export function getSession(): SessionUser | null {
  if (!cachedSessionLoaded) {
    cachedSession = readSession();
    cachedSessionLoaded = true;
  }
  return cachedSession;
}

export function setSession(user: SessionUser) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  cachedSession = user;
  cachedSessionLoaded = true;
  emitSessionChanged();
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(SESSION_KEY);
  cachedSession = null;
  cachedSessionLoaded = true;
  emitSessionChanged();
}

export function getRememberedEmail(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(REMEMBER_KEY) ?? "";
}

export function setRememberedEmail(email: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(REMEMBER_KEY, email);
}

export function clearRememberedEmail() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(REMEMBER_KEY);
}