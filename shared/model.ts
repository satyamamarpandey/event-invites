import type { LogoStyle } from "./logo";
import { LOGO_STYLES } from "./logo";
// Shared between the browser app and the Cloudflare Worker. No DOM or Worker APIs here.

export type Palette = {
  primary: string; // headings, names
  accent: string; // ornaments, eyebrows, buttons
  background: string; // page behind the cards
  surface: string; // card colour
  text: string; // body text
  petal: string; // particles (petals, bubbles, confetti...)
};

export type OccasionId =
  | "wedding"
  | "engagement"
  | "birthday"
  | "anniversary"
  | "babyshower"
  | "housewarming"
  | "office"
  | "festive"
  | "graduation"
  | "farewell";

export type SectionKey =
  | "blessing"
  | "hero"
  | "countdown"
  | "plan"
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

export const SECTION_KEYS: SectionKey[] = ["blessing", "hero", "countdown", "plan", "families", "story", "events", "gallery", "wishes", "album", "venue", "rsvp", "faq", "closing"];

export type Section = { key: SectionKey; enabled: boolean; title: string };

export type EventItem = {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM 24h, local to the invite timezone
  venue: string;
  address?: string; // if this function is somewhere else; blank = the main venue
  description: string;
  dressCode: string;
  colors: string[];
};

export type Contact = { name: string; phone: string };
export type StoryItem = { id: string; when: string; title: string; text: string };
export type FaqItem = { id: string; q: string; a: string };

export type Opener = "scroll" | "envelope" | "book" | "doors" | "curtain" | "box" | "fade" | "none";
export type EffectKind =
  | "petals"
  | "roses"
  | "marigold"
  | "leaves"
  | "bubbles"
  | "stars"
  | "sparkles"
  | "confetti"
  | "balloons"
  | "hearts"
  | "snow"
  | "lanterns"
  | "fireflies"
  | "butterflies"
  | "gold-dust"
  | "fireworks"
  | "diyas"
  | "none";

export type NameMode = "couple" | "single" | "group";

export type InviteData = {
  occasion: OccasionId;
  locale: string;
  timeFormat: "12h" | "24h";
  timezone: string;
  nameMode: NameMode;
  name1: string; // partner 1 / honoree / host / company
  name2: string; // partner 2 (couple mode)
  joiner: string; // "and", "&", "weds"
  monogram: string; // empty = initials
  logo?: { style: LogoStyle; font?: string; showDate?: boolean }; // personalised initials logo (see shared/logo.ts)
  date: string;
  time: string;
  endTime: string;
  venueName: string;
  venueAddress: string;
  palette: Palette;
  headingFont: string;
  bodyFont: string;
  scriptFont: string;
  opener: Opener;
  effect: EffectKind;
  effectAlways: boolean; // keep particles drifting gently after the opening burst
  largeText: boolean;
  sections: Section[];
  blessing: { symbol: string; text: string; subtext: string };
  hero: { eyebrow: string; tagline: string; subtitle: string; typeNames?: boolean; greeting?: string; scratchReveal?: boolean }; // greeting: word before a guest's name on personal links ("Dear", "Respected")
  families: {
    intro: string; side1Title: string; side1Text: string; side2Title: string; side2Text: string;
    eldersTitle?: string; elders?: string; // "Aashirwad": blessings of grandparents/elders, one per line
    kidsNote?: string; kidsFrom?: string; // a playful line from the little ones ("Mere chachu ki shaadi mein zaroor aana!")
  };
  story: { items: StoryItem[] };
  events: EventItem[];
  eventsLayout?: "list" | "swipe";
  whatsappGroup?: string; // invite link to a guests' WhatsApp group / community
  faq: { items: FaqItem[] };
  music: { url: string; name: string; off?: boolean; start?: number; rights?: boolean }; // off: keep the song but stay silent · start: seconds into the song · rights: the host confirmed they may use it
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
    whatsapp?: string; // number guests can RSVP to on WhatsApp with a pre-filled message
  };
  closing: { text: string; hashtag: string; instagram: string };
  shareImage?: string; // /media/<id> made from the first gallery photo
  shareImageSource?: string;
  /** Splash shown after a guest accepts. Missing on invitations made before it existed: those keep the old opening. */
  welcome?: WelcomeScreen;
};

/* ---------------- Welcome screen ---------------- */

export const WELCOME_ARTWORK = ["photo", "logo", "invitePhoto", "monogram", "template", "none"] as const;
export const WELCOME_SHAPES = ["circle", "rounded", "arch", "original"] as const;
export const WELCOME_SIZES = ["small", "medium", "large"] as const;
export const WELCOME_ANIMATIONS = ["fade", "zoom", "rise", "none"] as const;
export const WELCOME_DURATIONS = [2, 3, 4, 5] as const;
export const WELCOME_GREETINGS = ["Especially for", "Dear", "With love for", "An invitation for", "You are invited"];

export type WelcomeScreen = {
  enabled: boolean;
  artwork: (typeof WELCOME_ARTWORK)[number];
  imageUrl: string; // /media/<id>: an uploaded photo or logo, or one of the invitation's photos
  shape: (typeof WELCOME_SHAPES)[number];
  size: (typeof WELCOME_SIZES)[number];
  position: { x: number; y: number; zoom: number }; // focus point in % and zoom 1–3
  monogram: string; // empty = initials from the names
  greeting: string;
  message: string; // empty = "With love, <names>"
  showMessage: boolean;
  animation: (typeof WELCOME_ANIMATIONS)[number];
  duration: (typeof WELCOME_DURATIONS)[number];
  border: boolean;
  shadow: boolean;
};

export const defaultWelcome = (): WelcomeScreen => ({
  enabled: true, artwork: "monogram", imageUrl: "", shape: "circle", size: "medium", position: { x: 50, y: 50, zoom: 1 },
  monogram: "", greeting: "Especially for", message: "", showMessage: true, animation: "fade", duration: 3, border: true, shadow: true,
});

/** Kabir & Ananya → KA, Piyusha → P, The Sharma Family → S. */
export function welcomeInitials(d: Pick<InviteData, "name1" | "name2" | "nameMode">) {
  const first = (s: string) => (s || "").replace(/^\s*(the|mr\.?|mrs\.?|ms\.?|dr\.?)\s+/i, "").trim().charAt(0).toUpperCase();
  return d.nameMode === "couple" ? `${first(d.name1)}${first(d.name2)}` : first(d.name1);
}

function cleanWelcome(raw: unknown): WelcomeScreen | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const w = raw as Partial<WelcomeScreen>;
  const def = defaultWelcome();
  const pick = <T,>(list: readonly T[], v: unknown, fallback: T) => (list.includes(v as T) ? (v as T) : fallback);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  const num = (v: unknown, lo: number, hi: number, fallback: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback);
  const p = (w.position && typeof w.position === "object" ? w.position : {}) as Partial<WelcomeScreen["position"]>;
  const imageUrl = typeof w.imageUrl === "string" && /^\/media\/[\w-]+$/.test(w.imageUrl) ? w.imageUrl : "";
  return {
    enabled: w.enabled === true,
    artwork: pick(WELCOME_ARTWORK, w.artwork, def.artwork),
    imageUrl,
    shape: pick(WELCOME_SHAPES, w.shape, def.shape),
    size: pick(WELCOME_SIZES, w.size, def.size),
    position: { x: num(p.x, 0, 100, 50), y: num(p.y, 0, 100, 50), zoom: num(p.zoom, 1, 3, 1) },
    monogram: text(w.monogram, 4),
    greeting: typeof w.greeting === "string" ? w.greeting.slice(0, 60) : def.greeting,
    message: text(w.message, 200),
    showMessage: w.showMessage !== false,
    animation: pick(WELCOME_ANIMATIONS, w.animation, def.animation),
    duration: pick(WELCOME_DURATIONS, w.duration, def.duration),
    border: w.border !== false,
    shadow: w.shadow !== false,
  };
}

/* ---------------- Occasions ---------------- */

export type OccasionDef = {
  id: OccasionId;
  label: string;
  emoji: string;
  blurb: string;
  nameMode: NameMode;
  nameLabels: [string, string?];
  defaultEffect: EffectKind;
  sectionTitles: Partial<Record<SectionKey, string>>;
  enabled: SectionKey[];
};

export const OCCASIONS: OccasionDef[] = [
  { id: "wedding", label: "Wedding", emoji: "💍", blurb: "Multi-day functions, dress codes, RSVPs and a shared album", nameMode: "couple", nameLabels: ["Partner 1", "Partner 2"], defaultEffect: "petals", sectionTitles: { gallery: "Before the big day", events: "The Celebrations" }, enabled: ["blessing", "hero", "countdown", "plan", "families", "story", "events", "gallery", "wishes", "album", "venue", "rsvp", "faq", "closing"] },
  { id: "engagement", label: "Engagement", emoji: "💐", blurb: "Roka, ring ceremony, sagai or engagement party", nameMode: "couple", nameLabels: ["Partner 1", "Partner 2"], defaultEffect: "hearts", sectionTitles: { gallery: "Us, so far", events: "The Programme" }, enabled: ["hero", "countdown", "plan", "families", "story", "events", "gallery", "wishes", "venue", "rsvp", "closing"] },
  { id: "birthday", label: "Birthday", emoji: "🎂", blurb: "Milestones, kids' parties, surprise bashes", nameMode: "single", nameLabels: ["Birthday star"], defaultEffect: "confetti", sectionTitles: { gallery: "Through the years", events: "The Plan", families: "Hosted by" }, enabled: ["hero", "countdown", "plan", "events", "gallery", "wishes", "album", "venue", "rsvp", "faq", "closing"] },
  { id: "anniversary", label: "Anniversary", emoji: "🥂", blurb: "Silver, golden or any year worth celebrating", nameMode: "couple", nameLabels: ["Partner 1", "Partner 2"], defaultEffect: "sparkles", sectionTitles: { gallery: "Our years together", story: "Our Journey" }, enabled: ["hero", "countdown", "plan", "story", "events", "gallery", "wishes", "album", "venue", "rsvp", "closing"] },
  { id: "babyshower", label: "Baby Shower", emoji: "🍼", blurb: "Godh bharai, baby shower, gender reveal", nameMode: "couple", nameLabels: ["Parent 1", "Parent 2"], defaultEffect: "bubbles", sectionTitles: { gallery: "Waiting for you", events: "The Celebration" }, enabled: ["blessing", "hero", "countdown", "plan", "events", "gallery", "wishes", "venue", "rsvp", "closing"] },
  { id: "housewarming", label: "Housewarming", emoji: "🏡", blurb: "Griha pravesh, new home, moving-in party", nameMode: "group", nameLabels: ["Hosts (e.g. The Kapoors)"], defaultEffect: "marigold", sectionTitles: { gallery: "Our new home", events: "Programme" }, enabled: ["blessing", "hero", "countdown", "plan", "events", "gallery", "wishes", "venue", "rsvp", "closing"] },
  { id: "office", label: "Office Party", emoji: "🎉", blurb: "Annual day, offsites, launches, team dinners", nameMode: "group", nameLabels: ["Company or team"], defaultEffect: "confetti", sectionTitles: { events: "Agenda", gallery: "Last year's highlights", faq: "Good to know" }, enabled: ["hero", "countdown", "plan", "events", "gallery", "album", "venue", "rsvp", "faq", "closing"] },
  { id: "festive", label: "Festive Party", emoji: "🪔", blurb: "Diwali, Christmas, Eid, Holi, New Year", nameMode: "group", nameLabels: ["Hosts"], defaultEffect: "lanterns", sectionTitles: { events: "The Evening", gallery: "Moments" }, enabled: ["blessing", "hero", "countdown", "plan", "events", "gallery", "wishes", "album", "venue", "rsvp", "closing"] },
  { id: "graduation", label: "Graduation", emoji: "🎓", blurb: "Convocation, graduation party, results celebration", nameMode: "single", nameLabels: ["Graduate"], defaultEffect: "confetti", sectionTitles: { gallery: "The journey", events: "The Celebration" }, enabled: ["hero", "countdown", "plan", "story", "events", "gallery", "wishes", "venue", "rsvp", "closing"] },
  { id: "farewell", label: "Farewell & Retirement", emoji: "🌅", blurb: "Retirement, send-offs, going-away parties", nameMode: "single", nameLabels: ["Guest of honour"], defaultEffect: "fireflies", sectionTitles: { story: "The Journey", gallery: "Memories", wishes: "Leave a message" }, enabled: ["hero", "countdown", "plan", "story", "events", "gallery", "wishes", "album", "venue", "rsvp", "closing"] },
];

export function getOccasion(id: string | undefined): OccasionDef {
  return OCCASIONS.find((o) => o.id === id) ?? OCCASIONS[0];
}

const DEFAULT_TITLES: Record<SectionKey, string> = {
  blessing: "",
  hero: "",
  countdown: "Counting down",
  families: "With love from",
  story: "Our Story",
  events: "The Celebrations",
  gallery: "Moments",
  wishes: "Send your wishes",
  album: "Share your photos",
  venue: "The Venue",
  rsvp: "RSVP",
  faq: "Good to know",
  closing: "",
  plan: "Plan your day",
};

export const SECTION_LABELS: Record<SectionKey, string> = {
  blessing: "Blessing / invocation",
  hero: "Names, date & add to calendar",
  countdown: "Countdown",
  families: "Families / hosts",
  story: "Story / journey",
  events: "Schedule & dress codes",
  gallery: "Photo gallery",
  wishes: "Wishes from guests",
  album: "Guest photo album",
  venue: "Venue & map",
  rsvp: "RSVP",
  faq: "FAQ",
  closing: "Closing note",
  plan: "Quick actions (calendar, WhatsApp group, directions)",
};

export const FONTS = [
  "Cormorant Garamond",
  "Cinzel",
  "Cinzel Decorative",
  "Playfair Display",
  "Marcellus",
  "EB Garamond",
  "Lora",
  "Jost",
  "Italiana",
  "Bodoni Moda",
  "Libre Baskerville",
  "DM Serif Display",
  "Josefin Sans",
  "Poppins",
  "Fredoka",
  "Baloo 2",
  "Yeseva One",
  "Rozha One",
  "Tenor Sans",
  "Montserrat",
];

export const SCRIPT_FONTS = ["Great Vibes", "Pinyon Script", "Parisienne", "Alex Brush", "Sacramento", "Allura", "Dancing Script", "Pacifico", "Tangerine"];

export const LOCALES = [
  { value: "en-IN", label: "English (India)" },
  { value: "en-US", label: "English (United States)" },
  { value: "en-GB", label: "English (United Kingdom)" },
  { value: "en-CA", label: "English (Canada)" },
  { value: "en-AU", label: "English (Australia)" },
  { value: "en-AE", label: "English (UAE)" },
  { value: "en-SG", label: "English (Singapore)" },
];

/** Default invocation text for each blessing symbol: [text, subtext]. */
export const BLESSING_TEXT: Record<string, [string, string]> = {
  "ॐ": ["Om Shri Ganeshaya Namah", "With the blessings of Lord Ganesha and our elders"],
  "श्री": ["Shri Ganeshaya Namah", "With the blessings of the Almighty and our elders"],
  "卐": ["Shri Ganeshaya Namah", "With the blessings of the Almighty and our elders"],
  "ੴ": ["Ik Onkar Satnam Waheguru", "With the blessings of Waheguru and our elders"],
  "✝": ["Two are better than one", "Ecclesiastes 4:9"],
  "✡": ["Kol sasson v'kol simcha", "The voice of joy and the voice of gladness"],
  "☪": ["Bismillah ir-Rahman ir-Rahim", "In the name of Allah, the Most Gracious, the Most Merciful"],
};

const HINDU_SYMBOLS = ["ॐ", "श्री", "卐"];
const DEFAULT_BLESSING_TEXTS = new Set(["", "Shri Ganeshaya Namah", "Om Shri Ganeshaya Namah", "With the blessings of the Almighty", ...Object.values(BLESSING_TEXT).flat(), "With the blessings of the Almighty and our elders"]);

/**
 * Change the blessing symbol. Default wording follows the symbol (a Hindu invocation never stays under ☪, ੴ, ✝ or ✡);
 * wording the host typed themselves is kept. "" hides the blessing page.
 */
export function setBlessingSymbol(d: InviteData, symbol: string) {
  const b = d.blessing;
  const [text, subtext] = BLESSING_TEXT[symbol] ?? ["", ""];
  d.blessing = {
    symbol,
    text: DEFAULT_BLESSING_TEXTS.has(b.text.trim()) ? text : b.text,
    subtext: DEFAULT_BLESSING_TEXTS.has(b.subtext.trim()) ? subtext : b.subtext,
  };
  const sec = d.sections.find((x) => x.key === "blessing");
  if (sec) sec.enabled = !!symbol;
}

/** When switching templates: adopt the new template's symbol, and drop a Hindu invocation if the new template belongs to another faith. */
export function blessingForTemplate(d: InviteData, templateSymbol: string | undefined, tags: string[]) {
  if (templateSymbol !== undefined && templateSymbol !== d.blessing.symbol) return setBlessingSymbol(d, templateSymbol);
  const otherFaith = tags.some((t) => ["Muslim", "Sikh", "Christian", "Jewish"].includes(t));
  if (otherFaith && HINDU_SYMBOLS.includes(d.blessing.symbol)) setBlessingSymbol(d, "");
}

export const BLESSING_SYMBOLS = [
  { value: "", label: "None" },
  { value: "ॐ", label: "ॐ Om" },
  { value: "श्री", label: "श्री Shri" },
  { value: "卐", label: "卐 Swastika (Hindu)" },
  { value: "ੴ", label: "ੴ Ik Onkar" },
  { value: "✝", label: "✝ Cross" },
  { value: "✡", label: "✡ Star of David" },
  { value: "☪", label: "☪ Crescent" },
  { value: "﷽", label: "﷽ Bismillah" },
  { value: "☸", label: "☸ Dharma wheel" },
  { value: "❦", label: "❦ Floral" },
];

export const EFFECTS: { value: EffectKind; label: string }[] = [
  { value: "petals", label: "Falling petals" },
  { value: "roses", label: "Rose petals (deep red)" },
  { value: "marigold", label: "Marigold flowers" },
  { value: "leaves", label: "Drifting leaves" },
  { value: "bubbles", label: "Floating bubbles" },
  { value: "stars", label: "Twinkling stars" },
  { value: "sparkles", label: "Golden sparkles" },
  { value: "confetti", label: "Confetti burst" },
  { value: "balloons", label: "Rising balloons" },
  { value: "hearts", label: "Floating hearts" },
  { value: "snow", label: "Snowfall" },
  { value: "lanterns", label: "Sky lanterns" },
  { value: "fireflies", label: "Fireflies" },
  { value: "butterflies", label: "Butterflies" },
  { value: "gold-dust", label: "Gold dust" },
  { value: "fireworks", label: "Fireworks" },
  { value: "diyas", label: "Floating diyas" },
  { value: "none", label: "None" },
];

/* ---------------- Helpers ---------------- */

export function uid() {
  return Math.random().toString(36).slice(2, 10);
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

export function displayTitle(d: Pick<InviteData, "nameMode" | "name1" | "name2">) {
  if (d.nameMode === "couple") return `${d.name1 || "…"} & ${d.name2 || "…"}`;
  return d.name1 || "…";
}

export function monogramOf(d: Pick<InviteData, "monogram" | "name1" | "name2" | "nameMode">) {
  if (d.monogram?.trim()) return d.monogram.trim();
  const a = (d.name1 || "").trim().charAt(0);
  const b = (d.name2 || "").trim().charAt(0);
  return d.nameMode === "couple" ? `${a} & ${b}` : a;
}

export function suggestedSlug(d: Pick<InviteData, "occasion" | "nameMode" | "name1" | "name2">) {
  if (d.nameMode === "couple") return slugify(`${d.name1}-${d.occasion === "wedding" ? "weds" : "and"}-${d.name2}`);
  return slugify(`${d.name1}-${getOccasion(d.occasion).label}`);
}

/* ---------------- Sample content per occasion ---------------- */

type Sample = Partial<InviteData> & Pick<InviteData, "name1" | "events">;

function samples(o: OccasionId, indian: boolean): Sample {
  const ev = (name: string, date: string, time: string, venue: string, description: string, dressCode: string, colors: string[]) => ({ id: uid(), name, date, time, venue, description, dressCode, colors });
  switch (o) {
    case "wedding":
      return indian
        ? {
            name1: "Aarav", name2: "Meera", joiner: "and", date: "2027-02-21", time: "19:00", venueName: "The Lake Palace", venueAddress: "Lake Pichola, Udaipur, Rajasthan, India",
            hero: { eyebrow: "Wedding Invitation", tagline: "request the pleasure of your company", subtitle: "" },
            events: [
              ev("Mehndi", "2027-02-20", "11:00", "Poolside Lawns", "A colourful morning of mehndi, laughter and music.", "Shades of green", ["#3f7a3a", "#8fbf5a", "#d8c94a"]),
              ev("Sangeet", "2027-02-20", "19:00", "Main Courtyard", "A night of songs, dance and unforgettable memories.", "Jewel tones", ["#1f3a93", "#7b2a6b", "#c9a227"]),
              ev("Haldi", "2027-02-21", "10:00", "Poolside Lawns", "A bright, joyful morning of turmeric, tradition and smiles.", "Yellow & white", ["#f2c230", "#f7e07a", "#fbf8ef"]),
              ev("Shubh Vivah", "2027-02-21", "19:00", "The Palace Lawns", "Join us as we take our pheras and begin forever.", "Royal pastels", ["#e8b4c4", "#b9d7c9", "#e9d7a8"]),
            ],
          }
        : {
            name1: "Olivia", name2: "James", joiner: "and", date: "2027-06-12", time: "15:00", venueName: "Hawthorn Manor", venueAddress: "Hawthorn Lane, Cotswolds, United Kingdom",
            hero: { eyebrow: "Together with their families", tagline: "invite you to celebrate their marriage", subtitle: "" },
            events: [
              ev("Welcome Drinks", "2027-06-11", "18:30", "The Orangery", "Kick off the weekend with us.", "Smart casual", ["#c9b79c", "#f2ece1"]),
              ev("Ceremony", "2027-06-12", "15:00", "The Rose Garden", "Please be seated by 2:45pm.", "Garden formal", ["#9fb59a", "#e7c3bd", "#f6f1e7"]),
              ev("Reception", "2027-06-12", "18:00", "The Great Hall", "Dinner, toasts and dancing into the night.", "Black tie optional", ["#1f1f1f", "#c7a76c"]),
            ],
          };
    case "engagement":
      return {
        name1: indian ? "Kabir" : "Sophie", name2: indian ? "Ananya" : "Daniel", joiner: "and", date: "2027-01-16", time: "18:30", venueName: indian ? "The Leela Ambience" : "The Glasshouse", venueAddress: indian ? "Gurugram, Haryana, India" : "Brooklyn, New York, USA",
        hero: { eyebrow: indian ? "Ring Ceremony" : "We're engaged!", tagline: "Join us as we celebrate our engagement", subtitle: "" },
        events: [ev(indian ? "Ring Ceremony" : "Cocktails", "2027-01-16", "18:30", "The Terrace", "Rings, vows and lots of love.", "Pastels", ["#f4c6d0", "#cfe3e8", "#f8efd8"]), ev("Dinner & Dance", "2027-01-16", "20:30", "Grand Ballroom", "Dinner, toasts and the first dance.", "Cocktail glam", ["#1d1d2b", "#c9a24a"])],
      };
    case "birthday":
      return {
        name1: indian ? "Riya" : "Emma", name2: "", joiner: "", date: "2027-03-14", time: "19:00", venueName: indian ? "Skyline Rooftop" : "The Loft", venueAddress: indian ? "Bandra West, Mumbai, India" : "Shoreditch, London, UK",
        hero: { eyebrow: "You're invited to", tagline: "is turning 30!", subtitle: "Let's make it a night to remember" },
        events: [ev("Party", "2027-03-14", "19:00", "Rooftop", "Cake, music and dancing.", "Sparkle & shine", ["#f2c94c", "#eb5757", "#1d1d2b"])],
      };
    case "anniversary":
      return {
        name1: indian ? "Rajesh" : "Robert", name2: indian ? "Sunita" : "Mary", joiner: "&", date: "2027-04-10", time: "19:30", venueName: indian ? "ITC Grand Chola" : "The Ritz", venueAddress: indian ? "Guindy, Chennai, India" : "Piccadilly, London, UK",
        hero: { eyebrow: "Celebrating 25 years of", tagline: "love, laughter and togetherness", subtitle: "Silver Jubilee" },
        events: [ev("Dinner", "2027-04-10", "19:30", "The Ballroom", "Dinner and a few happy tears.", "Silver & white", ["#c0c0c0", "#ffffff", "#1f2a44"])],
      };
    case "babyshower":
      return {
        name1: indian ? "Neha" : "Chloe", name2: indian ? "Arjun" : "Ryan", joiner: "&", date: "2027-05-09", time: "12:00", venueName: indian ? "Our Home" : "The Garden Café", venueAddress: indian ? "Koramangala, Bengaluru, India" : "Austin, Texas, USA",
        hero: { eyebrow: indian ? "Godh Bharai" : "Baby Shower", tagline: "A little one is on the way!", subtitle: "Join us to shower the parents-to-be with love" },
        events: [ev(indian ? "Godh Bharai" : "Shower Brunch", "2027-05-09", "12:00", "", "Games, food and blessings.", "Soft pastels", ["#f9d5e5", "#c7ceea", "#fff5ba"])],
      };
    case "housewarming":
      return {
        name1: indian ? "The Kapoors" : "The Millers", name2: "", joiner: "", date: "2027-02-07", time: indian ? "09:00" : "16:00", venueName: indian ? "Our New Home" : "Our New Place", venueAddress: indian ? "Flat 1204, Tower B, Whitefield, Bengaluru" : "42 Maple Street, Toronto, Canada",
        hero: { eyebrow: indian ? "Griha Pravesh" : "Housewarming", tagline: "We've found our new home!", subtitle: "Come bless our new beginning" },
        events: indian
          ? [ev("Griha Pravesh Puja", "2027-02-07", "09:00", "", "Puja followed by aarti.", "Traditional", ["#f2a516", "#c2304a"]), ev("Lunch", "2027-02-07", "12:30", "", "Home-cooked feast.", "", [])]
          : [ev("Open House", "2027-02-07", "16:00", "", "Drop in any time, tour the place, stay for snacks.", "Casual", ["#9fb59a", "#f2ece1"])],
      };
    case "office":
      return {
        name1: "Northwind Labs", name2: "", joiner: "", date: "2027-12-18", time: "19:00", venueName: "The Grand Hall", venueAddress: indian ? "Aerocity, New Delhi, India" : "Downtown, San Francisco, USA",
        hero: { eyebrow: "Annual Party 2027", tagline: "invites the team to celebrate an incredible year", subtitle: "Dinner · Awards · Live band" },
        events: [ev("Welcome & Drinks", "2027-12-18", "19:00", "Foyer", "Badges and mocktails.", "Black & gold", ["#111111", "#d4af37"]), ev("Awards Night", "2027-12-18", "20:00", "Main Hall", "Celebrating our stars.", "", []), ev("DJ & Dinner", "2027-12-18", "21:30", "Terrace", "Dance it out.", "", [])],
      };
    case "festive":
      return {
        name1: indian ? "The Mehtas" : "The Johnsons", name2: "", joiner: "", date: indian ? "2027-10-29" : "2027-12-24", time: "19:00", venueName: "Our Home", venueAddress: indian ? "Ahmedabad, Gujarat, India" : "Seattle, Washington, USA",
        hero: { eyebrow: indian ? "Diwali Party" : "Christmas Eve", tagline: indian ? "invite you for an evening of lights, sweets and card games" : "invite you to share some festive cheer", subtitle: "" },
        events: [ev(indian ? "Lakshmi Puja" : "Carols & Cocoa", indian ? "2027-10-29" : "2027-12-24", "19:00", "", "", indian ? "Festive ethnic" : "Ugly sweaters welcome", indian ? ["#f2a516", "#7a1f2b", "#d4af37"] : ["#b3202a", "#1f5f3a", "#ffffff"])],
      };
    case "graduation":
      return {
        name1: indian ? "Aditya" : "Mia", name2: "", joiner: "", date: "2027-06-05", time: "17:00", venueName: indian ? "Our Home" : "The Backyard", venueAddress: indian ? "Pune, Maharashtra, India" : "Boston, Massachusetts, USA",
        hero: { eyebrow: "Class of 2027", tagline: "has graduated!", subtitle: "Join us to celebrate" },
        events: [ev("Graduation Party", "2027-06-05", "17:00", "", "Food, friends and the future.", "Smart casual", ["#1f2a44", "#d4af37"])],
      };
    case "farewell":
      return {
        name1: indian ? "Mr. Sharma" : "Linda", name2: "", joiner: "", date: "2027-03-31", time: "18:00", venueName: "The Clubhouse", venueAddress: indian ? "Chandigarh, India" : "Melbourne, Australia",
        hero: { eyebrow: "Retirement Celebration", tagline: "After 35 wonderful years", subtitle: "Join us to say thank you" },
        events: [ev("Farewell Dinner", "2027-03-31", "18:00", "", "Speeches, stories and dinner.", "Smart casual", ["#c98a4b", "#1f2a44"])],
      };
  }
}

export const DEFAULT_LOOK = {
  palette: { primary: "#7a1f2b", accent: "#b8892c", background: "#f6efe3", surface: "#fffaf2", text: "#3b2a22", petal: "#c2414f" },
  headingFont: "Cormorant Garamond",
  bodyFont: "Jost",
  scriptFont: "Great Vibes",
  opener: "fade" as Opener,
  effect: "petals" as EffectKind,
};

function stripUndefined<T extends object>(o: T): Partial<T> {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== "")) as Partial<T>;
}

export function createInviteData(
  occasion: OccasionId,
  look: Pick<InviteData, "palette" | "headingFont" | "bodyFont" | "scriptFont" | "opener" | "effect"> & { locale?: string; blessingSymbol?: string },
): InviteData {
  look = { ...DEFAULT_LOOK, ...stripUndefined(look), palette: { ...DEFAULT_LOOK.palette, ...(look.palette || {}) } };
  const occ = getOccasion(occasion);
  const locale = look.locale || "en-IN";
  const indian = locale === "en-IN";
  const s = samples(occ.id, indian);
  const sections: Section[] = SECTION_KEYS.map((key) => ({
    key,
    enabled: occ.enabled.includes(key) && (key !== "blessing" || !!look.blessingSymbol),
    title: occ.sectionTitles[key] ?? DEFAULT_TITLES[key],
  }));
  const couple = occ.nameMode === "couple";
  return {
    occasion: occ.id,
    locale,
    timeFormat: "12h",
    timezone: indian ? "Asia/Kolkata" : locale === "en-GB" ? "Europe/London" : "America/New_York",
    nameMode: occ.nameMode,
    name1: s.name1,
    name2: s.name2 ?? "",
    joiner: s.joiner ?? "and",
    monogram: "",
    date: s.date ?? "2027-02-21",
    time: s.time ?? "19:00",
    endTime: "23:00",
    venueName: s.venueName ?? "",
    venueAddress: s.venueAddress ?? "",
    palette: { ...look.palette },
    headingFont: look.headingFont,
    bodyFont: look.bodyFont,
    scriptFont: look.scriptFont,
    opener: look.opener,
    effect: look.effect,
    effectAlways: false,
    largeText: false,
    sections,
    blessing: {
      symbol: look.blessingSymbol ?? "",
      text: BLESSING_TEXT[look.blessingSymbol ?? ""]?.[0] ?? (look.blessingSymbol ? "With the blessings of the Almighty" : ""),
      subtext: BLESSING_TEXT[look.blessingSymbol ?? ""]?.[1] ?? "With the blessings of the Almighty and our elders",
    },
    hero: s.hero ?? { eyebrow: "", tagline: "", subtitle: "" },
    families: couple && occ.id === "wedding"
      ? indian
        ? { intro: "With joy in our hearts, we invite you to celebrate the wedding of our children", side1Title: "The bride's family", side1Text: "Mrs. & Mr. Rohan Sharma", side2Title: "The groom's family", side2Text: "Mrs. & Mr. Vikram Kapoor", eldersTitle: "Aashirwad", elders: "Smt. Kamla Devi & Late Shri Ram Prasad Sharma\nSmt. Savitri & Shri Harish Kapoor", kidsNote: "मेरे चाचू की शादी में ज़रूर आना!", kidsFrom: "Pihu, Aarav & Kiaan" }
        : { intro: "Together with their families", side1Title: "Parents of the bride", side1Text: "Sarah & Michael Bennett", side2Title: "Parents of the groom", side2Text: "Emma & David Clarke" }
      : { intro: "", side1Title: "", side1Text: s.name1, side2Title: "", side2Text: "" },
    story: {
      items: [
        { id: uid(), when: "2019", title: couple ? "First hello" : "Where it began", text: couple ? "A borrowed umbrella and a conversation that never ended." : "Every great story starts somewhere." },
        { id: uid(), when: "2023", title: couple ? "The proposal" : "The milestone", text: couple ? "On a rooftop, with both families hiding behind the door." : "A moment we'll never forget." },
        { id: uid(), when: "2027", title: "Today", text: "And now, we would love you there." },
      ],
    },
    events: s.events,
    faq: {
      items: [
        { id: uid(), q: "Is there parking?", a: "Yes, parking is available at the venue." },
        { id: uid(), q: "Can I bring my kids?", a: "Absolutely, the more the merrier." },
      ],
    },
    music: { url: "", name: "" },
    gallery: { subtitle: "Swipe through our favourite frames", photos: [] },
    wishes: { subtitle: "Leave a note", whatsappNumber: "" },
    album: { subtitle: "Took a lovely photo? Add it to the album." },
    venue: { note: "", showMap: true },
    rsvp: { message: "Kindly let us know if you can make it", deadline: "", contacts: indian ? [{ name: "Rohan", phone: "+91 98XXX XXX01" }] : [], collectForm: true, askDietary: true, customQuestion: "", maxGuests: 6 },
    closing: { text: "We look forward to celebrating with you", hashtag: "", instagram: "" },
    welcome: defaultWelcome(),
  };
}

/** Fill in anything missing, drop anything malformed. Used by the worker on every save. */
/** A function saved with missing details must not break the page that lists it. */
function completeEvent(raw: unknown, i: number): EventItem {
  const e = (raw && typeof raw === "object" ? raw : {}) as Partial<EventItem>;
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    ...e,
    id: text(e.id) || `event-${i + 1}`, name: text(e.name), date: text(e.date), time: text(e.time), venue: text(e.venue),
    description: text(e.description), dressCode: text(e.dressCode), colors: Array.isArray(e.colors) ? e.colors : [],
  };
}

export function normalizeInviteData(raw: unknown, fallback: InviteData): InviteData {
  const d = (raw && typeof raw === "object" ? raw : {}) as Partial<InviteData>;
  const str = (v: unknown, def: string, max = 2000) => (typeof v === "string" ? v.slice(0, max) : def);
  const base = fallback;
  const out: InviteData = {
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
    music: { ...base.music, ...(d.music || {}) },
    logo: { style: "auto", showDate: true, ...(base.logo || {}), ...(d.logo || {}) },
    story: { items: Array.isArray(d.story?.items) ? d.story!.items.slice(0, 20) : base.story.items },
    faq: { items: Array.isArray(d.faq?.items) ? d.faq!.items.slice(0, 30) : base.faq.items },
    events: Array.isArray(d.events) ? d.events.slice(0, 30).map(completeEvent) : base.events,
  };
  out.occasion = getOccasion(out.occasion).id;
  out.name1 = str(out.name1, "", 80);
  out.name2 = str(out.name2, "", 80);
  out.monogram = str(out.monogram, "", 12);
  if (out.logo && !["auto", "text", ...LOGO_STYLES.map((x) => x.id)].includes(out.logo.style)) out.logo.style = "auto";
  if (out.logo?.font && !FONTS.includes(out.logo.font)) delete out.logo.font;
  out.gallery.photos = (Array.isArray(out.gallery.photos) ? out.gallery.photos : []).filter((u) => typeof u === "string" && u.startsWith("/media/")).slice(0, 40);
  if (out.music.url && !out.music.url.startsWith("/media/")) out.music = { url: "", name: "" };
  if (out.music.start !== undefined) out.music.start = Math.min(3600, Math.max(0, Number(out.music.start) || 0));
  // only what the saved invitation itself says: an older invitation must not gain a welcome screen
  const welcome = cleanWelcome(d.welcome);
  if (welcome) out.welcome = welcome;
  else delete out.welcome;
  for (const k of Object.keys(DEFAULT_LOOK.palette) as (keyof Palette)[]) if (!/^#[0-9a-fA-F]{3,8}$/.test(out.palette[k])) out.palette[k] = base.palette[k];
  const seen = new Set<SectionKey>();
  const sections: Section[] = [];
  for (const s of Array.isArray(d.sections) ? d.sections : base.sections) {
    if (s && SECTION_KEYS.includes(s.key) && !seen.has(s.key)) {
      seen.add(s.key);
      sections.push({ key: s.key, enabled: !!s.enabled, title: str(s.title, DEFAULT_TITLES[s.key], 80) });
    }
  }
  for (const key of SECTION_KEYS) if (!seen.has(key)) sections.push({ key, enabled: false, title: DEFAULT_TITLES[key] });
  out.sections = sections;
  return out;
}

/* ---------------- Pricing ---------------- */

export const PRICES = {
  INR: { amount: 19900, display: "₹199", label: "India: UPI, cards, netbanking, wallets" },
  USD: { amount: 300, display: "$3", label: "International cards (US, UK, EU and more)" },
} as const;
export type Currency = keyof typeof PRICES;
/** The optional PDF and video add-on. Charged only while the Worker's EXPORTS_PAID is "true". */
export const EXPORT_PRICES: Record<Currency, { amount: number; display: string }> = {
  INR: { amount: 5000, display: "₹50" },
  USD: { amount: 100, display: "$1" },
};
export const isCurrency = (c: unknown): c is Currency => typeof c === "string" && c in PRICES;
export const currencyForCountry = (country?: string | null): Currency => ((country || "").toUpperCase() === "IN" ? "INR" : "USD");
