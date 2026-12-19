import { soloPlay } from "@/lib/solo";
import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { InviteData, Section } from "@shared/model";
import { displayTitle, monogramOf } from "@shared/model";
import { logoDate, logoParts, logoSvg, resolveLogoStyle } from "@shared/logo";
import type { TemplateDef } from "@/templates/types";
import { replyKey } from "@/lib/guest";
import { cleanGuestName, fieldCopy } from "@shared/fields";
import { hostLine, sameText } from "@shared/samples";
import { dateParts, formatDate, formatDayMonth, formatTime, googleCalendarUrl, icsContent, outlookCalendarUrl, zonedToUtc, type CalEvent } from "@/lib/datetime";
import { uploadPhoto } from "@/lib/image";
import Effects from "./Effects";
import { useAutoFitText } from "./autofit";
import "./invite.css";
import "./responsive.css";

export type PublicWish = { id: string; name: string; message: string };
export type PublicPhoto = { id: string; url: string; uploaderName?: string | null };

export type RendererProps = {
  data: InviteData;
  template: TemplateDef;
  /** live: real guests · preview: editor · demo: template showcase · thumb: tiny static card */
  mode: "live" | "preview" | "demo" | "thumb";
  slug?: string;
  guestName?: string;
  eventIds?: string[];
  initialWishes?: PublicWish[];
  initialPhotos?: PublicPhoto[];
  showOpener?: boolean;
  banner?: ReactNode;
  /** Fires when the guest starts opening the invitation. */
  onOpen?: () => void;
  /** Fires once the opening has finished and the invitation is showing. */
  onOpened?: () => void;
  /** Showcase autoplay (homepage phone): open by itself, hold the opening, never start the song, drop the "tap" hint. */
  autoOpen?: boolean;
  /** Offers "Edit my name" beside the greeting on a shared link. */
  onEditName?: () => void;
  /** Offers "Open as another guest": a different person on the same device. */
  onSwitchGuest?: () => void;
  /** This guest's session on a shared link: their reply is tied to it. */
  guestKey?: string;
  hold?: boolean;
  silent?: boolean;
  hideOpenHint?: boolean;
  /** The welcome screen already greeted the guest by name, so the opening doesn't repeat it. */
  hideOpenerGuest?: boolean;
  /** True when a long name had to be drawn much smaller than the template's size. */
  onTightFit?: (tight: boolean) => void;
  /** The PDF view: already open, still, without music, effects or forms. */
  print?: boolean;
};

/** Sections that only make sense on the website, so the PDF leaves them out. */
const ONLINE_ONLY = new Set<Section["key"]>(["countdown", "plan", "wishes", "album", "rsvp"]);

const loadedFonts = new Set<string>();
export function useGoogleFonts(fonts: string[]) {
  useEffect(() => {
    const missing = fonts.filter((f) => f && !loadedFonts.has(f));
    if (!missing.length) return;
    missing.forEach((f) => loadedFonts.add(f));
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?${missing.map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:ital,wght@0,400;0,500;0,600;0,700;1,400`).join("&")}&display=swap`;
    document.head.appendChild(link);
  }, [fonts.join("|")]);
}

export function themeVars(d: InviteData): CSSProperties {
  const p = d.palette;
  return {
    "--c-primary": p.primary,
    "--c-accent": p.accent,
    "--c-bg": p.background,
    "--c-surface": p.surface,
    "--c-text": p.text,
    "--c-petal": p.petal,
    "--f-heading": `"${d.headingFont}", Georgia, serif`,
    "--f-body": `"${d.bodyFont}", Georgia, serif`,
    "--f-script": `"${d.scriptFont}", "${d.headingFont}", cursive`,
  } as CSSProperties;
}

export function isDark(hex: string) {
  const h = hex.replace("#", "");
  if (h.length < 6) return false;
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

export default function Renderer(props: RendererProps) {
  const { data: raw, template: tpl, mode, slug, eventIds, initialWishes = [], initialPhotos = [], showOpener = true, banner, print = false } = props;
  const guestName = cleanGuestName(props.guestName);
  const data = useMemo(() => (eventIds?.length ? { ...raw, events: raw.events.filter((e) => eventIds.includes(e.id)) } : raw), [raw, eventIds]);
  const thumb = mode === "thumb";
  useGoogleFonts([data.headingFont, data.bodyFont, data.scriptFont, logoFontOf(data, tpl)]);

  const [opened, setOpened] = useState(thumb || print || !showOpener || data.opener === "none");
  const [opening, setOpening] = useState(false);
  const [burst, setBurst] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  useAutoFitText(rootRef, props.onTightFit);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const song = data.music.off || print ? "" : data.music.url;
  const songStart = data.music.start ?? 0;
  // set before loading, this is where the song first starts playing
  useEffect(() => { const a = audioRef.current; if (a) a.currentTime = songStart; }, [song, songStart]);
  const [unavailable, setUnavailable] = useState(false);
  // silence the song when it is replaced, removed or the invitation goes away
  useEffect(() => { setPlaying(false); setUnavailable(false); const a = audioRef.current; return () => a?.pause(); }, [song]);
  const openLeft = useRef(0);

  useEffect(() => {
    if (!showOpener || data.opener === "none") {
      setOpened(true);
      if (!thumb) setBurst((b) => b || 1);
    }
  }, [showOpener, data.opener, thumb]);

  // the opening lasts as long as its CSS animation; holding it keeps the remaining time
  useEffect(() => {
    if (!opening || opened || props.hold) return;
    const started = performance.now();
    const id = window.setTimeout(() => {
      setOpened(true);
      setBurst((b) => b + 1);
    }, openLeft.current);
    return () => {
      window.clearTimeout(id);
      openLeft.current = Math.max(0, openLeft.current - (performance.now() - started));
    };
  }, [opening, opened, props.hold]);

  useEffect(() => { if (opened) props.onOpened?.(); }, [opened]);

  const open = () => {
    if (opening) return;
    setOpening(true);
    props.onOpen?.();
    // browsers may refuse; the button then stays on "play"
    if (song && !props.silent && audioRef.current) audioRef.current.play().catch(() => {});
    openLeft.current = data.opener === "fade" ? 450 : 1400;
  };

  useEffect(() => { if (props.autoOpen && !opened) open(); }, [props.autoOpen]);

  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => {});
    else a.pause();
  };

  const sections = data.sections.filter((s) => s.enabled && (!thumb || s.key === "hero") && !(print && ONLINE_ONLY.has(s.key)));
  const dark = isDark(data.palette.surface);
  const Decor = tpl.Decor;

  return (
    <div
      ref={rootRef}
      className={`invite ${tpl.className} hero-${tpl.heroVariant ?? "classic"} occ-${data.occasion} mode-${mode} ${dark ? "invite-dark" : ""} ${!thumb && song ? "has-music" : ""}`}
      style={themeVars(data)}
    >
      {!thumb && <div className="invite-page-decor" aria-hidden>{Decor?.({ slot: "page", index: 0, data })}</div>}
      {banner}
      {!thumb && song && (
        <>
          <audio ref={audioRef} src={song} loop={!songStart} preload="none" onEnded={(e) => { e.currentTarget.currentTime = songStart; e.currentTarget.play().catch(() => {}); }} onPlay={(e) => { soloPlay(e.currentTarget); setPlaying(true); }} onPause={() => setPlaying(false)} onError={() => setUnavailable(true)} />
          {opened && !unavailable && (
            <button type="button" className={`music-btn ${playing ? "is-playing" : ""}`} onClick={toggleMusic} aria-label={playing ? "Pause music" : "Play music"} title={playing ? "Pause music" : "Play music"}>
              {playing ? <span className="eq"><i /><i /><i /></span> : <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden><path d="M8 5.500v13l11-6.500z" /></svg>}
            </button>
          )}
        </>
      )}

      {!opened && <Opener data={data} tpl={tpl} opening={opening} onOpen={open} guestName={props.hideOpenerGuest ? undefined : guestName} hideHint={props.hideOpenHint} />}
      {!thumb && !print && <Effects kind={data.effect} palette={data.palette} burstKey={burst} ambient={data.effectAlways} />}

      <div className={`invite-stack ${opened ? "is-open" : "is-closed"}`}>
        {guestName && opened && (
          <p className="guest-greeting">
            {data.hero.greeting?.trim() || "Dear"} <strong>{guestName}</strong>, you are warmly invited
            {(props.onEditName || props.onSwitchGuest) && (
              <span className="guest-actions">
                {props.onEditName && <button type="button" className="guest-change" onClick={props.onEditName}>Edit my name</button>}
                {props.onSwitchGuest && <button type="button" className="guest-change" onClick={props.onSwitchGuest}>Not you? Open as another guest</button>}
              </span>
            )}
          </p>
        )}
        {sections.map((s, i) => (
          <SectionCard key={s.key} section={s} index={i} data={data} tpl={tpl} instant={thumb || print}>
            {renderSection(s, data, tpl, print ? "thumb" : mode, slug, initialWishes, initialPhotos, i, guestName, props.guestKey)}
          </SectionCard>
        ))}
        {!thumb && (
          <p className="invite-footer-credit">
            Made with love on <a href="/">Event Invites</a>
          </p>
        )}
      </div>
    </div>
  );
}

function SectionCard({ section, index, data, tpl, children, instant }: { section: Section; index: number; data: InviteData; tpl: TemplateDef; children: ReactNode; instant?: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(!!instant);
  useEffect(() => {
    if (instant) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { threshold: 0.1 });
    io.observe(el);
    return () => io.disconnect();
  }, [instant]);
  const wide = section.key === "gallery" || section.key === "events";
  const showHead = section.title && !["hero", "blessing", "closing"].includes(section.key);
  return (
    <section ref={ref} className={`card card-${section.key} ${wide ? "card-wide" : ""} ${visible ? "in-view" : ""}`} id={`s-${section.key}`} style={{ "--i": index } as CSSProperties}>
      <div className="card-decor" aria-hidden>
        {tpl.Decor?.({ slot: "card", section: section.key, index, data })}
        {section.key === "hero" && tpl.Decor?.({ slot: "hero", section: "hero", index, data })}
      </div>
      <div className="card-inner">
        {showHead && (
          <header className="card-head">
            <p className="eyebrow">
              {data.nameMode === "couple"
                ? <><span className="keep">For {data.name1 || "…"}</span> <span className="keep">& {data.name2 || "…"}</span></>
                : displayTitle(data)}
            </p>
            <h2 className="h-section">{section.title}</h2>
          </header>
        )}
        {children}
      </div>
    </section>
  );
}

export function Divider({ data, tpl, index = 0 }: { data: InviteData; tpl: TemplateDef; index?: number }) {
  const custom = tpl.Decor?.({ slot: "divider", index, data });
  if (custom) return <>{custom}</>;
  return (
    <svg viewBox="0 0 200 16" className="orn-divider" aria-hidden>
      <path d="M0 8 H80 M120 8 H200" stroke="var(--c-accent)" strokeWidth="1" />
      <path d="M100 1 L107 8 L100 15 L93 8 Z" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
      <circle cx="86" cy="8" r="2" fill="var(--c-accent)" />
      <circle cx="114" cy="8" r="2" fill="var(--c-accent)" />
    </svg>
  );
}

function renderSection(s: Section, d: InviteData, tpl: TemplateDef, mode: RendererProps["mode"], slug: string | undefined, wishes: PublicWish[], photos: PublicPhoto[], i: number, guestName?: string, guestKey?: string) {
  switch (s.key) {
    case "blessing": return <Blessing d={d} tpl={tpl} />;
    case "hero": return <Hero d={d} tpl={tpl} mode={mode} />;
    case "countdown": return <Countdown d={d} />;
    case "plan": return <Plan d={d} />;
    case "families": return <Families d={d} title={s.title} />;
    case "story": return <Story d={d} />;
    case "events": return <Events d={d} />;
    case "gallery": return <Gallery d={d} />;
    case "wishes": return <Wishes key={guestName ?? ""} d={d} mode={mode} slug={slug} initial={wishes} guestName={guestName} />;
    case "album": return <Album d={d} mode={mode} slug={slug} initial={photos} />;
    case "venue": return <Venue d={d} />;
    case "rsvp": return <Rsvp key={`${guestKey ?? ""}:${guestName ?? ""}`} d={d} mode={mode} slug={slug} guestName={guestName} guestKey={guestKey} />;
    case "faq": return <Faq d={d} />;
    case "closing": return <Closing d={d} tpl={tpl} index={i} />;
  }
}

/* ---------------- Opener ---------------- */

/** Font for the logo letters: the user's choice, the template's, else a high-contrast display serif. */
export function logoFontOf(d: InviteData, tpl: TemplateDef) {
  return d.logo?.font || tpl.look.logoFont || "Playfair Display";
}

/** The invite's personalised initials logo (see shared/logo.ts). Returns null when the style is "text". */
export function InviteLogo({ d, tpl, where, withDate = false }: { d: InviteData; tpl: TemplateDef; where: "hero" | "opener" | "closing" | "editor"; withDate?: boolean }) {
  const style = resolveLogoStyle(d.logo?.style, tpl.look.logoStyle, d.occasion);
  const parts = logoParts(d);
  const date = withDate && d.logo?.showDate !== false ? logoDate(d) : "";
  const font = logoFontOf(d, tpl);
  const svg = useMemo(
    () =>
      style === "text"
        ? ""
        : logoSvg({ ...parts, style, date, ink: "var(--c-primary)", accent: "var(--c-accent)", bg: "var(--c-surface)", heading: "var(--f-heading)", script: "var(--f-script)", font: `"${font}", "Playfair Display", Georgia, serif`, uid: `${where}-${Math.random().toString(36).slice(2, 7)}` }),
    [style, parts.a, parts.b, date, font, where],
  );
  if (style === "text") return null;
  return <div className={`invite-logo invite-logo-${where} lg-${style}`} dangerouslySetInnerHTML={{ __html: svg }} />;
}

function Opener({ data, tpl, opening, onOpen, guestName, hideHint }: { data: InviteData; tpl: TemplateDef; opening: boolean; onOpen: () => void; guestName?: string; hideHint?: boolean }) {
  const art = tpl.Decor?.({ slot: "opener", index: 0, data });
  const logo = <InviteLogo d={data} tpl={tpl} where="opener" />;
  const mono = art ?? (logo && resolveLogoStyle(data.logo?.style, tpl.look.logoStyle, data.occasion) !== "text" ? logo : <span className="monogram">{monogramOf(data)}</span>);
  const hint = { scroll: "Tap the scroll to open", envelope: "Tap to open the envelope", book: "Tap the cover to open", doors: "Tap to open the doors", curtain: "Tap to raise the curtain", box: "Tap to unwrap", fade: "Tap to open", none: "" }[data.opener];
  return (
    <div className={`opener opener-${data.opener} ${opening ? "is-opening" : ""} ${guestName ? "has-guest" : ""}`} onClick={onOpen} role="button" tabIndex={0} aria-label={`${hideHint ? "Open the invitation" : hint}${guestName ? ` for ${guestName}` : ""}`} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}>
      {data.opener === "scroll" && (
        <div className="scroll">
          <div className="scroll-rod" />
          <div className="scroll-paper">{mono}</div>
          <div className="scroll-rod" />
        </div>
      )}
      {data.opener === "envelope" && (
        <div className="envelope">
          <div className="env-back" />
          <div className="env-letter">{mono}</div>
          <div className="env-front" />
          <div className="env-flap" />
          <div className="env-seal">{monogramOf(data).replace(/\s|&/g, "").slice(0, 2)}</div>
        </div>
      )}
      {data.opener === "doors" && (
        <div className="doors">
          <div className="door door-l"><span className="door-panel" /><span className="door-panel" /><span className="door-knob" /></div>
          <div className="door door-r"><span className="door-panel" /><span className="door-panel" /><span className="door-knob" /></div>
          <div className="doors-emblem">{mono}</div>
        </div>
      )}
      {data.opener === "book" && (
        <div className="book">
          <div className="book-page">
            <p className="book-page-text">{data.hero.tagline || "You're invited"}</p>
            {mono}
          </div>
          <div className="book-cover">
            <div className="book-cover-front">
              <span className="book-cover-eyebrow">{data.hero.eyebrow || "An invitation"}</span>
              {mono}
              <span className="book-cover-rule" />
            </div>
            <div className="book-cover-back" />
          </div>
        </div>
      )}
      {data.opener === "curtain" && (
        <div className="curtain">
          <div className="curtain-l" />
          <div className="curtain-r" />
          <div className="curtain-center">{mono}</div>
        </div>
      )}
      {data.opener === "box" && (
        <div className="giftbox">
          <div className="gb-lid"><span className="gb-bow" /></div>
          <div className="gb-body">{mono}</div>
        </div>
      )}
      {data.opener === "fade" && <div className="fade-card">{mono}<Divider data={data} tpl={tpl} /></div>}
      {(guestName || !hideHint) && (
        <div className="opener-foot">
          {guestName && (
            <p className="opener-guest">
              <span className="og-intro">{fieldCopy(data.occasion).guestIntro}</span>
              <strong className="og-name"><Words text={guestName} /></strong>
            </p>
          )}
          {!hideHint && <p className="opener-hint">{hint}</p>}
        </div>
      )}
    </div>
  );
}

/* ---------------- Sections ---------------- */

function mainCal(d: InviteData): CalEvent {
  return {
    title: d.nameMode === "couple" ? `${displayTitle(d)} · ${d.hero.eyebrow || "Celebration"}` : `${d.hero.eyebrow ? d.hero.eyebrow + " · " : ""}${d.name1}`,
    date: d.date, time: d.time, endTime: d.endTime, timezone: d.timezone,
    location: [d.venueName, d.venueAddress].filter(Boolean).join(", "),
    details: typeof window !== "undefined" ? window.location.href : "",
  };
}

function Blessing({ d, tpl }: { d: InviteData; tpl: TemplateDef }) {
  return (
    <div className="blessing">
      {d.blessing.symbol && <div className="blessing-symbol">{d.blessing.symbol}</div>}
      {d.blessing.text && <p className="blessing-text">{d.blessing.text}</p>}
      <Divider data={d} tpl={tpl} />
      {d.blessing.subtext && <p className="muted italic">{d.blessing.subtext}</p>}
    </div>
  );
}

function CalendarButton({ d }: { d: InviteData }) {
  const [menu, setMenu] = useState(false);
  const ev = mainCal(d);
  const ics = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icsContent(ev, `${d.name1}-${d.date}`)], { type: "text/calendar;charset=utf-8" }));
    a.download = "invite.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <div className="cal-wrap">
      <button className="pill pill-date" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
        <CalIcon /> <span className="dt-date">{formatDate(d.date, d.locale)}</span>
        {d.time && <span className="dt-time">{formatTime(d.time, d.locale, d.timeFormat)}</span>}
      </button>
      <p className="tiny italic muted">Tap the date to add it to your calendar</p>
      <div className={`cal-menu ${menu ? "is-open" : ""}`}>
        <a href={googleCalendarUrl(ev)} target="_blank" rel="noreferrer">Google Calendar</a>
        <button onClick={ics}>Apple / iPhone (.ics)</button>
        <a href={outlookCalendarUrl(ev)} target="_blank" rel="noreferrer">Outlook</a>
      </div>
    </div>
  );
}

function Hero({ d, tpl, mode }: { d: InviteData; tpl: TemplateDef; mode: RendererProps["mode"] }) {
  const photo = tpl.heroVariant === "photo" ? d.gallery.photos[0] : undefined;
  const parts = dateParts(d.date, d.locale);
  const typed = !!d.hero.typeNames && mode !== "thumb";
  return (
    <div className="hero" style={photo ? ({ "--hero-photo": `url("${photo}")` } as CSSProperties) : undefined}>
      {photo && <div className="hero-photo" aria-hidden />}
      {resolveLogoStyle(d.logo?.style, tpl.look.logoStyle, d.occasion) === "text" ? <div className="monogram monogram-lg">{monogramOf(d)}</div> : <InviteLogo d={d} tpl={tpl} where="hero" withDate={!d.hero.scratchReveal} />}
      {d.hero.eyebrow && <p className="eyebrow hero-eyebrow">{d.hero.eyebrow}</p>}
      {d.nameMode === "couple" ? (
        <h1 className={`names ${typed ? "names-typed" : ""}`} aria-label={`${d.name1} ${d.joiner || "and"} ${d.name2}`}>
          <span className="name name-1"><Typed text={d.name1} on={typed} start={0} /></span>
          <span className="and" style={{ "--ci": d.name1.length + 2 } as CSSProperties}>{d.joiner || "and"}</span>
          <span className="name name-2"><Typed text={d.name2} on={typed} start={d.name1.length + 4} /></span>
        </h1>
      ) : (
        <h1 className={`names names-${d.nameMode} ${typed ? "names-typed" : ""}`} aria-label={d.name1}>
          <span className="name name-1"><Typed text={d.name1} on={typed} start={0} /></span>
        </h1>
      )}
      {d.hero.tagline && <p className="tagline">{d.hero.tagline}</p>}
      {d.hero.subtitle && <p className="subtitle italic muted">{d.hero.subtitle}</p>}
      <Scratch on={!!d.hero.scratchReveal && mode !== "thumb"}>
        <div className="hero-date" aria-hidden>
          <span className="hd-weekday">{parts.weekday}</span>
          <span className="hd-day">{parts.day}</span>
          <span className="hd-month">{parts.month} {parts.year}</span>
        </div>
        {mode !== "thumb" && <CalendarButton d={d} />}
        <p className="print-date">{parts.weekday}, {parts.day} {parts.month} {parts.year} · {formatTime(d.time, d.locale, d.timeFormat)}</p>
      </Scratch>
      {d.venueName && <p className="hero-venue">{d.venueName}</p>}
    </div>
  );
}

function Countdown({ d }: { d: InviteData }) {
  const target = useMemo(() => zonedToUtc(d.date, d.time, d.timezone).getTime(), [d.date, d.time, d.timezone]);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return <div className="countdown" />;
  const diff = Math.max(0, target - now);
  if (diff === 0) return <p className="italic center">Today is the day!</p>;
  const units = [["Days", Math.floor(diff / 86400000)], ["Hours", Math.floor((diff / 3600000) % 24)], ["Minutes", Math.floor((diff / 60000) % 60)], ["Seconds", Math.floor((diff / 1000) % 60)]] as const;
  return (
    <div className="countdown">
      {units.map(([label, v]) => (
        <div key={label} className="cd-unit">
          <span className="cd-num" key={v}>{String(v).padStart(2, "0")}</span>
          <span className="cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

const graphemes = (s: string) =>
  "Segmenter" in Intl ? Array.from(new Intl.Segmenter().segment(s), (x) => x.segment) : Array.from(s);

/** A name as unbreakable words, so lines only break at real spaces (never at a hyphen or inside a word). */
function Words({ text }: { text: string }) {
  return <>{text.split(/(\s+)/).map((word, i) => (/^\s*$/.test(word) ? " " : <span key={i} className="typed-word">{word}</span>))}</>;
}

/** Letters appear one by one (with a caret) once the hero card scrolls into view. Pure CSS: see .names-typed in invite.css. */
function Typed({ text, on, start }: { text: string; on: boolean; start: number }) {
  if (!on) return <Words text={text} />;
  return (
    <span className="typed" aria-hidden>
      {/* letters are grouped by word so lines can only break at real spaces */}
      {text.split(/(\s+)/).reduce<{ at: number; out: ReactNode[] }>((acc, word, w) => {
        const at = acc.at;
        acc.out.push(/^\s*$/.test(word) ? " " : (
          <span key={w} className="typed-word">
            {graphemes(word).map((ch, i) => <span key={i} className="typed-ch" style={{ "--ci": start + at + i } as CSSProperties}>{ch}</span>)}
          </span>
        ));
        return { at: at + graphemes(word).length, out: acc.out };
      }, { at: 0, out: [] }).out}
    </span>
  );
}

/** Jump to a section inside this invitation only, so a phone preview never scrolls the page around it. */
function scrollToSection(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  const invite = e.currentTarget.closest<HTMLElement>(".invite");
  const target = invite?.querySelector<HTMLElement>(e.currentTarget.getAttribute("href")!);
  if (!invite || !target) return;
  if (/(auto|scroll)/.test(getComputedStyle(invite).overflowY))
    invite.scrollTo({ top: invite.scrollTop + target.getBoundingClientRect().top - invite.getBoundingClientRect().top - 12, behavior: "smooth" });
  else target.scrollIntoView({ behavior: "smooth", block: "start" });
}

/** "Plan your day": one-tap tiles for the things guests actually need. */
function Plan({ d }: { d: InviteData }) {
  const ev = mainCal(d);
  const q = [d.venueName, d.venueAddress].filter(Boolean).join(", ");
  const tiles: { icon: ReactNode; title: string; sub: string; href?: string; onClick?: () => void; download?: string }[] = [];
  tiles.push({ icon: <CalIcon />, title: "Save the Date", sub: "Add to calendar", href: googleCalendarUrl(ev) });
  if (q) tiles.push({ icon: <PinIcon />, title: "Directions", sub: "Get directions", href: mapsUrl(q) });
  if (d.whatsappGroup?.trim()) tiles.push({ icon: <WaIcon />, title: "Join the Group", sub: "WhatsApp updates", href: d.whatsappGroup.trim() });
  if (d.sections.some((s) => s.key === "rsvp" && s.enabled)) tiles.push({ icon: <span className="plan-glyph">✓</span>, title: "RSVP", sub: "Confirm attendance", href: "#s-rsvp" });
  if (d.sections.some((s) => s.key === "wishes" && s.enabled)) tiles.push({ icon: <span className="plan-glyph">♡</span>, title: "Send a Wish", sub: "Share blessings", href: "#s-wishes" });
  if (d.sections.some((s) => s.key === "album" && s.enabled)) tiles.push({ icon: <CameraIcon />, title: "Share Photos", sub: "Upload memories", href: "#s-album" });
  return (
    <div className="plan-wrap">
      <div className={`plan plan-${Math.min(tiles.length, 4)}`}>
        {tiles.map((t, i) => (
          <a key={t.title} className="plan-tile" href={t.href} target={t.href?.startsWith("#") ? undefined : "_blank"} rel="noreferrer" onClick={t.href?.startsWith("#") ? scrollToSection : undefined} style={{ "--k": i } as CSSProperties}>
            <span className="plan-icon">{t.icon}</span>
            <span className="plan-title">{t.title}</span>
            <span className="plan-sub tiny">{t.sub}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

/** Scratch-card over the date: guests rub away a foil layer to reveal it. */
function Scratch({ on, children }: { on: boolean; children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!on || done) return;
    const c = cv.current, w = wrap.current;
    if (!c || !w) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const { width, height } = w.getBoundingClientRect();
    c.width = width * dpr;
    c.height = height * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    const cs = getComputedStyle(w);
    const accent = cs.getPropertyValue("--c-accent").trim() || "#b8892c";
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, accent);
    g.addColorStop(0.45, "#f7e7b4");
    g.addColorStop(0.55, accent);
    g.addColorStop(1, accent);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 16);
    ctx.fill();
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
      ctx.fillRect(Math.random() * width, Math.random() * height, 1.5, 1.5);
    }
    ctx.fillStyle = "rgba(255,255,255,.95)";
    ctx.font = `600 13px ${cs.getPropertyValue("--f-body") || "sans-serif"}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("✦  SCRATCH TO REVEAL  ✦", width / 2, height / 2);
    ctx.globalCompositeOperation = "destination-out";
    let down = false, moves = 0;
    const at = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const scratch = (e: PointerEvent) => {
      if (!down) return;
      const [x, y] = at(e);
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      if (++moves % 12 === 0) {
        const px = ctx.getImageData(0, 0, c.width, c.height).data;
        let clear = 0;
        for (let i = 3; i < px.length; i += 64) if (px[i] === 0) clear++;
        if (clear / (px.length / 64) > 0.5) setDone(true);
      }
    };
    const start = (e: PointerEvent) => { down = true; c.setPointerCapture(e.pointerId); scratch(e); };
    const end = () => { down = false; };
    c.addEventListener("pointerdown", start);
    c.addEventListener("pointermove", scratch);
    c.addEventListener("pointerup", end);
    c.addEventListener("pointercancel", end);
    return () => {
      c.removeEventListener("pointerdown", start);
      c.removeEventListener("pointermove", scratch);
      c.removeEventListener("pointerup", end);
      c.removeEventListener("pointercancel", end);
    };
  }, [on, done]);
  if (!on) return <>{children}</>;
  return (
    <div ref={wrap} className={`scratch ${done ? "is-revealed" : ""}`}>
      {children}
      <canvas ref={cv} className="scratch-foil" aria-label="Scratch to reveal the date" />
      {!done && <button type="button" className="scratch-skip tiny" onClick={() => setDone(true)}>Tap to reveal</button>}
    </div>
  );
}

function Families({ d, title }: { d: InviteData; title: string }) {
  const f = { ...d.families, side1Text: hostLine(d) };
  const sides = [[f.side1Title, f.side1Text], [f.side2Title, f.side2Text]].filter(([t, x]) => t || x);
  return (
    <div className="families">
      {f.intro && !sameText(f.intro, title) && <p className="italic">{f.intro}</p>}
      <div className={`families-grid cols-${sides.length}`}>
        {sides.map(([t, txt], i) => (
          <div key={i}>
            {t && <p className="eyebrow">{t}</p>}
            <p className="pre">{txt}</p>
          </div>
        ))}
      </div>
      {f.elders?.trim() && (
        <div className="elders">
          <p className="eyebrow">{f.eldersTitle || "With the blessings of"}</p>
          {f.elders.split("\n").filter((l) => l.trim()).map((l, i) => <p key={i} className="elder" style={{ "--k": i } as CSSProperties}>{l}</p>)}
        </div>
      )}
      {f.kidsNote?.trim() && (
        <div className="kids-note">
          <p className="kids-line">“{f.kidsNote}”</p>
          {f.kidsFrom && <p className="tiny">— {f.kidsFrom}</p>}
        </div>
      )}
    </div>
  );
}

function Story({ d }: { d: InviteData }) {
  return (
    <ol className="story">
      {d.story.items.map((it) => (
        <li key={it.id}>
          <span className="story-when">{it.when}</span>
          <h3 className="h-item">{it.title}</h3>
          <p className="muted">{it.text}</p>
        </li>
      ))}
    </ol>
  );
}

/** Where a function happens: its own address if it has one, otherwise the main venue. */
function eventPlace(e: InviteData["events"][number], d: InviteData) {
  return (e.address?.trim() ? [e.venue, e.address] : [e.venue, d.venueName, d.venueAddress]).filter((x) => x && x.trim()).join(", ");
}
const mapsUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

function Events({ d }: { d: InviteData }) {
  const list = d.eventsLayout === "list";
  const swipe = !list && d.events.length > 1;
  const track = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const cards = [...el.children] as HTMLElement[];
    const from = (c: HTMLElement) => Math.abs(c.offsetLeft - cards[0].offsetLeft - el.scrollLeft);
    setCur(cards.reduce((best, c, i) => (from(c) < from(cards[best]) ? i : best), 0));
  };
  const go = (i: number) => {
    const el = track.current;
    const child = el?.children[i] as HTMLElement | undefined;
    if (el && child) el.scrollTo({ left: child.offsetLeft - el.offsetLeft - (el.clientWidth - child.offsetWidth) / 2, behavior: "smooth" });
  };
  return (
    <>
    {swipe && <p className="swipe-hint tiny center">Swipe to see every function →</p>}
    <div className={`events ${list ? "events-list" : ""}`} ref={track} onScroll={swipe ? onScroll : undefined}>
      {d.events.map((e) => (
        <article key={e.id} className="event">
          <div className="event-date">
            <span className="event-day">{formatDayMonth(e.date, d.locale)}</span>
            <span className="tiny">{formatTime(e.time, d.locale, d.timeFormat)}</span>
          </div>
          <h3 className="h-item">{e.name}</h3>
          {e.description && <p className="italic muted">{e.description}</p>}
          {e.venue && <p className="event-venue">{e.venue}</p>}
          {e.address && <p className="tiny muted pre event-address">{e.address}</p>}
          {(e.dressCode || e.colors.length > 0) && (
            <div className="dresscode">
              {e.colors.length > 0 && (
                <span className="swatches">
                  {e.colors.map((c, i) => <span key={i} className="swatch" style={{ background: c }} />)}
                </span>
              )}
              <span>
                <span className="eyebrow">Colour theme</span>
                <br />
                <span className="italic">{e.dressCode}</span>
              </span>
            </div>
          )}
          <a className="tiny link" target="_blank" rel="noreferrer"
            href={googleCalendarUrl({ title: `${e.name} · ${displayTitle(d)}`, date: e.date, time: e.time, endTime: "", timezone: d.timezone, location: eventPlace(e, d), details: e.description })}>
            + Add to calendar
          </a>
          {eventPlace(e, d) && (
            <a className="tiny link event-directions" target="_blank" rel="noreferrer" href={mapsUrl(eventPlace(e, d))}>
              <PinIcon /> Directions
            </a>
          )}
        </article>
      ))}
    </div>
    {swipe && (
      <div className="swipe-nav">
        <button type="button" className="swipe-arrow" aria-label="Previous function" disabled={cur === 0} onClick={() => go(cur - 1)}>‹</button>
        <div className="swipe-dots" role="tablist">
          {d.events.map((e, i) => <button key={e.id} role="tab" aria-selected={i === cur} aria-label={e.name} className={i === cur ? "on" : ""} onClick={() => go(i)} />)}
        </div>
        <button type="button" className="swipe-arrow" aria-label="Next function" disabled={cur === d.events.length - 1} onClick={() => go(cur + 1)}>›</button>
      </div>
    )}
    </>
  );
}

function Gallery({ d }: { d: InviteData }) {
  const ref = useRef<HTMLDivElement>(null);
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const photos = d.gallery.photos;
  const step = () => {
    const el = ref.current;
    return el && el.firstElementChild ? (el.firstElementChild as HTMLElement).offsetWidth + 14 : 1;
  };
  const go = (n: number) => ref.current?.scrollTo({ left: Math.max(0, Math.min(photos.length - 1, n)) * step(), behavior: "smooth" });
  if (!photos.length) return <p className="center muted italic">Photos will appear here. The first one is also the preview when the link is shared.</p>;
  return (
    <div className="gallery">
      <p className="center italic muted">{d.gallery.subtitle}</p>
      <div className="gallery-track" ref={ref} onScroll={() => ref.current && setIdx(Math.round(ref.current.scrollLeft / step()))}>
        {photos.map((src, i) => (
          <button key={src + i} className={`g-item ${i === idx ? "is-active" : ""}`} onClick={() => setZoom(i)} aria-label={`Open photo ${i + 1}`}>
            <img src={src} alt="" loading={i < 2 ? "eager" : "lazy"} />
          </button>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="gallery-nav">
          <button className="circle" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous">‹</button>
          <span className="dots">{photos.map((_, i) => <span key={i} className={`dot ${i === idx ? "on" : ""}`} />)}</span>
          <button className="circle" onClick={() => go(idx + 1)} disabled={idx >= photos.length - 1} aria-label="Next">›</button>
        </div>
      )}
      {zoom !== null && createPortal(
        <div className="lightbox" onClick={() => setZoom(null)} role="dialog">
          <img src={photos[zoom]} alt="" />
          <button className="lb-btn lb-prev" onClick={(e) => { e.stopPropagation(); setZoom((z) => (z! - 1 + photos.length) % photos.length); }}>‹</button>
          <button className="lb-btn lb-next" onClick={(e) => { e.stopPropagation(); setZoom((z) => (z! + 1) % photos.length); }}>›</button>
        </div>,
        // outside the sections, which measure their own width and would otherwise hold a full-screen layer inside them
        ref.current?.closest(".invite") ?? document.body,
      )}
    </div>
  );
}

/** One send at a time (a double tap sends once); a lost connection is reported, not swallowed. */
function useSendOnce(setStatus: (s: string) => void) {
  const lock = useRef(false);
  const [sending, setSending] = useState(false);
  const once = async (run: () => Promise<unknown>) => {
    if (lock.current) return;
    lock.current = true;
    setSending(true);
    try {
      await run();
    } catch {
      setStatus("Could not send. Check your connection and try again.");
    } finally {
      lock.current = false;
      setSending(false);
    }
  };
  return { sending, once };
}

function Wishes({ d, mode, slug, initial, guestName }: { d: InviteData; mode: RendererProps["mode"]; slug?: string; initial: PublicWish[]; guestName?: string }) {
  const sample = [
    { id: "s1", name: "Ananya", message: "Wishing you a lifetime of laughter, adventure and love!" },
    { id: "s2", name: "Rahul & Kavya", message: "So happy for you. Save us a spot on the dance floor!" },
  ];
  const [list, setList] = useState<PublicWish[]>(mode === "live" ? initial : initial.length ? initial : sample);
  const [name, setName] = useState(guestName ?? "");
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState("");
  const wa = d.wishes.whatsappNumber.replace(/[^\d]/g, "");
  const { sending, once } = useSendOnce(setStatus);
  const send = () => once(async () => {
    if (!name.trim() || !msg.trim()) return setStatus("Please add your name and a message");
    if (mode !== "live" || !slug) {
      setList((l) => [{ id: String(Date.now()), name, message: msg }, ...l]);
      setMsg("");
      return setStatus("Preview only: wishes are saved once the invite is live");
    }
    setStatus("Sending…");
    const res = await fetch(`/api/public/${slug}/wishes`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, message: msg }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setStatus(j.error || "Could not send");
    setList((l) => [j.wish, ...l]);
    setMsg("");
    setStatus("Sent with love ♥");
  });
  return (
    <div className="wishes">
      {d.wishes.subtitle && <p className="center italic muted">{d.wishes.subtitle}</p>}
      <input className="field" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      <textarea className="field" placeholder="Write your message" value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={1000} />
      <div className="btn-row">
        <button className="pill" onClick={send} disabled={sending}>➤ Send wishes</button>
        {wa && <a className="pill pill-ghost" href={`https://wa.me/${wa}?text=${encodeURIComponent(`${msg || "Congratulations!"}${name ? `\n– ${name}` : ""}`)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a>}
      </div>
      {status && <p className="tiny center">{status}</p>}
      <div className="wish-list">
        {list.map((w) => (
          <blockquote key={w.id} className="wish">
            <p className="italic">“{w.message}”</p>
            <cite className="eyebrow">{w.name}</cite>
          </blockquote>
        ))}
      </div>
    </div>
  );
}

function Album({ d, mode, slug, initial }: { d: InviteData; mode: RendererProps["mode"]; slug?: string; initial: PublicPhoto[] }) {
  const [photos, setPhotos] = useState<PublicPhoto[]>(initial);
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const handle = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 10);
    if (mode !== "live" || !slug) {
      setPhotos((p) => [...list.map((f, i) => ({ id: `${Date.now()}${i}`, url: URL.createObjectURL(f) })), ...p]);
      return setStatus("Preview only: photos are added to the album once the invite is live");
    }
    let done = 0;
    for (const f of list) {
      setStatus(`Uploading ${done + 1} of ${list.length}…`);
      try {
        const r = await uploadPhoto(`/api/public/${slug}/album`, f, { name });
        setPhotos((p) => [{ id: r.id, url: r.url, uploaderName: name }, ...p]);
        done++;
      } catch (e) {
        return setStatus((e as Error).message);
      }
    }
    setStatus(`✓ ${done} photo${done > 1 ? "s" : ""} added to the album`);
  };
  return (
    <div className="album">
      <p className="center italic muted">{d.album.subtitle}</p>
      <input className="field" placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      <div className={`dropzone ${drag ? "drag" : ""}`} onClick={() => inputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files); }}>
        <CameraIcon />
        <p>Tap to add photos</p>
        <p className="tiny italic">or drop them here</p>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => handle(e.target.files)} />
      </div>
      {status && <p className="tiny center">{status}</p>}
      {photos.length > 0 && (
        <div className="album-grid">
          {photos.slice(0, 24).map((p) => <a key={p.id} href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt="" loading="lazy" /></a>)}
        </div>
      )}
    </div>
  );
}

function Venue({ d }: { d: InviteData }) {
  const others = d.events.filter((e) => e.address?.trim());
  const q = encodeURIComponent([d.venueName, d.venueAddress].filter(Boolean).join(", "));
  return (
    <div className="venue">
      <h3 className="venue-name">{d.venueName}</h3>
      <p className="pre muted">{d.venueAddress}</p>
      {d.venue.note && <p className="italic">{d.venue.note}</p>}
      {d.venue.showMap && q && <iframe className="map" title="Map" loading="lazy" src={`https://maps.google.com/maps?q=${q}&output=embed`} referrerPolicy="no-referrer-when-downgrade" />}
      <div className="btn-row">
        <a className="pill pill-strong" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer"><PinIcon /> Open in Google Maps</a>
        <a className="pill pill-ghost" href={`https://maps.apple.com/?q=${q}`} target="_blank" rel="noreferrer">Apple Maps</a>
        {d.venueAddress && <CopyButton text={[d.venueName, d.venueAddress].filter(Boolean).join(", ")} />}
      </div>
      {others.length > 0 && (
        <div className="other-venues">
          <p className="eyebrow">Other locations</p>
          {others.map((e) => (
            <div key={e.id} className="other-venue">
              <div>
                <p className="h-item">{e.venue || e.name}</p>
                <p className="tiny muted">{e.name} · {formatDayMonth(e.date, d.locale)} · {formatTime(e.time, d.locale, d.timeFormat)}</p>
                <p className="tiny pre">{e.address}</p>
              </div>
              <a className="pill pill-ghost pill-sm" target="_blank" rel="noreferrer" href={mapsUrl(eventPlace(e, d))}><PinIcon /> Map</a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setOk(true);
    setTimeout(() => setOk(false), 1800);
  };
  return <button type="button" className="pill pill-ghost" onClick={copy}>{ok ? "Copied ✓" : "Copy address"}</button>;
}

function waLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/[^\d]/g, "")}?text=${encodeURIComponent(text)}`;
}

function Rsvp({ d, mode, slug, guestName, guestKey }: { d: InviteData; mode: RendererProps["mode"]; slug?: string; guestName?: string; guestKey?: string }) {
  const r = d.rsvp;
  const [f, setF] = useState({ name: guestName ?? "", contact: "", attending: "yes", guests: 1, events: [] as string[], dietary: "", answer: "", note: "" });
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const { sending, once } = useSendOnce(setStatus);
  const submit = () => once(async () => {
    if (!f.name.trim()) return setStatus("Please add your name");
    if (mode !== "live" || !slug) { setDone(true); return setStatus("Preview only: replies are collected once the invite is live"); }
    setStatus("Sending…");
    const res = await fetch(`/api/public/${slug}/rsvp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, attending: f.attending === "yes", guestKey: guestKey ?? replyKey() }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setStatus(j.error || "Could not send");
    setDone(true);
    setStatus("");
  });
  return (
    <div className="rsvp">
      {r.message && <p className="italic center">{r.message}</p>}
      {r.deadline && <p className="center tiny">Kindly respond by <span className="dt-date">{formatDate(r.deadline, d.locale, "short")}</span></p>}
      {r.collectForm && (done ? (
        <div className="rsvp-done">
          <div className="rsvp-check">✓</div>
          <p className="h-item">Thank you{f.name ? `, ${f.name.trim()}` : ""}!</p>
          <p className="muted">{f.attending === "yes" ? "We can't wait to celebrate with you." : "You'll be missed. Thank you for letting us know."}</p>
          {status && <p className="tiny">{status}</p>}
        </div>
      ) : (
        <div className="rsvp-form">
          <label className="rsvp-field"><span>Your name</span><input className="field" placeholder="Full name" value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={120} /></label>
          <label className="rsvp-field"><span>Phone or email</span><input className="field" value={f.contact} onChange={(e) => set("contact", e.target.value)} maxLength={120} /></label>
          <div className="seg">
            <button className={f.attending === "yes" ? "on" : ""} onClick={() => set("attending", "yes")}>Joyfully accept</button>
            <button className={f.attending === "no" ? "on" : ""} onClick={() => set("attending", "no")}>Regretfully decline</button>
          </div>
          {f.attending === "yes" && (
            <>
              <div className="row-label">
                <span>
                  How many people?
                  <br />
                  <span className="tiny muted">including you{r.maxGuests > 1 ? ` · up to ${r.maxGuests}` : ""}</span>
                </span>
                <span className="stepper" role="group" aria-label="Number of people">
                  <button type="button" aria-label="Fewer" disabled={f.guests <= 1} onClick={() => set("guests", Math.max(1, f.guests - 1))}>−</button>
                  <output aria-live="polite">{f.guests}</output>
                  <button type="button" aria-label="More" disabled={f.guests >= Math.max(1, r.maxGuests || 1)} onClick={() => set("guests", Math.min(Math.max(1, r.maxGuests || 1), f.guests + 1))}>+</button>
                </span>
              </div>
              {d.events.length > 1 && (
                <div className="checks">
                  <span className="eyebrow">Attending</span>
                  {d.events.map((e) => (
                    <label key={e.id}>
                      <input type="checkbox" checked={f.events.includes(e.name)} onChange={(ev) => set("events", ev.target.checked ? [...f.events, e.name] : f.events.filter((x) => x !== e.name))} /> <span>{e.name}</span>
                    </label>
                  ))}
                </div>
              )}
              {r.askDietary && <label className="rsvp-field"><span>Dietary requirements</span><input className="field" placeholder="e.g. vegan" value={f.dietary} onChange={(e) => set("dietary", e.target.value)} maxLength={200} /></label>}
              {r.customQuestion && <label className="rsvp-field"><span>{r.customQuestion}</span><input className="field" placeholder="Your answer" value={f.answer} onChange={(e) => set("answer", e.target.value)} maxLength={300} /></label>}
            </>
          )}
          <label className="rsvp-field"><span>A note (optional)</span><textarea className="field" placeholder="Anything to add?" rows={2} value={f.note} onChange={(e) => set("note", e.target.value)} maxLength={500} /></label>
          <button className="pill pill-strong" onClick={submit} disabled={sending}>{sending ? "Sending…" : "Send RSVP"}</button>
          {status && <p className="tiny center" role="status">{status}</p>}
        </div>
      ))}
      {r.whatsapp?.replace(/[^\d]/g, "") && (
        <a className="pill pill-wa" target="_blank" rel="noreferrer"
          href={waLink(r.whatsapp, `Hi! This is ${f.name.trim() || "[your name]"}. ${f.attending === "no" ? "Sadly we can't make it to" : "We'd love to join you for"} ${displayTitle(d)}${f.attending === "yes" && f.guests > 1 ? ` (${f.guests} of us)` : ""}. 🎉`)}>
          <WaIcon /> RSVP on WhatsApp
        </a>
      )}
      {r.contacts.length > 0 && (
        <div className="contacts">
          {r.contacts.map((c, i) => <p key={i}>{c.name}: <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a></p>)}
        </div>
      )}
    </div>
  );
}

function Faq({ d }: { d: InviteData }) {
  return (
    <div className="faq">
      {d.faq.items.map((f) => (
        <details key={f.id}>
          <summary>{f.q}</summary>
          <p className="muted">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

function Closing({ d, tpl, index }: { d: InviteData; tpl: TemplateDef; index: number }) {
  return (
    <div className="closing">
      <InviteLogo d={d} tpl={tpl} where="closing" />
      <Divider data={d} tpl={tpl} index={index} />
      <p className="italic closing-text">{d.closing.text}</p>
      <p className="names-sm"><Words text={displayTitle(d)} /></p>
      {d.closing.hashtag && (
        <p className="eyebrow">
          {/* a long hashtag may wrap between its capitalised words */}
          {d.closing.hashtag.split(/(?<=[a-z0-9])(?=[A-Z])/).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>)}
        </p>
      )}
      {d.closing.instagram && (
        <a className="pill pill-ghost" target="_blank" rel="noreferrer" href={d.closing.instagram.startsWith("http") ? d.closing.instagram : `https://instagram.com/${d.closing.instagram.replace(/^@/, "")}`}>
          Follow along on Instagram
        </a>
      )}
    </div>
  );
}

const CalIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" /></svg>
);
const WaIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2l-.5-.3Z" /></svg>
);
const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M12 21s-7-6.3-7-12a7 7 0 1 1 14 0c0 5.7-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
);
const CameraIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
