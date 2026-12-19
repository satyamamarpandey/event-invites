// Spots demonstration content that is still in an invitation, so it is not published by accident.
import { createInviteData, DEFAULT_LOOK, type InviteData, type OccasionId } from "./model";

const plain = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim().toLowerCase();

/** True when two texts differ only in spacing or capitals. */
export const sameText = (a: string | undefined, b: string | undefined) => plain(a) === plain(b);

const defaults = (occasion: OccasionId, locale: string) => createInviteData(occasion, { ...DEFAULT_LOOK, locale });

/** Plain-language names of the details that still hold the sample text. Never changes the invitation. */
export function sampleLeftovers(d: InviteData): string[] {
  const s = defaults(d.occasion, d.locale === "en-IN" ? "en-IN" : "en-US");
  const on = (key: string) => d.sections.some((x) => x.key === key && x.enabled);
  const left: string[] = [];
  const check = (label: string, value: string | undefined, sample: string | undefined) => {
    if (plain(value) && sameText(value, sample)) left.push(label);
  };
  check("Name", d.name1, s.name1);
  if (d.nameMode === "couple") check("Second name", d.name2, s.name2);
  check("Date", d.date, s.date);
  check("Venue name", d.venueName, s.venueName);
  check("Venue address", d.venueAddress, s.venueAddress);
  if (d.events.length && d.events.every((e) => s.events.some((x) => sameText(x.name, e.name) && x.date === e.date && x.time === e.time))) left.push("Schedule");
  if (on("families")) {
    check("Host names", d.families.side1Text, s.families.side1Text);
    check("Elders' blessings", d.families.elders, s.families.elders);
    check("Note from the little ones", d.families.kidsNote, s.families.kidsNote);
  }
  if (on("story") && d.story.items.some((i) => s.story.items.some((x) => sameText(x.text, i.text)))) left.push("Story");
  if (on("faq") && d.faq.items.some((i) => s.faq.items.some((x) => sameText(x.a, i.a)))) left.push("Guest FAQ");
  if (on("rsvp") && d.rsvp.contacts.some((c) => c.phone.includes("XXX"))) left.push("RSVP contact number");
  return left;
}

/** A host line that was only ever a copy of the sample name follows the customer's name instead. */
export function hostLine(d: InviteData): string {
  const { families: f } = d;
  if (f.side1Title || f.side2Text) return f.side1Text;
  const samples = ["en-IN", "en-US"].map((l) => defaults(d.occasion, l));
  const isSample = (value: string, key: "name1" | "name2") => samples.some((s) => sameText(value, s[key]));
  const couple = d.nameMode === "couple";
  if (!isSample(f.side1Text, "name1") || (isSample(d.name1, "name1") && (!couple || isSample(d.name2, "name2")))) return f.side1Text;
  return couple ? [d.name1, d.name2].filter(Boolean).join(" & ") : d.name1;
}
