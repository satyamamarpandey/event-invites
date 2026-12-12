// Shared invite model: types, templates, defaults and sample content.
// This file is imported by both server and client code, so keep it dependency-free.

export type Palette = {
  primary: string; // headings, monogram
  accent: string; // ornaments, eyebrow text, buttons
  background: string; // page behind the cards
  surface: string; // card colour
  text: string; // body text
  petal: string; // falling petals
};

export type SectionKey =
  | "blessing"
  | "hero"
  | "countdown"
  | "families"
  | "story"
  | "events"
  | "gallery"
  | "wishes"
  | "album"
  | "venue"
  | "rsvp"
  | "faq"
  | "closing";

export type Section = { key: SectionKey; enabled: boolean; title: string };

export type EventItem = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (24h, local to the invite's timezone)
  venue: string;
  description: string;
  dressCode: string;
  colors: string[];
};

export type Contact = { name: string; phone: string };
export type StoryItem = { id: string; when: string; title: string; text: string };
export type FaqItem = { id: string; q: string; a: string };

export type Opener = "scroll" | "envelope" | "fade" | "none";
export type Ornament = "royal" | "botanical" | "minimal" | "celestial";

export type InviteData = {
  locale: string;
  timeFormat: "12h" | "24h";
  timezone: string;
  partner1: string;
  partner2: string;
  monogram: string;
  date: string; // main ceremony date
  time: string;
  endTime: string;
  venueName: string;
  venueAddress: string;
  palette: Palette;
  headingFont: string;
  bodyFont: string;
  ornament: Ornament;
  opener: Opener;
  petals: boolean;
  largeText: boolean;
  sections: Section[];
  blessing: { symbol: string; text: string; subtext: string };
  hero: { eyebrow: string; tagline: string };
  families: { intro: string; side1Title: string; side1Text: string; side2Title: string; side2Text: string };
  story: { items: StoryItem[] };
  events: EventItem[];
  faq: { items: FaqItem[] };
  music: { url: string; name: string };
  gallery: { subtitle: string; photos: string[] };
  wishes: { subtitle: string; whatsappNumber: string };
  album: { subtitle: string };
  venue: { note: string; showMap: boolean };
  rsvp: {
    message: string;
    deadline: string;
    contacts: Contact[];
    collectForm: boolean;
    askDietary: boolean;
    customQuestion: string;
    maxGuests: number;
  };
  closing: { text: string; hashtag: string; instagram: string };
  // Managed by the server: social preview image derived from the first gallery photo.
  shareImage?: string;
  shareImageSource?: string;
};

export const SECTION_LABELS: Record<SectionKey, string> = {
  blessing: "Blessing / invocation",
  hero: "Names, date & add to calendar",
  countdown: "Countdown",
  families: "Families / hosts",
  story: "Our story",
  events: "Celebrations & dress codes",
  gallery: "Pre-wedding photos",
  wishes: "Send your wishes",
  album: "Guest photo album",
  venue: "Venue & map",
  rsvp: "RSVP",
  faq: "Guest FAQ",
  closing: "Closing note",
};

export const FONTS = [
  "Cormorant Garamond",
  "Cinzel",
  "Playfair Display",
  "Marcellus",
  "EB Garamond",
  "Lora",
  "Jost",
  "Great Vibes",
  "Italiana",
];

export const LOCALES: { value: string; label: string }[] = [
  { value: "en-IN", label: "English (India)" },
  { value: "en-US", label: "English (United States)" },
  { value: "en-GB", label: "English (United Kingdom)" },
  { value: "en-CA", label: "English (Canada)" },
  { value: "en-AU", label: "English (Australia)" },
  { value: "en-AE", label: "English (UAE)" },
  { value: "en-SG", label: "English (Singapore)" },
];

export const BLESSING_SYMBOLS: { value: string; label: string }[] = [
  { value: "", label: "None" },
  { value: "ॐ", label: "ॐ Om" },
  { value: "श्री", label: "श्री Shri" },
  { value: "ੴ", label: "ੴ Ik Onkar" },
  { value: "✝", label: "✝ Cross" },
  { value: "✡", label: "✡ Star of David" },
  { value: "☪", label: "☪ Crescent" },
  { value: "❦", label: "❦ Floral" },
];

export const PALETTE_PRESETS: { name: string; palette: Palette }[] = [
  { name: "Maroon & gold", palette: { primary: "#6e1a26", accent: "#b48a3c", background: "#efe4d0", surface: "#fdf8ee", text: "#3b2a22", petal: "#c2304a" } },
  { name: "Sage & blush", palette: { primary: "#3f5a45", accent: "#c98c86", background: "#e9ece3", surface: "#fbfaf5", text: "#2f3a31", petal: "#e7a8a1" } },
  { name: "Ivory & charcoal", palette: { primary: "#1f1f1f", accent: "#a2865c", background: "#ecebe6", surface: "#fbfbf8", text: "#2b2b2b", petal: "#d8c3a5" } },
  { name: "Midnight & gold", palette: { primary: "#e7c873", accent: "#c9a24a", background: "#0b1020", surface: "#141b33", text: "#e9e6dc", petal: "#f3dc94" } },
  { name: "Marigold & green", palette: { primary: "#2f5d34", accent: "#e08a1e", background: "#f4ead2", surface: "#fffaf0", text: "#33322a", petal: "#f2a516" } },
  { name: "Royal pastels", palette: { primary: "#5b4a7a", accent: "#c6a15b", background: "#ece6f2", surface: "#fcfaff", text: "#3a3346", petal: "#d9a5c4" } },
  { name: "Dusty blue", palette: { primary: "#2e4a66", accent: "#9fb3c8", background: "#e6ebf0", surface: "#fafcfd", text: "#283442", petal: "#b9cde0" } },
  { name: "Terracotta", palette: { primary: "#8a3b25", accent: "#c98a4b", background: "#f1e3d6", surface: "#fffaf5", text: "#3d2a22", petal: "#d96f4f" } },
];

export type TemplateDef = {
  id: string;
  name: string;
  description: string;
  bestFor: string;
  tags: string[];
  base: Pick<InviteData, "palette" | "headingFont" | "bodyFont" | "ornament" | "opener" | "petals" | "locale" | "timeFormat"> & {
    blessingSymbol: string;
    enabled: SectionKey[];
  };
};

export const TEMPLATES: TemplateDef[] = [
  {
    id: "royal",
    name: "Rajwada",
    description: "Maroon and gold with arched jharokha framing, a scroll that unrolls on tap and falling rose petals.",
    bestFor: "Indian weddings, multi-day celebrations",
    tags: ["Hindu", "Sikh", "Jain", "Indian"],
    base: {
      palette: PALETTE_PRESETS[0].palette,
      headingFont: "Cinzel",
      bodyFont: "Cormorant Garamond",
      ornament: "royal",
      opener: "scroll",
      petals: true,
      locale: "en-IN",
      timeFormat: "12h",
      blessingSymbol: "श्री",
      enabled: ["blessing", "hero", "countdown", "families", "events", "gallery", "wishes", "album", "venue", "rsvp", "closing"],
    },
  },
  {
    id: "botanical",
    name: "Garden Party",
    description: "Soft sage and blush with hand-drawn leaf sprigs and an envelope opener.",
    bestFor: "Garden, countryside and destination weddings",
    tags: ["Western", "Destination", "Civil"],
    base: {
      palette: PALETTE_PRESETS[1].palette,
      headingFont: "Playfair Display",
      bodyFont: "Lora",
      ornament: "botanical",
      opener: "envelope",
      petals: true,
      locale: "en-GB",
      timeFormat: "12h",
      blessingSymbol: "",
      enabled: ["hero", "countdown", "families", "story", "events", "gallery", "wishes", "album", "venue", "rsvp", "faq", "closing"],
    },
  },
  {
    id: "minimal",
    name: "Modern Ivory",
    description: "Clean editorial typography, generous white space and fine gold rules.",
    bestFor: "City, courthouse and modern weddings",
    tags: ["Western", "Civil", "Modern"],
    base: {
      palette: PALETTE_PRESETS[2].palette,
      headingFont: "Italiana",
      bodyFont: "Jost",
      ornament: "minimal",
      opener: "fade",
      petals: false,
      locale: "en-US",
      timeFormat: "12h",
      blessingSymbol: "",
      enabled: ["hero", "countdown", "story", "events", "gallery", "wishes", "venue", "rsvp", "faq", "closing"],
    },
  },
  {
    id: "celestial",
    name: "Starlit",
    description: "Midnight navy with gold, twinkling stars and a crescent moon.",
    bestFor: "Evening receptions, Nikah, winter weddings",
    tags: ["Muslim", "Western", "Reception"],
    base: {
      palette: PALETTE_PRESETS[3].palette,
      headingFont: "Cormorant Garamond",
      bodyFont: "EB Garamond",
      ornament: "celestial",
      opener: "envelope",
      petals: true,
      locale: "en-US",
      timeFormat: "12h",
      blessingSymbol: "",
      enabled: ["hero", "countdown", "families", "events", "gallery", "wishes", "album", "venue", "rsvp", "closing"],
    },
  },
  {
    id: "marigold",
    name: "Marigold",
    description: "Festive marigold and leaf green with garland borders. Bright, joyful, made for haldi and mehndi energy.",
    bestFor: "Day weddings, haldi and mehndi led celebrations",
    tags: ["Hindu", "South Indian", "Indian"],
    base: {
      palette: PALETTE_PRESETS[4].palette,
      headingFont: "Marcellus",
      bodyFont: "Cormorant Garamond",
      ornament: "royal",
      opener: "scroll",
      petals: true,
      locale: "en-IN",
      timeFormat: "12h",
      blessingSymbol: "ॐ",
      enabled: ["blessing", "hero", "countdown", "families", "events", "gallery", "wishes", "album", "venue", "rsvp", "closing"],
    },
  },
  {
    id: "chapel",
    name: "Chapel Blue",
    description: "Dusty blue and ivory with a fine double frame and an envelope sealed with your initials.",
    bestFor: "Church weddings and classic ceremonies",
    tags: ["Christian", "Western", "Classic"],
    base: {
      palette: PALETTE_PRESETS[6].palette,
      headingFont: "Playfair Display",
      bodyFont: "EB Garamond",
      ornament: "minimal",
      opener: "envelope",
      petals: true,
      locale: "en-US",
      timeFormat: "12h",
      blessingSymbol: "✝",
      enabled: ["blessing", "hero", "countdown", "families", "story", "events", "gallery", "wishes", "album", "venue", "rsvp", "faq", "closing"],
    },
  },
];

export const TEMPLATE_TAGS = ["Hindu", "Sikh", "Muslim", "Christian", "South Indian", "Western", "Civil", "Destination"];

export function getTemplate(id: string): TemplateDef {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

const SECTION_ORDER: SectionKey[] = [
  "blessing",
  "hero",
  "countdown",
  "families",
  "story",
  "events",
  "gallery",
  "wishes",
  "album",
  "venue",
  "rsvp",
  "faq",
  "closing",
];

const DEFAULT_TITLES: Record<SectionKey, string> = {
  blessing: "",
  hero: "",
  countdown: "Counting down to forever",
  families: "Together with their families",
  story: "Our Story",
  events: "The Celebrations",
  gallery: "Before the big day",
  wishes: "Send your wishes",
  album: "Share your photos",
  venue: "The Venue",
  rsvp: "RSVP",
  faq: "Good to know",
  closing: "",
};

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

/** Sample content shown in template demos and as the starting point of a new invite. */
export function createInviteData(templateId: string): InviteData {
  const t = getTemplate(templateId);
  const indian = t.base.locale === "en-IN";
  const sections: Section[] = SECTION_ORDER.map((key) => ({
    key,
    enabled: t.base.enabled.includes(key),
    title: DEFAULT_TITLES[key],
  }));

  const events: EventItem[] = indian
    ? [
        { id: uid(), name: "Mehndi", date: "2027-02-20", time: "11:00", venue: "Poolside Lawns", description: "A colourful morning of mehndi, laughter and music.", dressCode: "Shades of green", colors: ["#3f7a3a", "#8fbf5a", "#d8c94a"] },
        { id: uid(), name: "Sangeet", date: "2027-02-20", time: "19:00", venue: "Main Courtyard", description: "A night of songs, dance and unforgettable memories.", dressCode: "Jewel tones", colors: ["#1f3a93", "#7b2a6b", "#c9a227"] },
        { id: uid(), name: "Haldi", date: "2027-02-21", time: "10:00", venue: "Poolside Lawns", description: "A bright, joyful morning of turmeric, tradition and smiles.", dressCode: "Yellow & white", colors: ["#f2c230", "#f7e07a", "#fbf8ef"] },
        { id: uid(), name: "Wedding", date: "2027-02-21", time: "19:00", venue: "The Palace Lawns", description: "Join us as we take our pheras and begin forever.", dressCode: "Royal pastels", colors: ["#e8b4c4", "#b9d7c9", "#e9d7a8"] },
      ]
    : [
        { id: uid(), name: "Welcome Drinks", date: "2027-06-11", time: "18:30", venue: "The Orangery", description: "Kick off the weekend with us.", dressCode: "Smart casual", colors: ["#c9b79c", "#f2ece1"] },
        { id: uid(), name: "Ceremony", date: "2027-06-12", time: "15:00", venue: "The Rose Garden", description: "Please be seated by 2:45pm.", dressCode: "Garden formal", colors: ["#9fb59a", "#e7c3bd", "#f6f1e7"] },
        { id: uid(), name: "Reception", date: "2027-06-12", time: "18:00", venue: "The Great Hall", description: "Dinner, toasts and dancing into the night.", dressCode: "Black tie optional", colors: ["#1f1f1f", "#c7a76c"] },
      ];

  return {
    locale: t.base.locale,
    timeFormat: t.base.timeFormat,
    timezone: indian ? "Asia/Kolkata" : t.base.locale === "en-GB" ? "Europe/London" : "America/New_York",
    partner1: indian ? "Aarav" : "Olivia",
    partner2: indian ? "Meera" : "James",
    monogram: "",
    date: indian ? "2027-02-21" : "2027-06-12",
    time: indian ? "19:00" : "15:00",
    endTime: "23:30",
    venueName: indian ? "The Lake Palace" : "Hawthorn Manor",
    venueAddress: indian ? "Lake Pichola, Udaipur, Rajasthan, India" : "Hawthorn Lane, Cotswolds, United Kingdom",
    palette: { ...t.base.palette },
    headingFont: t.base.headingFont,
    bodyFont: t.base.bodyFont,
    ornament: t.base.ornament,
    opener: t.base.opener,
    petals: t.base.petals,
    largeText: false,
    sections,
    blessing: {
      symbol: t.base.blessingSymbol,
      text:
        t.base.blessingSymbol === "✝"
          ? "Two are better than one"
          : t.base.blessingSymbol === "ॐ"
            ? "Om Shri Ganeshaya Namah"
            : t.base.blessingSymbol
              ? "Shri Ganeshaya Namah"
              : "",
      subtext: t.base.blessingSymbol === "✝" ? "Ecclesiastes 4:9" : "With the blessings of the Almighty and our elders",
    },
    hero: {
      eyebrow: indian ? "Wedding Invitation" : "Together with their families",
      tagline: indian ? "request the pleasure of your company" : "invite you to celebrate their marriage",
    },
    families: indian
      ? {
          intro: "With joy in our hearts, we invite you to celebrate the wedding of our children",
          side1Title: "The bride's family",
          side1Text: "Mrs. & Mr. Rohan Sharma",
          side2Title: "The groom's family",
          side2Text: "Mrs. & Mr. Vikram Kapoor",
        }
      : {
          intro: "Together with their families",
          side1Title: "Parents of the bride",
          side1Text: "Sarah & Michael Bennett",
          side2Title: "Parents of the groom",
          side2Text: "Emma & David Clarke",
        },
    story: {
      items: indian
        ? [
            { id: uid(), when: "2019", title: "First hello", text: "A college fest, a borrowed umbrella and a conversation that never ended." },
            { id: uid(), when: "2023", title: "The proposal", text: "On a rooftop in Jaipur, with both families hiding behind the door." },
            { id: uid(), when: "2027", title: "Forever", text: "And now, we would love you there as we begin our next chapter." },
          ]
        : [
            { id: uid(), when: "2018", title: "We met", text: "A rainy Tuesday, a crowded coffee shop and one shared table." },
            { id: uid(), when: "2025", title: "She said yes", text: "On the cliffs of Cornwall, at sunset." },
            { id: uid(), when: "2027", title: "We do", text: "And we want you there." },
          ],
    },
    events,
    faq: {
      items: indian
        ? [
            { id: uid(), q: "Where should we stay?", a: "Rooms are reserved for all guests at the venue. Please share your travel dates with the family contacts below." },
            { id: uid(), q: "Will there be airport pickups?", a: "Yes, pickups from Udaipur airport run throughout 19 and 20 February." },
            { id: uid(), q: "Are children welcome?", a: "Absolutely, the more the merrier." },
          ]
        : [
            { id: uid(), q: "Is there parking?", a: "Yes, free parking is available at the venue." },
            { id: uid(), q: "Can I bring a plus one?", a: "Your invitation will say how many seats we have reserved for you." },
            { id: uid(), q: "Do you have a registry?", a: "Your presence is the only gift we need. If you wish, a contribution to our honeymoon fund is warmly appreciated." },
          ],
    },
    music: { url: "", name: "" },
    gallery: { subtitle: "Swipe through our favourite frames", photos: [] },
    wishes: { subtitle: "Leave a note for the couple", whatsappNumber: "" },
    album: { subtitle: "Clicked a lovely moment of the couple? Add it to the wedding album." },
    venue: { note: indian ? "All celebrations are held at the palace grounds" : "Free parking is available on site", showMap: true },
    rsvp: {
      message: indian
        ? "Your gracious presence will make our celebration truly special"
        : "Kindly reply by the date below so we can plan for you",
      deadline: indian ? "2027-01-31" : "2027-05-01",
      contacts: indian
        ? [
            { name: "Rohan Sharma", phone: "+91 98XXX XXX01" },
            { name: "Vikram Kapoor", phone: "+91 98XXX XXX02" },
          ]
        : [{ name: "Olivia", phone: "+44 7XXX XXX001" }],
      collectForm: true,
      askDietary: true,
      customQuestion: indian ? "Which city will you be travelling from?" : "Any song that will get you on the dance floor?",
      maxGuests: 6,
    },
    closing: {
      text: indian ? "We look forward to celebrating this joyous occasion with you" : "We can't wait to celebrate with you",
      hashtag: indian ? "#AaravWedsMeera" : "#OliviaAndJames",
      instagram: "",
    },
  };
}

/** Apply a template's look to existing content without touching the couple's details. */
export function applyTemplateLook(data: InviteData, templateId: string): InviteData {
  const t = getTemplate(templateId);
  return {
    ...data,
    palette: { ...t.base.palette },
    headingFont: t.base.headingFont,
    bodyFont: t.base.bodyFont,
    ornament: t.base.ornament,
    opener: t.base.opener,
    petals: t.base.petals,
  };
}

/** Fill in anything missing (older saved invites, partial updates). */
export function normalizeInviteData(raw: unknown, templateId = "royal"): InviteData {
  const base = createInviteData(templateId);
  const d = (raw && typeof raw === "object" ? raw : {}) as Partial<InviteData>;
  const merged: InviteData = {
    ...base,
    ...d,
    palette: { ...base.palette, ...(d.palette || {}) },
    blessing: { ...base.blessing, ...(d.blessing || {}) },
    hero: { ...base.hero, ...(d.hero || {}) },
    families: { ...base.families, ...(d.families || {}) },
    gallery: { ...base.gallery, ...(d.gallery || {}) },
    wishes: { ...base.wishes, ...(d.wishes || {}) },
    album: { ...base.album, ...(d.album || {}) },
    venue: { ...base.venue, ...(d.venue || {}) },
    rsvp: { ...base.rsvp, ...(d.rsvp || {}) },
    closing: { ...base.closing, ...(d.closing || {}) },
    story: { items: Array.isArray(d.story?.items) ? d.story!.items : base.story.items },
    faq: { items: Array.isArray(d.faq?.items) ? d.faq!.items : base.faq.items },
    music: { ...base.music, ...(d.music || {}) },
    events: Array.isArray(d.events) ? d.events : base.events,
  };
  // Make sure every section exists exactly once.
  const seen = new Set<SectionKey>();
  const sections: Section[] = [];
  for (const s of Array.isArray(d.sections) ? d.sections : base.sections) {
    if (SECTION_ORDER.includes(s.key) && !seen.has(s.key)) {
      seen.add(s.key);
      sections.push({ key: s.key, enabled: !!s.enabled, title: s.title ?? DEFAULT_TITLES[s.key] });
    }
  }
  for (const key of SECTION_ORDER) if (!seen.has(key)) sections.push({ key, enabled: false, title: DEFAULT_TITLES[key] });
  merged.sections = sections;
  return merged;
}

/** The monogram the couple typed, or their initials. */
export function monogramOf(d: Pick<InviteData, "monogram" | "partner1" | "partner2">) {
  return d.monogram?.trim() || `${(d.partner1 || "").trim().charAt(0)} & ${(d.partner2 || "").trim().charAt(0)}`;
}

export function coupleTitle(d: Pick<InviteData, "partner1" | "partner2">) {
  return `${d.partner1 || "Partner"} & ${d.partner2 || "Partner"}`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
