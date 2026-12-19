// Occasion-aware wording for the editor, sharing and previews. Generic defaults + per-occasion overrides.
// Only labels live here: stored invitation data is never rewritten.
import { displayTitle, type OccasionId } from "./model";

export type FieldCopy = {
  editorHeading: string;
  name1: string;
  name2: string;
  namePlaceholder: string;
  nameRequired: string;
  date: string;
  startTime: string;
  endTime: string;
  timezone: string;
  venue: string;
  venueAddress: string;
  eyebrow: string;
  tagline: string;
  subtitle: string;
  hostsHeading: string;
  eventPlaceholder: string;
  instagram: string;
  instagramPlaceholder: string;
  hashtagPlaceholder: string;
  eldersPlaceholder: string;
  kidsNotePlaceholder: string;
  shareNoun: string;
  /** Elder blessings and the little ones' note only make sense at family occasions. */
  familyExtras: boolean;
  photoHint: string;
  /** Small line above the guest's name on the opening screen. */
  guestIntro: string;
};

const DEFAULTS: FieldCopy = {
  editorHeading: "Names, date & venue",
  name1: "Name",
  name2: "Second name",
  namePlaceholder: "Name",
  nameRequired: "Add a name. It is shown large at the top of the invitation.",
  date: "Event date",
  startTime: "Start time",
  endTime: "End time",
  timezone: "Event time zone",
  venue: "Event venue",
  venueAddress: "Venue address",
  eyebrow: "Headline above the name",
  tagline: "Line below the name",
  subtitle: "Additional details",
  hostsHeading: "Hosts / family",
  eventPlaceholder: "Ceremony, dinner, party…",
  instagram: "Instagram handle or link",
  instagramPlaceholder: "@yourhandle",
  hashtagPlaceholder: "#YourCelebration",
  eldersPlaceholder: "With the blessings of",
  kidsNotePlaceholder: "Please come and celebrate with us!",
  shareNoun: "invitation",
  familyExtras: false,
  photoHint: "event photo",
  guestIntro: "Especially for",
};

const OVERRIDES: Record<OccasionId, Partial<FieldCopy>> = {
  wedding: {
    name1: "Partner 1", name2: "Partner 2", date: "Wedding date", hostsHeading: "Families", eyebrow: "Headline above names", tagline: "Line below names",
    eventPlaceholder: "Mehndi, Sangeet, Ceremony, Reception…", instagramPlaceholder: "@aaravwedsmeera", hashtagPlaceholder: "#AaravWedsMeera",
    eldersPlaceholder: "Aashirwad / With the blessings of", kidsNotePlaceholder: "Mere chachu ki shaadi mein zaroor aana!", shareNoun: "wedding invitation",
    familyExtras: true, photoHint: "pre-wedding photo",
  },
  engagement: { name1: "Partner 1", name2: "Partner 2", date: "Engagement date", hostsHeading: "Families", eyebrow: "Headline above names", tagline: "Line below names", eventPlaceholder: "Ring ceremony, dinner…", shareNoun: "engagement invitation", familyExtras: true },
  anniversary: { name1: "Partner 1", name2: "Partner 2", date: "Anniversary date", eyebrow: "Headline above names", tagline: "Line below names", eventPlaceholder: "Dinner, toast, party…", shareNoun: "anniversary invitation" },
  birthday: {
    name1: "Birthday star", namePlaceholder: "Who is celebrating?", eyebrow: "Headline above the name", tagline: "Age or birthday line", subtitle: "Birthday message",
    eventPlaceholder: "Cake cutting, party, dinner…", instagramPlaceholder: "@riyaturns30", hashtagPlaceholder: "#RiyaTurns30", shareNoun: "birthday invitation", guestIntro: "An invitation for",
  },
  babyshower: { name1: "Parent 1", name2: "Parent 2", date: "Shower date", hostsHeading: "Families", eyebrow: "Headline above names", tagline: "Line below names", subtitle: "Baby shower message", eventPlaceholder: "Godh bharai, games, brunch…", shareNoun: "baby shower invitation", familyExtras: true },
  housewarming: { name1: "Host names", namePlaceholder: "The Kapoors", venue: "New home", venueAddress: "New home address", tagline: "Line below the hosts", eventPlaceholder: "Puja, lunch, open house…", shareNoun: "housewarming invitation", familyExtras: true },
  office: { name1: "Organization or team", namePlaceholder: "Company or team name", eyebrow: "Event title", tagline: "Line below the organization", subtitle: "Highlights", hostsHeading: "Host department / organizers", eventPlaceholder: "Welcome, awards, dinner…", shareNoun: "event invitation", guestIntro: "An invitation for" },
  festive: { name1: "Host names", namePlaceholder: "The Mehtas", eyebrow: "Event title", tagline: "Line below the hosts", eventPlaceholder: "Puja, dinner, cards night…", shareNoun: "party invitation" },
  graduation: { name1: "Graduate", namePlaceholder: "Graduate's name", eyebrow: "Class / year", tagline: "Qualification or achievement", subtitle: "Institution or message", eventPlaceholder: "Convocation, party…", shareNoun: "graduation invitation" },
  farewell: { name1: "Guest of honour", namePlaceholder: "Guest of honour", eventPlaceholder: "Farewell dinner, speeches…", shareNoun: "farewell invitation" },
};

const OCCASION_NOUN: Record<OccasionId, string> = {
  wedding: "Wedding", engagement: "Engagement", anniversary: "Anniversary", birthday: "Birthday Celebration",
  babyshower: "Baby Shower", housewarming: "Housewarming", office: "Celebration", festive: "Celebration",
  graduation: "Graduation Celebration", farewell: "Farewell",
};

/** "Kabir & Ananya's Wedding": what the guest is being invited to. */
export function welcomeTitle(d: Parameters<typeof displayTitle>[0] & { occasion: OccasionId }) {
  const who = displayTitle(d);
  return `${who}${/s$/i.test(who) ? "’" : "’s"} ${OCCASION_NOUN[d.occasion]}`;
}

/** The name from a personal link, or undefined when there is nothing fit to show. */
export function cleanGuestName(raw?: string | null): string | undefined {
  const name = (raw ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return !name || /^(undefined|null)$/i.test(name) || /^[\[{%<].*[\]}%>]$/.test(name) ? undefined : name;
}

export const fieldCopy = (occasion: OccasionId): FieldCopy => ({ ...DEFAULTS, ...OVERRIDES[occasion] });
