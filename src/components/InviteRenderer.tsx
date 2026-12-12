"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { InviteData, Section } from "@/lib/invite";
import { coupleTitle, monogramOf } from "@/lib/invite";
import {
  formatDate,
  formatDayMonth,
  formatTime,
  googleCalendarUrl,
  icsContent,
  outlookCalendarUrl,
  zonedToUtc,
  type CalEvent,
} from "@/lib/datetime";
import { uploadImage } from "@/lib/image-client";
import { CardDecor, Divider } from "./Ornaments";

export type PublicWish = { id: string; name: string; message: string };
export type PublicPhoto = { id: string; url: string; uploaderName?: string | null };

type Props = {
  data: InviteData;
  /** live: real guests. preview: inside the editor. demo: template showcase. */
  mode: "live" | "preview" | "demo";
  slug?: string;
  guestName?: string;
  /** Personal guest links can show only some functions (e.g. bride's side only). */
  eventIds?: string[];
  initialWishes?: PublicWish[];
  initialPhotos?: PublicPhoto[];
  showOpener?: boolean;
  banner?: ReactNode;
};

export function fontHref(fonts: string[]) {
  const fams = Array.from(new Set(fonts.filter(Boolean)))
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:ital,wght@0,400;0,500;0,600;1,400`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${fams}&display=swap`;
}

function themeVars(d: InviteData): CSSProperties {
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
  } as CSSProperties;
}

export default function InviteRenderer({ data: rawData, mode, slug, guestName, eventIds, initialWishes = [], initialPhotos = [], showOpener = true, banner }: Props) {
  const data = useMemo(
    () => (eventIds?.length ? { ...rawData, events: rawData.events.filter((e) => eventIds.includes(e.id)) } : rawData),
    [rawData, eventIds],
  );
  const [opened, setOpened] = useState(!showOpener || data.opener === "none");
  const [opening, setOpening] = useState(false);
  const [petalsOn, setPetalsOn] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!showOpener || data.opener === "none") setOpened(true);
  }, [showOpener, data.opener]);

  const open = () => {
    if (opening) return;
    setOpening(true);
    if (data.music.url && audioRef.current) {
      audioRef.current.play().then(() => setPlaying(true)).catch(() => {});
    }
    setTimeout(() => {
      setOpened(true);
      if (data.petals) setPetalsOn(true);
    }, data.opener === "fade" ? 500 : 1300);
  };

  useEffect(() => {
    if (opened && data.petals && !showOpener) setPetalsOn(true);
  }, [opened, data.petals, showOpener]);

  useEffect(() => {
    if (!petalsOn) return;
    const t = setTimeout(() => setPetalsOn(false), 11000);
    return () => clearTimeout(t);
  }, [petalsOn]);

  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) a.play().then(() => setPlaying(true)).catch(() => {});
    else {
      a.pause();
      setPlaying(false);
    }
  };

  const sections = data.sections.filter((s) => s.enabled);
  const dark = isDark(data.palette.surface);

  return (
    <div className={`invite orn-${data.ornament} ${dark ? "invite-dark" : ""} ${data.largeText ? "invite-large" : ""}`} style={themeVars(data)}>
      {/* React 19 hoists this into <head> and de-duplicates it. */}
      <link rel="stylesheet" href={fontHref([data.headingFont, data.bodyFont])} precedence="default" />
      {banner}
      {data.music.url && (
        <>
          <audio ref={audioRef} src={data.music.url} loop preload="none" />
          {opened && (
            <button className="music-btn" onClick={toggleMusic} aria-label={playing ? "Pause music" : "Play music"}>
              {playing ? "❚❚" : "♪"}
            </button>
          )}
        </>
      )}

      {!opened && <Opener data={data} opening={opening} onOpen={open} guestName={guestName} />}

      {petalsOn && <Petals ornament={data.ornament} />}

      <div className={`invite-stack ${opened ? "is-open" : "is-closed"}`}>
        {guestName && opened && (
          <p className="guest-greeting">
            Dear <strong>{guestName}</strong>, you are warmly invited
          </p>
        )}
        {sections.map((s, i) => (
          <SectionCard key={s.key} section={s} index={i} data={data}>
            {renderSection(s, data, mode, slug, initialWishes, initialPhotos)}
          </SectionCard>
        ))}
        <p className="invite-footer-credit">
          Made with love · <a href="/">{process.env.NEXT_PUBLIC_APP_NAME || "Vowvite"}</a>
        </p>
      </div>
    </div>
  );
}

function isDark(hex: string) {
  const h = hex.replace("#", "");
  if (h.length < 6) return false;
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.45;
}

function SectionCard({ section, index, data, children }: { section: Section; index: number; data: InviteData; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setVisible(true), { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const wide = section.key === "gallery" || section.key === "events";
  return (
    <section ref={ref} className={`card card-${section.key} ${wide ? "card-wide" : ""} ${visible ? "in-view" : ""}`} id={`s-${section.key}`}>
      {!wide && <CardDecor ornament={data.ornament} variant={index} />}
      <div className="card-inner">
        {section.title && section.key !== "hero" && section.key !== "blessing" && (
          <header className="card-head">
            <p className="eyebrow">For {coupleTitle(data)}</p>
            <h2 className="h-section">{section.title}</h2>
          </header>
        )}
        {children}
      </div>
    </section>
  );
}

function renderSection(s: Section, d: InviteData, mode: Props["mode"], slug: string | undefined, wishes: PublicWish[], photos: PublicPhoto[]) {
  switch (s.key) {
    case "blessing":
      return <Blessing d={d} />;
    case "hero":
      return <Hero d={d} />;
    case "countdown":
      return <Countdown d={d} />;
    case "families":
      return <Families d={d} />;
    case "story":
      return <Story d={d} />;
    case "events":
      return <Events d={d} />;
    case "gallery":
      return <Gallery d={d} />;
    case "wishes":
      return <Wishes d={d} mode={mode} slug={slug} initial={wishes} />;
    case "album":
      return <Album d={d} mode={mode} slug={slug} initial={photos} />;
    case "venue":
      return <Venue d={d} />;
    case "rsvp":
      return <Rsvp d={d} mode={mode} slug={slug} />;
    case "faq":
      return <Faq d={d} />;
    case "closing":
      return <Closing d={d} />;
  }
}

/* ---------------- Opener ---------------- */

function Opener({ data, opening, onOpen, guestName }: { data: InviteData; opening: boolean; onOpen: () => void; guestName?: string }) {
  const mono = monogramOf(data);
  return (
    <div className={`opener opener-${data.opener} ${opening ? "is-opening" : ""}`} onClick={onOpen} role="button" tabIndex={0} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen()}>
      {data.opener === "scroll" && (
        <div className="scroll">
          <div className="scroll-rod" />
          <div className="scroll-paper">
            <span className="monogram">{mono}</span>
          </div>
          <div className="scroll-rod" />
        </div>
      )}
      {data.opener === "envelope" && (
        <div className="envelope">
          <div className="env-back" />
          <div className="env-letter">
            <span className="monogram">{mono}</span>
          </div>
          <div className="env-front" />
          <div className="env-flap" />
          <div className="env-seal">{(data.partner1?.[0] || "") + (data.partner2?.[0] || "")}</div>
        </div>
      )}
      {data.opener === "fade" && (
        <div className="fade-card">
          <span className="monogram">{mono}</span>
          <Divider />
        </div>
      )}
      {guestName && <p className="opener-guest">For {guestName}</p>}
      <p className="opener-hint">{data.opener === "envelope" ? "Tap to open the envelope" : data.opener === "scroll" ? "Tap the scroll to open" : "Tap to open"}</p>
    </div>
  );
}

function Petals({ ornament }: { ornament: InviteData["ornament"] }) {
  const items = useMemo(
    () =>
      Array.from({ length: 34 }).map((_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 4,
        dur: 5 + Math.random() * 4,
        size: 8 + Math.random() * 10,
        rot: Math.random() * 360,
        drift: (Math.random() - 0.5) * 120,
        alt: i % 3 === 0,
      })),
    [],
  );
  return (
    <div className="petals" aria-hidden>
      {items.map((p, i) => (
        <span
          key={i}
          className={`petal ${ornament === "celestial" ? "petal-star" : ""} ${p.alt ? "petal-alt" : ""}`}
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size * 1.4,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
              "--rot": `${p.rot}deg`,
              "--drift": `${p.drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

/* ---------------- Sections ---------------- */

function mainCalEvent(d: InviteData): CalEvent {
  return {
    title: `${coupleTitle(d)}'s Wedding`,
    date: d.date,
    time: d.time,
    endTime: d.endTime,
    timezone: d.timezone,
    location: [d.venueName, d.venueAddress].filter(Boolean).join(", "),
    details: `${d.hero.tagline ? d.hero.tagline + "\n" : ""}${typeof window !== "undefined" ? window.location.href : ""}`,
  };
}

function Blessing({ d }: { d: InviteData }) {
  return (
    <div className="blessing">
      {d.blessing.symbol && <div className="blessing-symbol">{d.blessing.symbol}</div>}
      {d.blessing.text && <p className="blessing-text">{d.blessing.text}</p>}
      <Divider />
      {d.blessing.subtext && <p className="muted italic">{d.blessing.subtext}</p>}
    </div>
  );
}

function Hero({ d }: { d: InviteData }) {
  const [menu, setMenu] = useState(false);
  const ev = mainCalEvent(d);
  const downloadIcs = () => {
    const blob = new Blob([icsContent(ev, `${d.partner1}-${d.partner2}-${d.date}`)], { type: "text/calendar;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "wedding.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  return (
    <div className="hero">
      <div className="monogram monogram-lg">{monogramOf(d)}</div>
      <p className="eyebrow">{d.hero.eyebrow}</p>
      <h1 className="names">
        <span>{d.partner1}</span>
        <span className="and">and</span>
        <span>{d.partner2}</span>
      </h1>
      {d.hero.tagline && <p className="italic muted">{d.hero.tagline}</p>}
      <div className="cal-wrap">
        <button className="pill" onClick={() => setMenu((m) => !m)}>
          <CalIcon /> {formatDate(d.date, d.locale)}
          {d.time ? ` · ${formatTime(d.time, d.locale, d.timeFormat)}` : ""}
        </button>
        <p className="tiny italic muted">Tap the date to add it to your calendar</p>
        {menu && (
          <div className="cal-menu">
            <a href={googleCalendarUrl(ev)} target="_blank" rel="noreferrer">Google Calendar</a>
            <button onClick={downloadIcs}>Apple / iPhone (.ics)</button>
            <a href={outlookCalendarUrl(ev)} target="_blank" rel="noreferrer">Outlook</a>
          </div>
        )}
      </div>
      <p className="hero-venue">{d.venueName}</p>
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
  const units = [
    ["Days", Math.floor(diff / 86400000)],
    ["Hours", Math.floor((diff / 3600000) % 24)],
    ["Minutes", Math.floor((diff / 60000) % 60)],
    ["Seconds", Math.floor((diff / 1000) % 60)],
  ] as const;
  if (diff === 0) return <p className="italic center">Today is the day!</p>;
  return (
    <div className="countdown">
      {units.map(([label, v]) => (
        <div key={label} className="cd-unit">
          <span className="cd-num">{String(v).padStart(2, "0")}</span>
          <span className="cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

function Families({ d }: { d: InviteData }) {
  const f = d.families;
  return (
    <div className="families">
      {f.intro && <p className="italic">{f.intro}</p>}
      <div className="families-grid">
        {[
          [f.side1Title, f.side1Text],
          [f.side2Title, f.side2Text],
        ].map(([t, txt], i) =>
          t || txt ? (
            <div key={i}>
              <p className="eyebrow">{t}</p>
              <p className="pre">{txt}</p>
            </div>
          ) : null,
        )}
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
              <span className="swatches">
                {e.colors.map((c, i) => (
                  <span key={i} className="swatch" style={{ background: c }} />
                ))}
              </span>
              <span>
                <span className="eyebrow">Colour theme</span>
                <br />
                <span className="italic">{e.dressCode}</span>
              </span>
            </div>
          )}
          <a
            className="tiny link"
            href={googleCalendarUrl({ title: `${e.name} · ${coupleTitle(d)}`, date: e.date, time: e.time, endTime: "", timezone: d.timezone, location: [e.venue, d.venueName].filter(Boolean).join(", "), details: e.description })}
            target="_blank"
            rel="noreferrer"
          >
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
  const photos = d.gallery.photos;
  const onScroll = () => {
    const el = ref.current;
    if (!el || !el.firstElementChild) return;
    const w = (el.firstElementChild as HTMLElement).offsetWidth + 14;
    setIdx(Math.round(el.scrollLeft / w));
  };
  const go = (n: number) => {
    const el = ref.current;
    if (!el || !el.firstElementChild) return;
    const w = (el.firstElementChild as HTMLElement).offsetWidth + 14;
    el.scrollTo({ left: Math.max(0, Math.min(photos.length - 1, n)) * w, behavior: "smooth" });
  };
  if (!photos.length)
    return <p className="center muted italic">Pre-wedding photos will appear here. The first photo is also the preview shown when the link is shared.</p>;
  return (
    <div className="gallery">
      <p className="center italic muted">{d.gallery.subtitle}</p>
      <div className="gallery-track" ref={ref} onScroll={onScroll}>
        {photos.map((src, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={src + i} src={src} alt={`Pre-wedding photo ${i + 1}`} loading={i < 2 ? "eager" : "lazy"} />
        ))}
      </div>
      {photos.length > 1 && (
        <div className="gallery-nav">
          <button className="circle" onClick={() => go(idx - 1)} disabled={idx === 0} aria-label="Previous">‹</button>
          <span className="dots">
            {photos.map((_, i) => (
              <span key={i} className={`dot ${i === idx ? "on" : ""}`} />
            ))}
          </span>
          <button className="circle" onClick={() => go(idx + 1)} disabled={idx >= photos.length - 1} aria-label="Next">›</button>
        </div>
      )}
    </div>
  );
}

function Wishes({ d, mode, slug, initial }: { d: InviteData; mode: Props["mode"]; slug?: string; initial: PublicWish[] }) {
  const [list, setList] = useState<PublicWish[]>(
    initial.length || mode === "live"
      ? initial
      : [
          { id: "1", name: "Ananya", message: "Wishing you both a lifetime of laughter, adventure and love. See you at the mandap!" },
          { id: "2", name: "Rahul & Kavya", message: "So happy for you two. Save us a spot on the dance floor!" },
        ],
  );
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [status, setStatus] = useState("");
  const wa = d.wishes.whatsappNumber.replace(/[^\d]/g, "");

  const send = async () => {
    if (!name.trim() || !msg.trim()) return setStatus("Please add your name and a message");
    if (mode !== "live" || !slug) {
      setList((l) => [{ id: String(Date.now()), name, message: msg }, ...l]);
      setName("");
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
      <textarea className="field" placeholder="Write a message for the couple" value={msg} onChange={(e) => setMsg(e.target.value)} rows={3} maxLength={1000} />
      <div className="btn-row">
        <button className="pill" onClick={send}>
          ➤ Send wishes
        </button>
        {wa && (
          <a className="pill pill-ghost" href={`https://wa.me/${wa}?text=${encodeURIComponent(`${msg || "Congratulations!"}${name ? `\n– ${name}` : ""}`)}`} target="_blank" rel="noreferrer">
            Send on WhatsApp
          </a>
        )}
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

function Album({ d, mode, slug, initial }: { d: InviteData; mode: Props["mode"]; slug?: string; initial: PublicPhoto[] }) {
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
      return setStatus("Preview only: photos are saved to the album once the invite is live");
    }
    let done = 0;
    for (const f of list) {
      setStatus(`Uploading ${done + 1} of ${list.length}…`);
      try {
        const r = await uploadImage(`/api/public/${slug}/album`, f, { name });
        setPhotos((p) => [{ id: r.id || r.url, url: r.url, uploaderName: name }, ...p]);
        done++;
      } catch (e) {
        setStatus((e as Error).message);
        return;
      }
    }
    setStatus(`✓ ${done} photo${done > 1 ? "s" : ""} added to the wedding album`);
  };

  return (
    <div className="album">
      <p className="center italic muted">{d.album.subtitle}</p>
      <input className="field" placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
      <div
        className={`dropzone ${drag ? "drag" : ""}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handle(e.dataTransfer.files);
        }}
      >
        <CameraIcon />
        <p>Tap to add photos of the couple</p>
        <p className="tiny italic">or drop them here</p>
        <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => handle(e.target.files)} />
      </div>
      {status && <p className="tiny center">{status}</p>}
      {photos.length > 0 && (
        <div className="album-grid">
          {photos.slice(0, 24).map((p) => (
            // eslint-disable-next-line @next/next/no-img-element
            <a key={p.id} href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt={p.uploaderName ? `Shared by ${p.uploaderName}` : "Guest photo"} loading="lazy" /></a>
          ))}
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
      {d.venue.showMap && q && (
        <iframe className="map" title="Map" loading="lazy" src={`https://maps.google.com/maps?q=${q}&output=embed`} referrerPolicy="no-referrer-when-downgrade" />
      )}
      <div className="btn-row">
        <a className="pill pill-strong" href={`https://www.google.com/maps/search/?api=1&query=${q}`} target="_blank" rel="noreferrer">
          <PinIcon /> Open in Google Maps
        </a>
        <a className="pill pill-ghost" href={`https://maps.apple.com/?q=${q}`} target="_blank" rel="noreferrer">
          Apple Maps
        </a>
      </div>
    </div>
  );
}

function Rsvp({ d, mode, slug }: { d: InviteData; mode: Props["mode"]; slug?: string }) {
  const r = d.rsvp;
  const [form, setForm] = useState({ name: "", contact: "", attending: "yes", guests: 1, events: [] as string[], dietary: "", answer: "", note: "" });
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name.trim()) return setStatus("Please add your name");
    if (mode !== "live" || !slug) {
      setDone(true);
      return setStatus("Preview only: responses are collected once the invite is live");
    }
    setStatus("Sending…");
    const res = await fetch(`/api/public/${slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, attending: form.attending === "yes" }),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setStatus(j.error || "Could not send");
    setDone(true);
    setStatus("");
  };

  return (
    <div className="rsvp">
      {r.message && <p className="italic center">{r.message}</p>}
      {r.deadline && <p className="center tiny">Kindly respond by {formatDate(r.deadline, d.locale, "short")}</p>}
      {r.collectForm &&
        (done ? (
          <div className="rsvp-done">
            <p className="h-item">Thank you{form.name ? `, ${form.name.split(" ")[0]}` : ""}!</p>
            <p className="muted">{form.attending === "yes" ? "We can't wait to celebrate with you." : "You'll be missed. Thank you for letting us know."}</p>
            {status && <p className="tiny">{status}</p>}
          </div>
        ) : (
          <div className="rsvp-form">
            <input className="field" placeholder="Your name / family name" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
            <input className="field" placeholder="Phone or email" value={form.contact} onChange={(e) => set("contact", e.target.value)} maxLength={120} />
            <div className="seg">
              <button className={form.attending === "yes" ? "on" : ""} onClick={() => set("attending", "yes")}>Joyfully accept</button>
              <button className={form.attending === "no" ? "on" : ""} onClick={() => set("attending", "no")}>Regretfully decline</button>
            </div>
            {form.attending === "yes" && (
              <>
                <label className="row-label">
                  Number of guests
                  <select className="field small" value={form.guests} onChange={(e) => set("guests", Number(e.target.value))}>
                    {Array.from({ length: Math.max(1, r.maxGuests || 6) }).map((_, i) => (
                      <option key={i} value={i + 1}>{i + 1}</option>
                    ))}
                  </select>
                </label>
                {d.events.length > 1 && (
                  <div className="checks">
                    <span className="eyebrow">Attending</span>
                    {d.events.map((e) => (
                      <label key={e.id}>
                        <input
                          type="checkbox"
                          checked={form.events.includes(e.name)}
                          onChange={(ev) => set("events", ev.target.checked ? [...form.events, e.name] : form.events.filter((x) => x !== e.name))}
                        />{" "}
                        {e.name}
                      </label>
                    ))}
                  </div>
                )}
                {r.askDietary && <input className="field" placeholder="Dietary needs (e.g. vegetarian, Jain, vegan, allergies)" value={form.dietary} onChange={(e) => set("dietary", e.target.value)} maxLength={200} />}
                {r.customQuestion && <input className="field" placeholder={r.customQuestion} value={form.answer} onChange={(e) => set("answer", e.target.value)} maxLength={300} />}
              </>
            )}
            <textarea className="field" placeholder="A note (optional)" rows={2} value={form.note} onChange={(e) => set("note", e.target.value)} maxLength={500} />
            <button className="pill pill-strong" onClick={submit}>Send RSVP</button>
            {status && <p className="tiny center">{status}</p>}
          </div>
        ))}
      {r.contacts.length > 0 && (
        <div className="contacts">
          {r.contacts.map((c, i) => (
            <p key={i}>
              {c.name}: <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`}>{c.phone}</a>
            </p>
          ))}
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

function Closing({ d }: { d: InviteData }) {
  return (
    <div className="closing">
      <Divider />
      <p className="italic closing-text">{d.closing.text}</p>
      <p className="names-sm">{coupleTitle(d)}</p>
      {d.closing.hashtag && <p className="eyebrow">{d.closing.hashtag}</p>}
      {d.closing.instagram && (
        <a className="pill pill-ghost" href={d.closing.instagram.startsWith("http") ? d.closing.instagram : `https://instagram.com/${d.closing.instagram.replace(/^@/, "")}`} target="_blank" rel="noreferrer">
          Follow our wedding on Instagram
        </a>
      )}
    </div>
  );
}

/* ---------------- Icons ---------------- */
const CalIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M3 10h18M8 3v4M16 3v4M12 13v5M9.5 15.5h5" />
  </svg>
);
const PinIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
    <path d="M12 21s-7-6.3-7-12a7 7 0 1 1 14 0c0 5.7-7 12-7 12z" />
    <circle cx="12" cy="9" r="2.5" />
  </svg>
);
const CameraIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </svg>
);
