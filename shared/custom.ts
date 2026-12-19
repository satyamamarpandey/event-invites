// Custom design requests: the form's shape and rules, shared by the website and the Worker.
import { OCCASIONS } from "./model";

export const TURNAROUND_DAYS = 7;
export const DAY_MS = 86_400_000;
export const MAX_FILES = 10;
export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
export const MUSIC_CHOICES = ["No music", "Upload my own song", "Let your team suggest music", "I will provide it later"];
export const UPLOAD_SONG = MUSIC_CHOICES[1];
export const WELCOME_CHOICES = ["Couple photograph", "Personal photograph", "Custom logo", "Wedding monogram", "Company logo", "Designer-selected artwork", "No welcome screen"];

export const STATUSES = [
  { id: "received", label: "Request Received" },
  { id: "under_review", label: "Under Review" },
  { id: "awaiting_input", label: "Awaiting Customer Input" },
  { id: "in_progress", label: "Design in Progress" },
  { id: "ready_for_review", label: "Ready for Review" },
  { id: "revision_requested", label: "Revision Requested" },
  { id: "completed", label: "Completed" },
  { id: "delivered", label: "Delivered" },
] as const;
export type StatusId = (typeof STATUSES)[number]["id"];
export const statusLabel = (id: string): string => STATUSES.find((s) => s.id === id)?.label ?? id;
export const isStatus = (id: unknown): id is StatusId => STATUSES.some((s) => s.id === id);
/** Work that no longer counts against the delivery deadline. */
export const isFinished = (status: string): boolean => status === "completed" || status === "delivered";

export const EVENT_TYPES: { id: string; label: string }[] = [...OCCASIONS.map((o) => ({ id: o.id as string, label: o.label })), { id: "other", label: "Something else" }];
export const DESIGN_STYLES = ["Royal", "Traditional", "Modern", "Minimalist", "Floral", "Luxury", "Elegant", "Cultural", "Completely custom", "Let the designer decide"];
export const CONTACT_METHODS = ["Email", "Phone", "WhatsApp"];

export interface CustomFunction { name: string; date: string; time: string; venue: string }

export interface CustomDetails {
  name: string; email: string; phone: string; whatsapp: string; country: string; contactMethod: string;
  eventType: string; eventName: string; names: string; date: string; time: string; timezone: string;
  venueName: string; venueAddress: string; unconfirmed: boolean; functions: CustomFunction[]; language: string;
  template: string; colours: string; style: string; theme: string; culture: string; animation: string; musicChoice: string; music: string; welcomeChoice: string; wording: string; instructions: string;
  links: string;
}

export const EMPTY_DETAILS: CustomDetails = {
  name: "", email: "", phone: "", whatsapp: "", country: "", contactMethod: "Email",
  eventType: "", eventName: "", names: "", date: "", time: "", timezone: "", venueName: "", venueAddress: "", unconfirmed: false, functions: [], language: "English",
  template: "", colours: "", style: "Let the designer decide", theme: "", culture: "", animation: "", musicChoice: "", music: "", welcomeChoice: "", wording: "", instructions: "",
  links: "",
};

export type DetailErrors = Partial<Record<keyof CustomDetails, string>>;

const LIMITS: Partial<Record<keyof CustomDetails, number>> = { venueAddress: 400, wording: 3000, instructions: 3000, links: 2000, theme: 400, music: 400 };
const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Turns untrusted input into a well-formed request body. Never throws. */
export function cleanDetails(input: unknown): CustomDetails {
  const src = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(EMPTY_DETAILS) as (keyof CustomDetails)[]) {
    if (key === "unconfirmed") out[key] = src[key] === true;
    else if (key === "functions") {
      out[key] = (Array.isArray(src[key]) ? (src[key] as unknown[]) : []).slice(0, 12).map((f) => {
        const x = (f && typeof f === "object" ? f : {}) as Record<string, unknown>;
        return { name: str(x.name, 80), date: str(x.date, 10), time: str(x.time, 5), venue: str(x.venue, 200) };
      }).filter((f) => f.name);
    } else out[key] = str(src[key], LIMITS[key] ?? 200);
  }
  return out as unknown as CustomDetails;
}

export const STEP_FIELDS: (keyof CustomDetails)[][] = [
  ["name", "email", "phone", "whatsapp", "country", "contactMethod"],
  ["eventType", "eventName", "names", "date", "language"],
  ["style", "welcomeChoice"],
  ["links"],
];

export function validateDetails(d: CustomDetails): DetailErrors {
  const e: DetailErrors = {};
  const phone = /^\+?[\d\s()-]{7,20}$/;
  if (!d.name) e.name = "Please enter your full name";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.email = "Please enter a valid email address";
  if (!phone.test(d.phone)) e.phone = "Please enter a phone number with 7 to 20 digits";
  if (d.whatsapp && !phone.test(d.whatsapp)) e.whatsapp = "Please check the WhatsApp number";
  if (!d.country) e.country = "Please tell us your country";
  if (!CONTACT_METHODS.includes(d.contactMethod)) e.contactMethod = "Choose how we should contact you";
  if (!EVENT_TYPES.some((t) => t.id === d.eventType)) e.eventType = "Choose the type of event";
  if (!d.eventName) e.eventName = "Give your event a name";
  if (!d.names) e.names = "Which names should appear on the invitation?";
  if (d.date && !/^\d{4}-\d{2}-\d{2}$/.test(d.date)) e.date = "Please pick a valid date";
  else if (!d.date && !d.unconfirmed) e.date = "Add the date, or tick “Some details are not confirmed yet”";
  if (!d.language) e.language = "Which language should the invitation use?";
  if (!DESIGN_STYLES.includes(d.style)) e.style = "Choose a design style";
  if (d.welcomeChoice && !WELCOME_CHOICES.includes(d.welcomeChoice)) e.welcomeChoice = "Choose a welcome screen option";
  const links = d.links.split(/\s+/).filter(Boolean);
  if (links.some((l) => !/^https?:\/\/\S+\.\S+/.test(l))) e.links = "Each reference link should start with http:// or https://";
  return e;
}

/** Whole days from today until the event, or null when no date is given. */
export function daysUntil(date: string, now: number): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Math.floor(now / DAY_MS) * DAY_MS) / DAY_MS);
}

export interface RequestSummary {
  id: string; code: string; status: StatusId; name: string; email: string; eventType: string; template: string;
  assignee: string; createdAt: number; dueAt: number; deliveredAt: number | null; eventName: string;
}
export interface RequestFile { id: string; kind: "reference" | "preview"; name: string; mime: string; size: number; createdAt: number }
export interface RequestEvent { id: string; actor: "customer" | "team" | "system"; kind: "status" | "message" | "note"; body: string; createdAt: number }
export interface RequestFull extends RequestSummary { details: CustomDetails; updatedAt: number; inviteUrl: string; files: RequestFile[]; events: RequestEvent[] }
