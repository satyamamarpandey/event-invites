// Guest activity shared by the worker and the host's dashboard.

export type GuestStatus = "awaiting" | "attending" | "declined";

export const GUEST_STATUS_LABEL: Record<GuestStatus, string> = {
  awaiting: "Opened, awaiting response",
  attending: "Attending",
  declined: "Declined",
};

export const isGuestStatus = (v: unknown): v is GuestStatus => typeof v === "string" && v in GUEST_STATUS_LABEL;

/** One guest session as the host sees it. */
export interface GuestRow {
  id: string;
  name: string;
  firstOpenedAt: number;
  lastOpenedAt: number;
  openCount: number;
  status: GuestStatus;
  attendees: number; // people confirmed by this guest's reply (0 unless attending)
  events: string[]; // function names chosen in the reply
  group: string | null;
  contact: string | null;
  note: string | null;
}

export interface GuestSummary {
  guests: number; // personalised guest sessions
  responses: number;
  awaiting: number;
  attending: number;
  declined: number;
  attendees: number; // total people confirmed
}

export interface GuestPage {
  summary: GuestSummary;
  rows: GuestRow[];
  total: number; // rows matching the filters
  page: number;
  pageSize: number;
  events: string[]; // functions a filter can choose
  timezone: string;
}

export const GUEST_PAGE_SIZE = 25;

/** A guest session key: random, made in the guest's browser, never part of a link. */
export const isSessionKey = (v: unknown): v is string => typeof v === "string" && /^[a-f0-9]{32,64}$/.test(v);
