// Deterministic content scenarios for every template. No customer data.
import { createInviteData, type InviteData } from "@shared/model";
import type { TemplateDef } from "@/templates/types";

export const SCENARIOS = ["short", "normal", "long", "verylong", "international"] as const;
export type Scenario = (typeof SCENARIOS)[number];

type Content = { name1: string; name2: string; venue: string; address: string; title: string; message: string; dress: string; guest: string };

const C: Record<Scenario, Content> = {
  short: { name1: "Raj", name2: "Ana", venue: "The Loft", address: "12 MG Road, Pune", title: "Party", message: "Do come.", dress: "Casual", guest: "Raj" },
  normal: { name1: "Piyusha", name2: "Aarav", venue: "Skyline Rooftop", address: "Bandra West, Mumbai, India", title: "Birthday Celebration", message: "We look forward to celebrating with you", dress: "Sparkle & shine", guest: "Shreya" },
  long: { name1: "Chandrashekhar", name2: "Krishnamurthy", venue: "The Grand Palace Banquet and Convention Centre", address: "Plot 45, Sector 18, Noida, Uttar Pradesh, India", title: "An Evening of Celebration and Togetherness", message: "We would be delighted to have you and your family with us for an evening of celebration.", dress: "Traditional Indian festive wear in jewel tones", guest: "Aishwarya Krishnamurthy" },
  verylong: { name1: "Satyam Adharchandra Pandey", name2: "Piyusha Sayal", venue: "The Royal Heritage Grand Banquet and International Convention Centre", address: "Tower B, 3rd Floor, Royal Heritage Complex,\nOld Airport Road, Near Central Metro Station,\nBengaluru, Karnataka 560017, India", title: "An Evening of Celebration, Togetherness and Unforgettable Memories", message: "It would mean the world to us if you could join our families for this very special occasion. Your presence and blessings are the greatest gift we could ask for, so please come early and stay late.", dress: "Formal or traditional festive wear, preferably in shades of ivory, gold and deep maroon", guest: "Satyam Adharchandra Pandey and Family" },
  international: { name1: "प्रियंका ਹਰਪ੍ਰੀਤ", name2: "Zoë O'Brien-D'Souza", venue: "श्री गणेश मंगल कार्यालय · ગુજરાત ભવન", address: "தமிழ் சங்கம், சென்னை\nRue de l'Église,   São Paulo", title: "शुभ विवाह · ਜੀ ਆਇਆਂ ਨੂੰ · સ્વાગત", message: "आपण सहकुटुंब सहपरिवार यावे ही विनंती. வருக வருக! À bientôt, chère Renée.", dress: "पारंपरिक पोशाख", guest: "José-María Fernández" },
};

export function fixture(t: TemplateDef, scenario: Scenario): { data: InviteData; guest: string } {
  const c = C[scenario];
  const d = createInviteData(t.occasion, t.look);
  const couple = d.nameMode === "couple";
  d.name1 = couple || d.nameMode === "single" ? c.name1 : scenario === "normal" ? "Northwind Labs" : c.name1;
  d.name2 = couple ? c.name2 : "";
  d.monogram = "";
  d.date = "2027-09-28";
  d.venueName = c.venue;
  d.venueAddress = c.address;
  d.hero = { ...d.hero, tagline: c.title };
  d.rsvp = { ...d.rsvp, message: c.message, deadline: "2027-09-01", whatsapp: "+91 90000 00000", customQuestion: scenario === "short" ? "" : "Which song will get you on the dance floor?" };
  d.closing = { ...d.closing, text: c.message, hashtag: "#" + c.name1.replace(/\s+/g, ""), instagram: "@eventinvites" };
  d.music = { url: "", name: "" };
  d.sections = d.sections.map((s) => ({ ...s, enabled: s.enabled || s.key === "rsvp" }));
  const base = d.events[0];
  const events = scenario === "short" ? [base] : d.events.length > 1 ? d.events : [base, { ...base, id: "second", name: c.title }];
  d.events = events.map((e, i) => ({ ...e, id: `e${i}`, name: scenario === "short" ? e.name : i === 0 ? c.title : e.name, venue: c.venue, address: i === 0 ? c.address : e.address, dressCode: c.dress }));
  d.story = { items: d.story.items.map((x, i) => ({ ...x, id: `s${i}` })) };
  d.faq = { items: d.faq.items.map((x, i) => ({ ...x, id: `f${i}` })) };
  if (scenario === "short") d.families = { ...d.families, elders: "", kidsNote: "" };
  return { data: d, guest: c.guest };
}
