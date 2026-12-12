import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { InviteData, Section } from "@shared/model";
import { displayTitle, monogramOf } from "@shared/model";
import type { TemplateDef } from "@/templates/types";
import { dateParts, formatDate, formatDayMonth, formatTime, googleCalendarUrl, icsContent, outlookCalendarUrl, zonedToUtc, type CalEvent } from "@/lib/datetime";
import { uploadPhoto } from "@/lib/image";
import Effects from "./Effects";
import "./invite.css";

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
};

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
  const { data: raw, template: tpl, mode, slug, guestName, eventIds, initialWishes = [], initialPhotos = [], showOpener = true, banner } = props;
  const data = useMemo(() => (eventIds?.length ? { ...raw, events: raw.events.filter((e) => eventIds.includes(e.id)) } : raw), [raw, eventIds]);
  const thumb = mode === "thumb";
  useGoogleFonts([data.headingFont, data.bodyFont, data.scriptFont]);

  const [opened, setOpened] = useState(thumb || !showOpener || data.opener === "none");
  const [opening, setOpening] = useState(false);
  const [burst, setBurst] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!showOpener || data.opener === "none") {
      setOpened(true);
      if (!thumb) setBurst((b) => b || 1);
    }
  }, [showOpener, data.opener, thumb]);

  const open = () => {
    if (opening) return;
    setOpening(true);
    if (data.music.url && audioRef.current) audioRef.current.play().then(() => setPlaying(true)).catch(() => {});
    setTimeout(() => {
      setOpened(true);
      setBurst((b) => b + 1);
    }, data.opener === "fade" ? 450 : 1400);
  };

  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => {});
    else { a.pause(); setPlaying(false); }
  };

  const sections = data.sections.filter((s) => s.enabled && (!thumb || s.key === "hero"));
  const dark = isDark(data.palette.surface);
  const Decor = tpl.Decor;

  return (
    <div
      className={`invite ${tpl.className} hero-${tpl.heroVariant ?? "classic"} occ-${data.occasion} mode-${mode} ${dark ? "invite-dark" : ""} ${data.largeText ? "invite-large" : ""}`}
      style={themeVars(data)}
    >
      {!thumb && <div className="invite-page-decor" aria-hidden>{Decor?.({ slot: "page", index: 0, data })}</div>}
      {banner}
      {!thumb && data.music.url && (
        <>
          <audio ref={audioRef} src={data.music.url} loop preload="none" />
          {opened && (
            <button className={`music-btn ${playing ? "is-playing" : ""}`} onClick={toggleMusic} aria-label={playing ? "Pause music" : "Play music"}>
              <span className="eq"><i /><i /><i /></span>
            </button>
          )}
        </>
      )}

      {!opened && <Opener data={data} tpl={tpl} opening={opening} onOpen={open} guestName={guestName} />}
      {!thumb && <Effects kind={data.effect} palette={data.palette} burstKey={burst} ambient={data.effectAlways} />}

      <div className={`invite-stack ${opened ? "is-open" : "is-closed"}`}>
        {guestName && opened && (
          <p className="guest-greeting">
            Dear <strong>{guestName}</strong>, you are warmly invited
          </p>
        )}
        {sections.map((s, i) => (
          <SectionCard key={s.key} section={s} index={i} data={data} tpl={tpl} instant={thumb}>
            {renderSection(s, data, tpl, mode, slug, initialWishes, initialPhotos, i)}
          </SectionCard>
        ))}
        {!thumb && (
          <p className="invite-footer-credit">
            Made with love on <a href="/">Vowvite</a>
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
            <p className="eyebrow">{data.nameMode === "couple" ? `For ${displayTitle(data)}` : displayTitle(data)}</p>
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

function renderSection(s: Section, d: InviteData, tpl: TemplateDef, mode: RendererProps["mode"], slug: string | undefined, wishes: PublicWish[], photos: PublicPhoto[], i: number) {
  switch (s.key) {
    case "blessing": return <Blessing d={d} tpl={tpl} />;
    case "hero": return <Hero d={d} tpl={tpl} mode={mode} />;
    case "countdown": return <Countdown d={d} />;
    case "families": return <Families d={d} />;
    case "story": return <Story d={d} />;
    case "events": return <Events d={d} />;
    case "gallery": return <Gallery d={d} />;
    case "wishes": return <Wishes d={d} mode={mode} slug={slug} initial={wishes} />;
    case "album": return <Album d={d} mode={mode} slug={slug} initial={photos} />;
    case "venue": return <Venue d={d} />;
    case "rsvp": return <Rsvp d={d} mode={mode} slug={slug} />;
    case "faq": return <Faq d={d} />;
    case "closing": return <Closing d={d} tpl={tpl} index={i} />;
  }
}

/* ---------------- Opener ---------------- */

function Opener({ data, tpl, opening, onOpen, guestName }: { data: InviteData; tpl: TemplateDef; opening: boolean; onOpen: () => void; guestName?: string }) {
  const art = tpl.Decor?.({ slot: "opener", index: 0, data });
  const mono = art ?? <span className="monogram">{monogramOf(data)}</span>;
  const hint = { scroll: "Tap the scroll to open", envelope: "Tap to open the envelope", curtain: "Tap to raise the curtain", box: "Tap to unwrap", fade: "Tap to open", none: "" }[data.opener];
  return (
    <div className={`opener opener-${data.opener} ${opening ? "is-opening" : ""}`} onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen()}>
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
      {guestName && <p className="opener-guest">For {guestName}</p>}
      <p className="opener-hint">{hint}</p>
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
        <CalIcon /> {formatDate(d.date, d.locale)}
        {d.time ? ` · ${formatTime(d.time, d.locale, d.timeFormat)}` : ""}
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
  return (
    <div className="hero" style={photo ? ({ "--hero-photo": `url("${photo}")` } as CSSProperties) : undefined}>
      {photo && <div className="hero-photo" aria-hidden />}
      <div className="monogram monogram-lg">{monogramOf(d)}</div>
      {d.hero.eyebrow && <p className="eyebrow hero-eyebrow">{d.hero.eyebrow}</p>}
      {d.nameMode === "couple" ? (
        <h1 className="names">
          <span className="name name-1">{d.name1}</span>
          <span className="and">{d.joiner || "and"}</span>
          <span className="name name-2">{d.name2}</span>
        </h1>
      ) : (
        <h1 className={`names names-${d.nameMode}`}>
          <span className="name name-1">{d.name1}</span>
        </h1>
      )}
      {d.hero.tagline && <p className="tagline">{d.hero.tagline}</p>}
      {d.hero.subtitle && <p className="subtitle italic muted">{d.hero.subtitle}</p>}
      <div className="hero-date" aria-hidden>
        <span className="hd-weekday">{parts.weekday}</span>
        <span className="hd-day">{parts.day}</span>
        <span className="hd-month">{parts.month} {parts.year}</span>
      </div>
      {mode !== "thumb" && <CalendarButton d={d} />}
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

function Families({ d }: { d: InviteData }) {
  const f = d.families;
  const sides = [[f.side1Title, f.side1Text], [f.side2Title, f.side2Text]].filter(([t, x]) => t || x);
  return (
    <div className="families">
      {f.intro && <p className="italic">{f.intro}</p>}
      <div className={`families-grid cols-${sides.length}`}>
        {sides.map(([t, txt], i) => (
          <div key={i}>
            {t && <p className="eyebrow">{t}</p>}
            <p className="pre">{txt}</p>
          </div>
        ))}
      </div>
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

function Events({ d }: { d: InviteData }) {
  return (
    <div className="events">
      {d.events.map((e) => (
        <article key={e.id} className="event">
          <div className="event-date">
            <span className="event-day">{formatDayMonth(e.date, d.locale)}</span>
            <span className="tiny">{formatTime(e.time, d.locale, d.timeFormat)}</span>
          </div>
          <h3 className="h-item">{e.name}</h3>
          {e.description && <p className="italic muted">{e.description}</p>}
          {e.venue && <p className="event-venue">{e.venue}</p>}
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
            href={googleCalendarUrl({ title: `${e.name} · ${displayTitle(d)}`, date: e.date, time: e.time, endTime: "", timezone: d.timezone, location: [e.venue, d.venueName].filter(Boolean).join(", "), details: e.description })}>
            + Add to calendar
          </a>
        </article>
      ))}
    </div>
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
      {zoom !== null && (
        <div className="lightbox" onClick={() => setZoom(null)} role="dialog">
          <img src={photos[zoom]} alt="" />
          <button className="lb-btn lb-prev" onClick={(e) => { e.stopPropagation(); setZoom((z) => (z! - 1 + photos.length) % photos.length); }}>‹</button>
          <button className="lb-btn lb-next" onClick={(e) => { e.stopPropagation(); setZoom((z) => (z! + 1) % photos.length); }}>›</button>
        </div>
      )}
    </div>
  );
}

function Wishes({ d, mode, slug, initial }: { d: InviteData; mode: RendererProps["mode"]; slug?: string; initial: PublicWish[] }) {
  const sample = [
    { id: "s1", name: "Ananya", message: "Wishing you a lifetime of laughter, adventure and love!" },
    { id: "s2", name: "Rahul & Kavya", message: "So happy for you. Save us a spot on the dance floor!" },
  ];
  const [list, setList] = useState<PublicWish[]>(mode === "live" ? initial : initial.length ? initial : sample);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState("");
  const wa = d.wishes.whatsappNumber.replace(/[^\d]/g, "");
  const send = async () => {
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
  };
  return (
    <div className="wishes">
      {d.wishes.subtitle && <p className="center italic muted">{d.wishes.subtitle}</p>}
      <input className="field" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      <textarea className="field" placeholder="Write your message" value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={1000} />
      <div className="btn-row">
        <button className="pill" onClick={send}>➤ Send wishes</button>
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
      </div>
    </div>
  );
}

function Rsvp({ d, mode, slug }: { d: InviteData; mode: RendererProps["mode"]; slug?: string }) {
  const r = d.rsvp;
  const [f, setF] = useState({ name: "", contact: "", attending: "yes", guests: 1, events: [] as string[], dietary: "", answer: "", note: "" });
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }));
  const submit = async () => {
    if (!f.name.trim()) return setStatus("Please add your name");
    if (mode !== "live" || !slug) { setDone(true); return setStatus("Preview only: replies are collected once the invite is live"); }
    setStatus("Sending…");
    const res = await fetch(`/api/public/${slug}/rsvp`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, attending: f.attending === "yes" }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setStatus(j.error || "Could not send");
    setDone(true);
    setStatus("");
  };
  return (
    <div className="rsvp">
      {r.message && <p className="italic center">{r.message}</p>}
      {r.deadline && <p className="center tiny">Kindly respond by {formatDate(r.deadline, d.locale, "short")}</p>}
      {r.collectForm && (done ? (
        <div className="rsvp-done">
          <div className="rsvp-check">✓</div>
          <p className="h-item">Thank you{f.name ? `, ${f.name.split(" ")[0]}` : ""}!</p>
          <p className="muted">{f.attending === "yes" ? "We can't wait to celebrate with you." : "You'll be missed. Thank you for letting us know."}</p>
          {status && <p className="tiny">{status}</p>}
        </div>
      ) : (
        <div className="rsvp-form">
          <input className="field" placeholder="Your name / family name" value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
          <input className="field" placeholder="Phone or email" value={f.contact} onChange={(e) => set("contact", e.target.value)} maxLength={120} />
          <div className="seg">
            <button className={f.attending === "yes" ? "on" : ""} onClick={() => set("attending", "yes")}>Joyfully accept</button>
            <button className={f.attending === "no" ? "on" : ""} onClick={() => set("attending", "no")}>Regretfully decline</button>
          </div>
          {f.attending === "yes" && (
            <>
              <label className="row-label">
                Number of guests
                <select className="field small" value={f.guests} onChange={(e) => set("guests", Number(e.target.value))}>
                  {Array.from({ length: Math.max(1, r.maxGuests || 6) }).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </label>
              {d.events.length > 1 && (
                <div className="checks">
                  <span className="eyebrow">Attending</span>
                  {d.events.map((e) => (
                    <label key={e.id}>
                      <input type="checkbox" checked={f.events.includes(e.name)} onChange={(ev) => set("events", ev.target.checked ? [...f.events, e.name] : f.events.filter((x) => x !== e.name))} /> {e.name}
                    </label>
                  ))}
                </div>
              )}
              {r.askDietary && <input className="field" placeholder="Dietary needs (vegetarian, Jain, vegan, allergies…)" value={f.dietary} onChange={(e) => set("dietary", e.target.value)} maxLength={200} />}
              {r.customQuestion && <input className="field" placeholder={r.customQuestion} value={f.answer} onChange={(e) => set("answer", e.target.value)} maxLength={300} />}
            </>
          )}
          <textarea className="field" placeholder="A note (optional)" rows={2} value={f.note} onChange={(e) => set("note", e.target.value)} maxLength={500} />
          <button className="pill pill-strong" onClick={submit}>Send RSVP</button>
          {status && <p className="tiny center">{status}</p>}
        </div>
      ))}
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
      <Divider data={d} tpl={tpl} index={index} />
      <p className="italic closing-text">{d.closing.text}</p>
      <p className="names-sm">{displayTitle(d)}</p>
      {d.closing.hashtag && <p className="eyebrow">{d.closing.hashtag}</p>}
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
const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M12 21s-7-6.3-7-12a7 7 0 1 1 14 0c0 5.7-7 12-7 12z" /><circle cx="12" cy="9" r="2.5" /></svg>
);
const CameraIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
);
