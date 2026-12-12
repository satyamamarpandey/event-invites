import { blessingForTemplate, createInviteData, uid, type EventItem, type InviteData } from "@shared/model";
import type { TemplateDef } from "@/templates/types";

const ev = (name: string, date: string, time: string, venue: string, description: string, dressCode: string, colors: string[]): EventItem => ({ id: uid(), name, date, time, venue, description, dressCode, colors });

/** Sample names and functions that match a template's tradition, so demos feel right (a Nikah demo shows a Nikah). */
const TRADITION_SAMPLES: { tag: string; apply: (d: InviteData) => void }[] = [
  {
    tag: "Muslim",
    apply: (d) => {
      Object.assign(d, { name1: "Zain", name2: "Ayesha", joiner: "&" });
      d.hero = { ...d.hero, eyebrow: "The Nikah of", tagline: "request the honour of your presence" };
      d.families = { ...d.families, side1Title: "The bride's family", side1Text: "Mr. & Mrs. Imran Siddiqui", side2Title: "The groom's family", side2Text: "Mr. & Mrs. Ahmed Raza", eldersTitle: "With the duas of", elders: "Mrs. Zubaida Begum & Late Mr. Abdul Rashid\nMrs. Shakila Bano & Mr. Iqbal Raza", kidsNote: "Chachu ki shaadi mein zaroor aana!", kidsFrom: "Inaya & Rayyan" };
      d.events = [
        ev("Mehndi", "2027-01-06", "19:00", "Raza Residence", "Henna, dholki and songs through the night.", "Greens & yellows", ["#2f6b3a", "#e8c547"]),
        ev("Nikah", "2027-01-08", "16:00", "Grand Mosque Lawns", "The Nikah ceremony followed by dinner.", "Ivory & gold", ["#f4ecd8", "#c9a24a"]),
        ev("Walima", "2027-01-09", "20:00", "Tulip Marquee", "Dinner reception hosted by the groom's family.", "Jewel tones", ["#1f4e5f", "#7a1f3d"]),
      ];
    },
  },
  {
    tag: "Sikh",
    apply: (d) => {
      Object.assign(d, { name1: "Harleen", name2: "Jasmeet", joiner: "&" });
      d.hero = { ...d.hero, eyebrow: "Anand Karaj", tagline: "with the blessings of Waheguru" };
      d.families = { ...d.families, side1Title: "The bride's family", side1Text: "S. Gurpreet Singh & Sdn. Manjeet Kaur", side2Title: "The groom's family", side2Text: "S. Balwinder Singh & Sdn. Harjit Kaur", eldersTitle: "With the blessings of", elders: "Sdn. Gurdev Kaur & Late S. Kartar Singh\nSdn. Surinder Kaur & S. Joginder Singh", kidsNote: "Chachu de viah te zaroor aana!", kidsFrom: "Simran & Arjan" };
      d.events = [
        ev("Jaggo", "2027-02-19", "20:00", "Family Haveli", "Dance, boliyan and the glowing jaggo.", "Phulkari brights", ["#f39c12", "#c0392b"]),
        ev("Anand Karaj", "2027-02-21", "09:30", "Gurdwara Sahib", "The four laavan, followed by langar.", "Pastels, heads covered", ["#f6d5c5", "#d9e8f5"]),
        ev("Reception", "2027-02-21", "19:30", "The Grand Pavilion", "Dinner, bhangra and celebrations.", "Evening glam", ["#1d1d2b", "#c9a24a"]),
      ];
    },
  },
  {
    tag: "Christian",
    apply: (d) => {
      Object.assign(d, { name1: "Grace", name2: "Daniel", joiner: "&" });
      d.hero = { ...d.hero, eyebrow: "Together with their families", tagline: "invite you to celebrate their marriage" };
      d.families = { ...d.families, side1Title: "Parents of the bride", side1Text: "Mr. & Mrs. Thomas Mathew", side2Title: "Parents of the groom", side2Text: "Mr. & Mrs. Joseph D'Souza", eldersTitle: "With the blessings of", elders: "", kidsNote: "" };
      d.events = [
        ev("Holy Matrimony", "2027-05-15", "11:00", "St. Mary's Church", "The wedding service.", "Formal", ["#f4ecd8", "#9aa5b1"]),
        ev("Reception", "2027-05-15", "19:00", "The Garden Pavilion", "Dinner, toasts and dancing.", "Cocktail attire", ["#2b2d42", "#d4b483"]),
      ];
    },
  },
  {
    tag: "Jewish",
    apply: (d) => {
      Object.assign(d, { name1: "Hannah", name2: "Noah", joiner: "&" });
      d.hero = { ...d.hero, eyebrow: "Together with their families", tagline: "invite you to celebrate their marriage" };
      d.families = { ...d.families, side1Title: "Parents of the bride", side1Text: "Rachel & David Cohen", side2Title: "Parents of the groom", side2Text: "Miriam & Aaron Levi", eldersTitle: "With the blessings of", elders: "", kidsNote: "" };
      d.events = [
        ev("Ketubah Signing", "2027-06-13", "16:00", "The Orchard Estate", "Tisch and ketubah signing.", "Formal", ["#dfe7f2", "#9aa5b1"]),
        ev("Chuppah", "2027-06-13", "17:00", "The Orchard Lawn", "Ceremony under the chuppah.", "Formal", ["#f4ecd8", "#2f4b7c"]),
        ev("Reception", "2027-06-13", "19:00", "The Barn", "Dinner and the hora.", "Black tie optional", ["#1d1d2b", "#c0c6d0"]),
      ];
    },
  },
  {
    tag: "Bengali",
    apply: (d) => {
      Object.assign(d, { name1: "Ananya", name2: "Arjun", joiner: "&" });
      d.hero = { ...d.hero, eyebrow: "Shubho Bibaho", tagline: "request the pleasure of your company" };
      d.events = [
        ev("Aiburobhaat", "2027-02-19", "13:00", "Banerjee Residence", "The traditional pre-wedding feast.", "Traditional", ["#c0392b", "#f4ecd8"]),
        ev("Gaye Holud", "2027-02-20", "09:00", "Banerjee Residence", "Turmeric ceremony.", "Yellow", ["#f1c40f", "#e67e22"]),
        ev("Biye", "2027-02-20", "19:00", "Rajbari Banquet", "The wedding, with shubho drishti and saat paak.", "Red & white", ["#b71c1c", "#ffffff"]),
        ev("Bou Bhaat", "2027-02-22", "20:00", "The Calcutta Club", "Reception dinner.", "Festive", ["#7a1f3d", "#c9a24a"]),
      ];
    },
  },
  {
    tag: "South Indian",
    apply: (d) => {
      Object.assign(d, { name1: "Lakshmi", name2: "Karthik", joiner: "&" });
      d.hero = { ...d.hero, eyebrow: "Subha Muhurtham", tagline: "request your gracious presence" };
      d.events = [
        ev("Nichayathartham", "2027-01-27", "18:00", "Sri Kalyana Mandapam", "Engagement ceremony.", "Silk sarees & veshti", ["#7a1f2b", "#1e6b3a"]),
        ev("Muhurtham", "2027-01-28", "07:30", "Sri Kalyana Mandapam", "The wedding at the auspicious hour.", "Kanjeevaram & gold", ["#c0392b", "#c9a24a"]),
        ev("Reception", "2027-01-28", "19:00", "The Leela Palace", "Dinner reception.", "Evening formal", ["#1d1d2b", "#c9a24a"]),
      ];
    },
  },
];

export function dataFromTemplate(t: TemplateDef): InviteData {
  const d = createInviteData(t.occasion, t.look);
  const sample = t.occasion === "wedding" ? TRADITION_SAMPLES.find((s) => t.tags.includes(s.tag)) : undefined;
  if (sample) {
    sample.apply(d);
    const main = d.events[Math.min(1, d.events.length - 1)];
    Object.assign(d, { date: main.date, time: main.time });
  }
  if (t.look.logoStyle) d.logo = { style: "auto", showDate: true };
  return d;
}

/** Apply a template's look (palette, fonts, opener, effect) without touching content. */
export function applyLook(d: InviteData, t: TemplateDef): InviteData {
  const l = t.look;
  const next: InviteData = { ...d, palette: { ...l.palette }, headingFont: l.headingFont, bodyFont: l.bodyFont, scriptFont: l.scriptFont, opener: l.opener, effect: l.effect, blessing: { ...d.blessing }, sections: d.sections.map((x) => ({ ...x })) };
  blessingForTemplate(next, l.blessingSymbol, t.tags);
  return next;
}
