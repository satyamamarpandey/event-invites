"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import InviteRenderer from "./InviteRenderer";
import PublishPanel from "./PublishPanel";
import {
  applyTemplateLook,
  BLESSING_SYMBOLS,
  coupleTitle,
  FONTS,
  LOCALES,
  PALETTE_PRESETS,
  SECTION_LABELS,
  TEMPLATES,
  uid,
  type InviteData,
  type Palette,
} from "@/lib/invite";
import { uploadImage } from "@/lib/image-client";
import type { Currency } from "@/lib/pricing";

type Props = {
  invite: { id: string; slug: string; template: string; paid: boolean; data: InviteData };
  appUrl: string;
  defaultCurrency: Currency;
};

const COMMON_TZ = ["Asia/Kolkata", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "Europe/London", "Europe/Dublin", "Europe/Paris", "Asia/Dubai", "Asia/Singapore", "Australia/Sydney", "Pacific/Auckland", "Asia/Kathmandu"];

function timezones(): string[] {
  try {
    const all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone");
    if (all?.length) return Array.from(new Set([...COMMON_TZ, ...all]));
  } catch {}
  return COMMON_TZ;
}

function Group({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="ed-group" open={open}>
      <summary>{title}</summary>
      <div className="ed-fields">{children}</div>
    </details>
  );
}

function Text({ label, value, onChange, placeholder, area = false, type = "text" }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; area?: boolean; type?: string }) {
  return (
    <label>
      {label}
      {area ? (
        <textarea value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const out = arr.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

export default function Editor({ invite, appUrl, defaultCurrency }: Props) {
  const [data, setData] = useState<InviteData>(invite.data);
  const [template, setTemplate] = useState(invite.template);
  const [slug, setSlug] = useState(invite.slug);
  const [paid, setPaid] = useState(invite.paid);
  const [save, setSave] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [showPreview, setShowPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [withOpener, setWithOpener] = useState(false);
  const [uploading, setUploading] = useState("");
  const first = useRef(true);
  const tzList = useMemo(timezones, []);

  const up = useCallback((fn: (d: InviteData) => void) => {
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  // Autosave (debounced).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSave("dirty");
    const t = setTimeout(async () => {
      setSave("saving");
      const res = await fetch(`/api/invites/${invite.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, template }),
      }).catch(() => null);
      setSave(res?.ok ? "saved" : "error");
    }, 900);
    return () => clearTimeout(t);
  }, [data, template, invite.id]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (save !== "saved") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  const changeSlug = async (s: string) => {
    const res = await fetch(`/api/invites/${invite.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug: s }) });
    const j = await res.json();
    if (!res.ok) return j.error || "Could not save";
    setSlug(j.invite.slug);
    return null;
  };

  const pickTemplate = (id: string) => {
    if (id === template) return;
    setTemplate(id);
    setData((d) => applyTemplateLook(d, id));
  };

  const setPalette = (p: Palette) => up((d) => void (d.palette = { ...p }));

  const uploadGallery = async (files: FileList | null) => {
    if (!files) return;
    const list = Array.from(files).slice(0, 30 - data.gallery.photos.length);
    for (let i = 0; i < list.length; i++) {
      setUploading(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const r = await uploadImage(`/api/invites/${invite.id}/upload`, list[i]);
        up((d) => void d.gallery.photos.push(r.url));
      } catch (e) {
        alert((e as Error).message);
        break;
      }
    }
    setUploading("");
  };

  const uploadMusic = async (files: FileList | null) => {
    const f = files?.[0];
    if (!f) return;
    if (f.size > 10 * 1024 * 1024) return alert("Please choose a song under 10 MB");
    setUploading("Uploading song…");
    const fd = new FormData();
    fd.append("file", f);
    const res = await fetch(`/api/invites/${invite.id}/upload`, { method: "POST", body: fd });
    const j = await res.json();
    setUploading("");
    if (!res.ok) return alert(j.error || "Upload failed");
    up((d) => void (d.music = { url: j.url, name: f.name }));
  };

  const saveLabel = { saved: "All changes saved", saving: "Saving…", dirty: "Unsaved changes", error: "Couldn't save, retrying on next change" }[save];

  return (
    <div className={`editor ed ${showPreview ? "show-preview" : ""}`}>
      <aside className="ed-panel">
        <div className="ed-top">
          <Link href="/dashboard">← My invites</Link>
          <span className="save-state">{saveLabel}</span>
          <a className="btn btn-sm btn-ghost" href={`/i/${slug}`} target="_blank" rel="noreferrer">View</a>
        </div>
        <div className="ed-body">
          <Group title="Share & publish" open>
            <PublishPanel
              inviteId={invite.id}
              slug={slug}
              paid={paid}
              appUrl={appUrl}
              defaultCurrency={defaultCurrency}
              couple={coupleTitle(data)}
              events={data.events.map((e) => ({ id: e.id, name: e.name }))}
              onPaid={() => setPaid(true)}
              onSlugChange={changeSlug}
            />
          </Group>

          <Group title="Template">
            <div className="tpl-pick">
              {TEMPLATES.map((t) => (
                <button key={t.id} className={t.id === template ? "on" : ""} style={{ background: t.base.palette.surface, color: t.base.palette.primary }} onClick={() => pickTemplate(t.id)}>
                  {t.name}
                </button>
              ))}
            </div>
            <p className="hint">Switching resets colours and fonts to the template&apos;s defaults. Your text, events and photos stay.</p>
          </Group>

          <Group title="Couple, date & venue">
            <div className="ed-row">
              <Text label="Partner 1" value={data.partner1} onChange={(v) => up((d) => void (d.partner1 = v))} />
              <Text label="Partner 2" value={data.partner2} onChange={(v) => up((d) => void (d.partner2 = v))} />
            </div>
            <Text label="Monogram" value={data.monogram} onChange={(v) => up((d) => void (d.monogram = v))} placeholder={`Leave blank for ${data.partner1.charAt(0)} & ${data.partner2.charAt(0)}`} />
            <div className="ed-row">
              <Text label="Wedding date" type="date" value={data.date} onChange={(v) => up((d) => void (d.date = v))} />
              <div className="ed-row">
                <Text label="Starts" type="time" value={data.time} onChange={(v) => up((d) => void (d.time = v))} />
                <Text label="Ends" type="time" value={data.endTime} onChange={(v) => up((d) => void (d.endTime = v))} />
              </div>
            </div>
            <label>
              Timezone of the wedding
              <select value={data.timezone} onChange={(e) => up((d) => void (d.timezone = e.target.value))}>
                {tzList.map((z) => (
                  <option key={z} value={z}>{z.replace(/_/g, " ")}</option>
                ))}
              </select>
            </label>
            <p className="hint">Guests abroad get calendar entries and the countdown at the right local time.</p>
            <div className="ed-row">
              <label>
                Date style
                <select value={data.locale} onChange={(e) => up((d) => void (d.locale = e.target.value))}>
                  {LOCALES.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
              </label>
              <label>
                Clock
                <select value={data.timeFormat} onChange={(e) => up((d) => void (d.timeFormat = e.target.value as "12h" | "24h"))}>
                  <option value="12h">12-hour (7:00 pm)</option>
                  <option value="24h">24-hour (19:00)</option>
                </select>
              </label>
            </div>
            <Text label="Venue name" value={data.venueName} onChange={(v) => up((d) => void (d.venueName = v))} />
            <Text label="Venue address" area value={data.venueAddress} onChange={(v) => up((d) => void (d.venueAddress = v))} />
          </Group>

          <Group title="Colours & style">
            <span className="lbl">Palettes</span>
            <div className="palette-presets">
              {PALETTE_PRESETS.map((p) => (
                <button key={p.name} onClick={() => setPalette(p.palette)} title={p.name}>
                  <span className="sw">
                    {[p.palette.primary, p.palette.accent, p.palette.surface, p.palette.petal].map((c, i) => (
                      <i key={i} style={{ background: c }} />
                    ))}
                  </span>
                  {p.name}
                </button>
              ))}
            </div>
            <span className="lbl">Your colours</span>
            <div className="colors">
              {(
                [
                  ["primary", "Headings"],
                  ["accent", "Accents"],
                  ["text", "Text"],
                  ["surface", "Cards"],
                  ["background", "Background"],
                  ["petal", "Petals"],
                ] as [keyof Palette, string][]
              ).map(([k, label]) => (
                <label key={k} className="color-in" style={{ flexDirection: "row" }}>
                  <input type="color" value={data.palette[k]} onChange={(e) => up((d) => void (d.palette[k] = e.target.value))} />
                  {label}
                </label>
              ))}
            </div>
            <div className="ed-row">
              <label>
                Heading font
                <select value={data.headingFont} onChange={(e) => up((d) => void (d.headingFont = e.target.value))}>
                  {FONTS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </label>
              <label>
                Body font
                <select value={data.bodyFont} onChange={(e) => up((d) => void (d.bodyFont = e.target.value))}>
                  {FONTS.map((f) => <option key={f}>{f}</option>)}
                </select>
              </label>
            </div>
            <div className="ed-row">
              <label>
                Ornaments
                <select value={data.ornament} onChange={(e) => up((d) => void (d.ornament = e.target.value as InviteData["ornament"]))}>
                  <option value="royal">Royal arches & mandala</option>
                  <option value="botanical">Leaf sprigs</option>
                  <option value="minimal">Fine gold frame</option>
                  <option value="celestial">Stars & moon</option>
                </select>
              </label>
              <label>
                Opening animation
                <select value={data.opener} onChange={(e) => up((d) => void (d.opener = e.target.value as InviteData["opener"]))}>
                  <option value="scroll">Scroll unrolls</option>
                  <option value="envelope">Envelope opens</option>
                  <option value="fade">Monogram fade</option>
                  <option value="none">None</option>
                </select>
              </label>
            </div>
            <label className="check">
              <input type="checkbox" checked={data.largeText} onChange={(e) => up((d) => void (d.largeText = e.target.checked))} /> Larger text (easier for elders to read)
            </label>
            <label className="check">
              <input type="checkbox" checked={data.petals} onChange={(e) => up((d) => void (d.petals = e.target.checked))} /> Falling petals when opened
            </label>
          </Group>

          <Group title="Pages: keep, remove, reorder">
            <p className="hint">Untick a page to remove it. Use the arrows to reorder. Rename any page title.</p>
            {data.sections.map((s, i) => (
              <div key={s.key} className={`sec-row ${s.enabled ? "" : "off"}`}>
                <input type="checkbox" checked={s.enabled} onChange={(e) => up((d) => void (d.sections[i].enabled = e.target.checked))} aria-label={`Show ${SECTION_LABELS[s.key]}`} />
                <div>
                  <div className="sec-name">{SECTION_LABELS[s.key]}</div>
                  {s.key !== "hero" && s.key !== "blessing" && s.key !== "closing" && (
                    <input type="text" value={s.title} placeholder="Page title" onChange={(e) => up((d) => void (d.sections[i].title = e.target.value))} />
                  )}
                </div>
                <button className="icon-btn" disabled={i === 0} onClick={() => up((d) => void (d.sections = move(d.sections, i, -1)))} aria-label="Move up">↑</button>
                <button className="icon-btn" disabled={i === data.sections.length - 1} onClick={() => up((d) => void (d.sections = move(d.sections, i, 1)))} aria-label="Move down">↓</button>
              </div>
            ))}
          </Group>

          <Group title="Blessing & headline">
            <label>
              Symbol
              <select value={data.blessing.symbol} onChange={(e) => up((d) => void (d.blessing.symbol = e.target.value))}>
                {BLESSING_SYMBOLS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
              </select>
            </label>
            <Text label="Blessing" value={data.blessing.text} onChange={(v) => up((d) => void (d.blessing.text = v))} />
            <Text label="Blessing subtext" value={data.blessing.subtext} onChange={(v) => up((d) => void (d.blessing.subtext = v))} />
            <Text label="Headline above names" value={data.hero.eyebrow} onChange={(v) => up((d) => void (d.hero.eyebrow = v))} />
            <Text label="Line below names" value={data.hero.tagline} onChange={(v) => up((d) => void (d.hero.tagline = v))} />
          </Group>

          <Group title="Families / hosts">
            <Text label="Introduction" area value={data.families.intro} onChange={(v) => up((d) => void (d.families.intro = v))} />
            <div className="ed-row">
              <Text label="Side 1 title" value={data.families.side1Title} onChange={(v) => up((d) => void (d.families.side1Title = v))} />
              <Text label="Side 2 title" value={data.families.side2Title} onChange={(v) => up((d) => void (d.families.side2Title = v))} />
            </div>
            <div className="ed-row">
              <Text label="Side 1 names" area value={data.families.side1Text} onChange={(v) => up((d) => void (d.families.side1Text = v))} />
              <Text label="Side 2 names" area value={data.families.side2Text} onChange={(v) => up((d) => void (d.families.side2Text = v))} />
            </div>
          </Group>

          <Group title="Our story">
            {data.story.items.map((it, i) => (
              <div className="ed-sub" key={it.id}>
                <div className="ed-sub-head">
                  Moment {i + 1}
                  <span>
                    <button className="icon-btn" onClick={() => up((d) => void (d.story.items = move(d.story.items, i, -1)))}>↑</button>{" "}
                    <button className="icon-btn" onClick={() => up((d) => void d.story.items.splice(i, 1))}>✕</button>
                  </span>
                </div>
                <div className="ed-row">
                  <Text label="When" value={it.when} onChange={(v) => up((d) => void (d.story.items[i].when = v))} />
                  <Text label="Title" value={it.title} onChange={(v) => up((d) => void (d.story.items[i].title = v))} />
                </div>
                <Text label="Text" area value={it.text} onChange={(v) => up((d) => void (d.story.items[i].text = v))} />
              </div>
            ))}
            <button className="btn btn-sm btn-ghost" onClick={() => up((d) => void d.story.items.push({ id: uid(), when: "", title: "", text: "" }))}>+ Add moment</button>
          </Group>

          <Group title="Celebrations & dress codes">
            {data.events.map((ev, i) => (
              <div className="ed-sub" key={ev.id}>
                <div className="ed-sub-head">
                  {ev.name || `Event ${i + 1}`}
                  <span>
                    <button className="icon-btn" disabled={i === 0} onClick={() => up((d) => void (d.events = move(d.events, i, -1)))}>↑</button>{" "}
                    <button className="icon-btn" onClick={() => confirm(`Remove ${ev.name || "this event"}?`) && up((d) => void d.events.splice(i, 1))}>✕</button>
                  </span>
                </div>
                <Text label="Name" value={ev.name} onChange={(v) => up((d) => void (d.events[i].name = v))} placeholder="Mehndi, Sangeet, Ceremony, Reception…" />
                <div className="ed-row">
                  <Text label="Date" type="date" value={ev.date} onChange={(v) => up((d) => void (d.events[i].date = v))} />
                  <Text label="Time" type="time" value={ev.time} onChange={(v) => up((d) => void (d.events[i].time = v))} />
                </div>
                <Text label="Where" value={ev.venue} onChange={(v) => up((d) => void (d.events[i].venue = v))} />
                <Text label="Description" area value={ev.description} onChange={(v) => up((d) => void (d.events[i].description = v))} />
                <Text label="Dress code / colour theme" value={ev.dressCode} onChange={(v) => up((d) => void (d.events[i].dressCode = v))} />
                <div className="swatch-edit">
                  <span className="hint">Colours:</span>
                  {ev.colors.map((c, ci) => (
                    <span key={ci} style={{ display: "inline-flex", alignItems: "center" }}>
                      <input type="color" value={c} onChange={(e) => up((d) => void (d.events[i].colors[ci] = e.target.value))} />
                      <button className="link-btn tiny" onClick={() => up((d) => void d.events[i].colors.splice(ci, 1))} aria-label="Remove colour">×</button>
                    </span>
                  ))}
                  {ev.colors.length < 5 && <button className="icon-btn" onClick={() => up((d) => void d.events[i].colors.push("#c9a24a"))}>+</button>}
                </div>
              </div>
            ))}
            <button
              className="btn btn-sm btn-ghost"
              onClick={() => up((d) => void d.events.push({ id: uid(), name: "", date: d.date, time: "18:00", venue: "", description: "", dressCode: "", colors: [d.palette.primary, d.palette.accent] }))}
            >
              + Add event
            </button>
          </Group>

          <Group title="Pre-wedding photos">
            <p className="hint"><b>The first photo is your link preview</b> on WhatsApp, iMessage, Instagram and Facebook. Use the arrows to choose which photo comes first.</p>
            <Text label="Subtitle" value={data.gallery.subtitle} onChange={(v) => up((d) => void (d.gallery.subtitle = v))} />
            <div className="thumbs">
              {data.gallery.photos.map((src, i) => (
                <figure key={src + i}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt="" />
                  {i === 0 && <span className="first">Share preview</span>}
                  <div className="tools">
                    <button className="icon-btn" disabled={i === 0} onClick={() => up((d) => void (d.gallery.photos = move(d.gallery.photos, i, -1)))}>←</button>
                    <button className="icon-btn" disabled={i === data.gallery.photos.length - 1} onClick={() => up((d) => void (d.gallery.photos = move(d.gallery.photos, i, 1)))}>→</button>
                    <button className="icon-btn" onClick={() => up((d) => void d.gallery.photos.splice(i, 1))}>✕</button>
                  </div>
                </figure>
              ))}
            </div>
            <label className="btn btn-sm btn-ghost" style={{ flexDirection: "row" }}>
              + Add photos
              <input type="file" accept="image/*" multiple hidden onChange={(e) => uploadGallery(e.target.files)} />
            </label>
            {uploading && <p className="hint">{uploading}</p>}
          </Group>

          <Group title="Music">
            {data.music.url ? (
              <div className="ed-sub">
                <audio controls src={data.music.url} style={{ width: "100%" }} />
                <div className="ed-sub-head">
                  <span className="hint">{data.music.name || "Your song"}</span>
                  <button className="btn btn-sm btn-danger" onClick={() => up((d) => void (d.music = { url: "", name: "" }))}>Remove</button>
                </div>
              </div>
            ) : (
              <label className="btn btn-sm btn-ghost" style={{ flexDirection: "row" }}>
                + Upload a song (MP3/M4A, under 10 MB)
                <input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,.mp3,.m4a" hidden onChange={(e) => uploadMusic(e.target.files)} />
              </label>
            )}
            <p className="hint">Music starts when a guest taps to open. Only upload music you have the rights to use.</p>
          </Group>

          <Group title="Wishes & photo album">
            <Text label="Wishes subtitle" value={data.wishes.subtitle} onChange={(v) => up((d) => void (d.wishes.subtitle = v))} />
            <Text label="WhatsApp number for wishes (with country code)" type="tel" value={data.wishes.whatsappNumber} onChange={(v) => up((d) => void (d.wishes.whatsappNumber = v))} placeholder="+91 98765 43210" />
            <p className="hint">Optional. Adds a &ldquo;Send on WhatsApp&rdquo; button with the guest&apos;s message filled in.</p>
            <Text label="Album subtitle" area value={data.album.subtitle} onChange={(v) => up((d) => void (d.album.subtitle = v))} />
          </Group>

          <Group title="Venue page">
            <Text label="Note" value={data.venue.note} onChange={(v) => up((d) => void (d.venue.note = v))} />
            <label className="check">
              <input type="checkbox" checked={data.venue.showMap} onChange={(e) => up((d) => void (d.venue.showMap = e.target.checked))} /> Show embedded map
            </label>
          </Group>

          <Group title="RSVP">
            <Text label="Message" area value={data.rsvp.message} onChange={(v) => up((d) => void (d.rsvp.message = v))} />
            <Text label="Reply by" type="date" value={data.rsvp.deadline} onChange={(v) => up((d) => void (d.rsvp.deadline = v))} />
            <label className="check">
              <input type="checkbox" checked={data.rsvp.collectForm} onChange={(e) => up((d) => void (d.rsvp.collectForm = e.target.checked))} /> Collect RSVPs with a form
            </label>
            {data.rsvp.collectForm && (
              <>
                <label className="check">
                  <input type="checkbox" checked={data.rsvp.askDietary} onChange={(e) => up((d) => void (d.rsvp.askDietary = e.target.checked))} /> Ask about dietary needs
                </label>
                <Text label="Your own question (optional)" value={data.rsvp.customQuestion} onChange={(v) => up((d) => void (d.rsvp.customQuestion = v))} />
                <Text label="Max guests per reply" type="number" value={String(data.rsvp.maxGuests)} onChange={(v) => up((d) => void (d.rsvp.maxGuests = Math.min(20, Math.max(1, Number(v) || 1))))} />
              </>
            )}
            <span className="lbl">Contacts</span>
            {data.rsvp.contacts.map((c, i) => (
              <div className="ed-row" key={i} style={{ gridTemplateColumns: "1fr 1fr auto" }}>
                <input type="text" value={c.name} placeholder="Name" onChange={(e) => up((d) => void (d.rsvp.contacts[i].name = e.target.value))} />
                <input type="tel" value={c.phone} placeholder="Phone" onChange={(e) => up((d) => void (d.rsvp.contacts[i].phone = e.target.value))} />
                <button className="icon-btn" onClick={() => up((d) => void d.rsvp.contacts.splice(i, 1))}>✕</button>
              </div>
            ))}
            <button className="btn btn-sm btn-ghost" onClick={() => up((d) => void d.rsvp.contacts.push({ name: "", phone: "" }))}>+ Add contact</button>
          </Group>

          <Group title="Guest FAQ">
            {data.faq.items.map((f, i) => (
              <div className="ed-sub" key={f.id}>
                <div className="ed-sub-head">
                  Question {i + 1}
                  <button className="icon-btn" onClick={() => up((d) => void d.faq.items.splice(i, 1))}>✕</button>
                </div>
                <Text label="Question" value={f.q} onChange={(v) => up((d) => void (d.faq.items[i].q = v))} />
                <Text label="Answer" area value={f.a} onChange={(v) => up((d) => void (d.faq.items[i].a = v))} />
              </div>
            ))}
            <button className="btn btn-sm btn-ghost" onClick={() => up((d) => void d.faq.items.push({ id: uid(), q: "", a: "" }))}>+ Add question</button>
          </Group>

          <Group title="Closing">
            <Text label="Closing line" area value={data.closing.text} onChange={(v) => up((d) => void (d.closing.text = v))} />
            <Text label="Hashtag" value={data.closing.hashtag} onChange={(v) => up((d) => void (d.closing.hashtag = v))} />
            <Text label="Wedding Instagram (handle or link)" value={data.closing.instagram} onChange={(v) => up((d) => void (d.closing.instagram = v))} placeholder="@aaravwedsmeera" />
          </Group>
        </div>
      </aside>

      <section className="ed-preview">
        <div className="ed-preview-tools">
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => {
              setWithOpener(true);
              setPreviewKey((k) => k + 1);
            }}
          >
            ▶ Replay opening
          </button>
        </div>
        <div className="phone">
          <div className="phone-screen">
            <InviteRenderer key={previewKey} data={data} mode="preview" slug={slug} showOpener={withOpener} />
          </div>
        </div>
      </section>

      <div className="mobile-switch">
        <button className="btn" onClick={() => setShowPreview((s) => !s)}>{showPreview ? "✎ Edit" : "👁 Preview"}</button>
      </div>
    </div>
  );
}
