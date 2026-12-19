import { useEffect, useState, useSyncExternalStore } from "react";
import type { Currency } from "@shared/model";

export async function api<T = unknown>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = init;
  const res = await fetch(path, {
    credentials: "include",
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...(rest.headers || {}) },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error((body as { error?: string }).error || `Request failed (${res.status})`), { status: res.status, code: (body as { code?: string }).code });
  return body as T;
}

export type Me = {
  user: { id: string; email: string; name: string | null; image: string | null; driveConnected: boolean; isAdmin?: boolean } | null;
  country: string | null;
  currency: Currency;
  appName: string;
  /** The website's public address, used for invitation links. */
  siteUrl?: string;
  supportEmail: string;
  razorpay: boolean;
  /** True when the PDF and video add-on costs money. */
  exportsPaid?: boolean;
};

let meCache: Me | null = null;
let mePromise: Promise<Me> | null = null;
const listeners = new Set<() => void>();
const FALLBACK: Me = { user: null, country: null, currency: Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Calcutta" || Intl.DateTimeFormat().resolvedOptions().timeZone === "Asia/Kolkata" ? "INR" : "USD", appName: "Event Invites", supportEmail: "contact@brandsap.com", razorpay: false };

export function refreshMe() {
  mePromise = api<Me>("/api/me").catch(() => FALLBACK).then((m) => {
    meCache = m;
    listeners.forEach((l) => l());
    return m;
  });
  return mePromise;
}

export function useMe(): { me: Me | null; loading: boolean } {
  const me = useSyncExternalStore((cb) => (listeners.add(cb), () => listeners.delete(cb)), () => meCache);
  const [, force] = useState(0);
  useEffect(() => {
    if (!meCache && !mePromise) refreshMe().then(() => force((x) => x + 1));
  }, []);
  return { me, loading: !me };
}

export function signIn(next = location.pathname + location.search, drive = false) {
  const to = encodeURIComponent(next);
  location.href = `/api/auth/google?next=${to}${drive ? "&drive=1" : ""}`;
}

export async function signOut() {
  await api("/api/auth/logout", { method: "POST" });
  location.href = "/";
}

export const APP_NAME = "Event Invites";
