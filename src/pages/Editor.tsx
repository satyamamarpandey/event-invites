import { Link, useParams } from "react-router-dom";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Renderer from "@/invite/Renderer";
import MusicPanel from "@/components/MusicPanel";
import WelcomePanel from "@/components/WelcomePanel";
import DevicePreview, { DEVICES, type Device } from "@/components/DevicePreview";
import WelcomeSplash, { hasWelcome } from "@/components/WelcomeSplash";
import PublishPanel from "@/components/PublishPanel";
import {
  BLESSING_SYMBOLS,
  setBlessingSymbol,
  displayTitle,
  EFFECTS,
  FONTS,
  getOccasion,
  LOCALES,
  SCRIPT_FONTS,
  SECTION_LABELS,
  uid,
  type Currency,
  type InviteData,
  type Palette,
} from "@shared/model";
import { makeShareImage, prepareWelcomeImage, uploadBlob, uploadPhoto, uploadWithProgress } from "@/lib/image";
import { api, signIn, useMe } from "@/lib/api";
import { fallbackTemplate, getTemplate, templatesFor } from "@/templates/registry";
import { applyLook } from "@/lib/templates";
import { LOGO_STYLES, logoParts, logoSvg, resolveLogoStyle, type LogoStyle } from "@shared/logo";
import { downloadLogoPng, downloadLogoSvg } from "@/lib/logo";
import type { TemplateDef } from "@/templates/types";
import { fieldCopy } from "@shared/fields";
import { sameText, sampleLeftovers } from "@shared/samples";
import { themeVars, logoFontOf, useGoogleFonts } from "@/invite/Renderer";
import TemplateThumb from "@/components/TemplateThumb";

type Props = {
  invite: { id: string; slug: string; template: string; paid: boolean; data: InviteData; updatedAt?: number; exportsPaid?: boolean };
  appUrl: string;
  defaultCurrency: Currency;
  driveConnected: boolean;
  driveFolderUrl: string | null;
};

const PALETTE_PRESETS: { name: string; palette: Palette }[] = [
  { name: "Maroon & gold", palette: { primary: "#6e1a26", accent: "#b48a3c", background: "#efe4d0", surface: "#fdf8ee", text: "#3b2a22", petal: "#c2304a" } },
  { name: "Sage & blush", palette: { primary: "#3f5a45", accent: "#c98c86", background: "#e9ece3", surface: "#fbfaf5", text: "#2f3a31", petal: "#e7a8a1" } },
  { name: "Ivory & ink", palette: { primary: "#1f1f1f", accent: "#a2865c", background: "#ecebe6", surface: "#fbfbf8", text: "#2b2b2b", petal: "#d8c3a5" } },
  { name: "Midnight & gold", palette: { primary: "#e7c873", accent: "#c9a24a", background: "#0b1020", surface: "#141b33", text: "#e9e6dc", petal: "#f3dc94" } },
  { name: "Marigold", palette: { primary: "#2f5d34", accent: "#e08a1e", background: "#f4ead2", surface: "#fffaf0", text: "#33322a", petal: "#f2a516" } },
  { name: "Royal pastels", palette: { primary: "#5b4a7a", accent: "#c6a15b", background: "#ece6f2", surface: "#fcfaff", text: "#3a3346", petal: "#d9a5c4" } },
  { name: "Dusty blue", palette: { primary: "#2e4a66", accent: "#9fb3c8", background: "#e6ebf0", surface: "#fafcfd", text: "#283442", petal: "#b9cde0" } },
  { name: "Terracotta", palette: { primary: "#8a3b25", accent: "#c98a4b", background: "#f1e3d6", surface: "#fffaf5", text: "#3d2a22", petal: "#d96f4f" } },
  { name: "Emerald", palette: { primary: "#0f4c3a", accent: "#c9a24a", background: "#e3ece6", surface: "#fbfcf8", text: "#1f2e28", petal: "#d4af37" } },
  { name: "Candy", palette: { primary: "#e0457b", accent: "#4ecdc4", background: "#fff1f6", surface: "#ffffff", text: "#3d2c3e", petal: "#ffb703" } },
  { name: "Noir", palette: { primary: "#f5f0e6", accent: "#d4af37", background: "#0a0a0a", surface: "#161616", text: "#e8e2d6", petal: "#d4af37" } },
  { name: "Lavender", palette: { primary: "#4b3f72", accent: "#9b8bc4", background: "#efeaf7", surface: "#fdfbff", text: "#352d4a", petal: "#c3b1e1" } },
];

const COMMON_TZ = ["Asia/Kolkata", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "Europe/London", "Europe/Dublin", "Europe/Paris", "Asia/Dubai", "Asia/Singapore", "Australia/Sydney", "Pacific/Auckland", "Asia/Kathmandu"];

function timezones(): string[] {
  try {
    const all = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone");
    if (all?.length) return Array.from(new Set([...COMMON_TZ, ...all]));
  } catch {}
  return COMMON_TZ;
}

const LOGO_FONTS = ["Playfair Display", "Bodoni Moda", "Cormorant Garamond", "Cinzel", "Italiana", "Marcellus"];

function LogoPicker({ data, tpl, up }: { data: InviteData; tpl: TemplateDef; up: (f: (d: InviteData) => void) => void }) {
  const current = resolveLogoStyle(data.logo?.style, tpl.look.logoStyle, data.occasion);
  const font = logoFontOf(data, tpl);
  const [busy, setBusy] = useState("");
  useGoogleFonts([font, ...LOGO_FONTS]);
  const parts = logoParts(data);
  const setLogo = (patch: Partial<NonNullable<InviteData["logo"]>>) => up((d) => void (d.logo = { style: "auto", showDate: true, ...(d.logo || {}), ...patch }));
  const file = `logo-${(parts.a + (parts.b ?? "")).toLowerCase()}`;
  const run = async (kind: string, f: () => Promise<void>) => {
    setBusy(kind);
    try { await f(); } finally { setBusy(""); }
  };
  const drawn = current === "text" ? "botanical" : current;
  return (
    <>
      <p className="hint">Made from your initials ({parts.b ? `${parts.a} & ${parts.b}` : parts.a}). It appears on the opening screen, the top of the invite, the closing, and as the icon of your link.</p>
      <div className="logo-grid" style={themeVars(data)}>
        {LOGO_STYLES.map((l) => (
          <button key={l.id} type="button" className={`logo-opt ${current === l.id ? "on" : ""}`} onClick={() => setLogo({ style: l.id as LogoStyle })} title={l.label}>
            <span className="logo-opt-art" dangerouslySetInnerHTML={{ __html: logoSvg({ ...parts, style: l.id, ink: "var(--c-primary)", accent: "var(--c-accent)", bg: "var(--c-surface)", heading: "var(--f-heading)", script: "var(--f-script)", font: `"${font}", serif`, uid: `pick-${l.id}` }) }} />
            <span className="logo-opt-label">{l.label}</span>
          </button>
        ))}
        <button type="button" className={`logo-opt logo-opt-text ${current === "text" ? "on" : ""}`} onClick={() => setLogo({ style: "text" })}>
          <span className="logo-opt-art"><span style={{ fontFamily: "var(--f-heading)", color: "var(--c-primary)", fontSize: 22 }}>{parts.b ? `${parts.a} & ${parts.b}` : parts.a}</span></span>
          <span className="logo-opt-label">Plain text</span>
        </button>
      </div>
      <div className="ed-row">
        <Text label="Initials" value={data.monogram} onChange={(v) => up((d) => void (d.monogram = v))} placeholder={parts.b ? `${parts.a} & ${parts.b}` : parts.a} />
        <label>
          Letter style
          <select className="field" value={font} onChange={(e) => setLogo({ font: e.target.value })}>
            {LOGO_FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
          </select>
        </label>
      </div>
      <label className="check">
        <input type="checkbox" checked={data.logo?.showDate !== false} onChange={(e) => setLogo({ showDate: e.target.checked })} /> Show the date under the logo
      </label>
      <div className="btn-row">
        <button type="button" className="btn btn-sm btn-ghost" disabled={!!busy} onClick={() => run("png", () => downloadLogoPng(data, drawn, font, file))}>{busy === "png" ? "Preparing…" : "Download PNG"}</button>
        <button type="button" className="btn btn-sm btn-ghost" disabled={!!busy} onClick={() => run("svg", () => downloadLogoSvg(data, drawn, font, file))}>{busy === "svg" ? "Preparing…" : "Download SVG"}</button>
      </div>
      <p className="hint">Use it on save-the-dates, welcome boards, cake toppers or Instagram.</p>
    </>
  );
}

function Group({ title, children, open = false, id }: { title: string; children: ReactNode; open?: boolean; id?: string }) {
  return (
    <details className="ed-group" id={id} open={open}>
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

/** Shown instead of a page's settings while the page is switched off; what was typed is kept. */
function PageFields({ on, onEnable, children }: { on: boolean; onEnable: () => void; children: ReactNode }) {
  if (on) return <>{children}</>;
  return (
    <p className="hint">
      This page is switched off, so guests do not see it. <button type="button" className="link-btn" onClick={onEnable}>Turn it on</button> to edit it.
    </p>
  );
}

/** Where the main name also appears as the host line, the two change together until the host line is edited. */
function renameHost(d: InviteData, previous: string) {
  if (d.nameMode !== "couple" && sameText(d.families.side1Text, previous)) d.families.side1Text = d.name1;
}

function move<T>(arr: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= arr.length) return arr;
  const out = arr.slice();
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

function EditorInner({ invite, appUrl, defaultCurrency, driveConnected, driveFolderUrl }: Props) {
  const [data, setData] = useState<InviteData>(invite.data);
  const [template, setTemplate] = useState(invite.template);
  const [slug, setSlug] = useState(invite.slug);
  const [paid, setPaid] = useState(invite.paid);
  const { me } = useMe();
  const [save, setSave] = useState<"saved" | "saving" | "dirty" | "error" | "stale">("saved");
  const [showPreview, setShowPreview] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [withOpener, setWithOpener] = useState(false);
  const [uploading, setUploading] = useState("");
  const [driveLost, setDriveLost] = useState(false);
  // a connection Google has since withdrawn counts as disconnected
  const driveOn = driveConnected && !driveLost;
  const first = useRef(true);
  const tzList = useMemo(timezones, []);

  const up = useCallback((fn: (d: InviteData) => void) => {
    setData((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);

  // Saves run one at a time and carry the version they were based on, so nothing newer is overwritten.
  const version = useRef(invite.updatedAt);
  const latest = useRef({ data, template });
  latest.current = { data, template };
  const stale = useRef(false);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  const persist = useCallback(() => {
    queue.current = queue.current.then(async () => {
      if (stale.current) return false;
      setSave("saving");
      const res = await fetch(`/api/invites/${invite.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...latest.current, version: version.current }),
        credentials: "include",
      }).catch(() => null);
      if (res?.status === 409) { stale.current = true; setSave("stale"); return false; }
      if (!res?.ok) { setSave("error"); return false; }
      const j = await res.json().catch(() => null);
      if (j?.invite?.updatedAt) version.current = j.invite.updatedAt;
      if (j?.invite?.slug) setSlug(j.invite.slug);
      setSave("saved");
      return true;
    });
    return queue.current;
  }, [invite.id]);

  // Autosave (debounced).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSave((s) => (s === "stale" ? s : "dirty"));
    const t = setTimeout(persist, 900);
    return () => clearTimeout(t);
  }, [data, template, persist]);

  // a save that failed (lost connection) is tried again without waiting for more typing
  useEffect(() => {
    if (save !== "error") return;
    const t = setTimeout(persist, 5000);
    window.addEventListener("online", persist);
    return () => { clearTimeout(t); window.removeEventListener("online", persist); };
  }, [save, persist]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (save !== "saved") e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  const changeSlug = async (s: string) => {
    try {
      const j = await api<{ invite: { slug: string; updatedAt?: number } }>(`/api/invites/${invite.id}`, { method: "PATCH", json: { slug: s } });
      if (j.invite.updatedAt) version.current = j.invite.updatedAt;
      setSlug(j.invite.slug);
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  };

  const tpl = getTemplate(template) ?? fallbackTemplate(data.occasion);
  const occ = getOccasion(data.occasion);
  const copy = fieldCopy(data.occasion);
  const [tightName, setTightName] = useState(false);
  const [guestPreview, setGuestPreview] = useState("");
  // the welcome screen played in the preview phone; the sample name never leaves this page
  const [welcomeTry, setWelcomeTry] = useState<{ name: string; journey: boolean; n: number } | null>(null);
  const [previewAuto, setPreviewAuto] = useState(false);
  const [device, setDevice] = useState<Device>("mobile");
  const pageOn = (key: InviteData["sections"][number]["key"]) => data.sections.some((s) => s.key === key && s.enabled);
  const enablePage = (key: InviteData["sections"][number]["key"]) => () => up((d) => void d.sections.forEach((s) => s.key === key && (s.enabled = true)));
  const familyExtras = copy.familyExtras || !!(data.families.elders || data.families.kidsNote);
  const sameOccasion = templatesFor(data.occasion);

  const pickTemplate = (id: string) => {
    const t = getTemplate(id);
    if (!t || id === template) return;
    setTemplate(id);
    setData((d) => applyLook(d, t));
  };

  // Keep the WhatsApp/iMessage preview image in sync with the first photo.
  const firstPhoto = data.gallery.photos[0];
  useEffect(() => {
    if (!firstPhoto || firstPhoto === data.shareImageSource) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const blob = await makeShareImage(firstPhoto);
        const r = await uploadBlob(`/api/invites/${invite.id}/upload?kind=preview`, blob, "link-preview.jpg");
        if (!cancelled) up((d) => { d.shareImage = r.url; d.shareImageSource = firstPhoto; });
      } catch (e) {
        console.warn("preview image", e);
      }
    }, 1200);
    return () => { cancelled = true; clearTimeout(t); };
  }, [firstPhoto, data.shareImageSource, invite.id, up]);

  // Google takes the page away, so the latest edits are saved first and the customer comes back to the same place
  const goToGoogle = async (section: string) => {
    if (!(await persist())) return alert("We couldn't save your latest changes. Please check your connection and try again.");
    signIn(`/edit/${invite.id}?section=${section}`, true);
  };

  const needDrive = (e: unknown, section = "photos") => {
    const expired = (e as { code?: string }).code === "DRIVE_NOT_CONNECTED";
    if (expired) setDriveLost(true);
    if (expired || !driveOn) {
      if (confirm("Photos and music are saved in your own Google Drive. Connect Google Drive now? (Your changes are saved.)")) goToGoogle(section);
      return true;
    }
    return false;
  };

  const setPalette = (p: Palette) => up((d) => void (d.palette = { ...p }));

  const uploadGallery = async (files: FileList | null) => {
    if (!files) return;
    if (!driveOn && needDrive({})) return;
    const list = Array.from(files).slice(0, 30 - data.gallery.photos.length);
    for (let i = 0; i < list.length; i++) {
      setUploading(`Uploading ${i + 1} of ${list.length}…`);
      try {
        const r = await uploadPhoto(`/api/invites/${invite.id}/upload?kind=gallery`, list[i]);
        up((d) => void d.gallery.photos.push(r.url));
      } catch (e) {
        if (!needDrive(e)) alert((e as Error).message);
        break;
      }
    }
    setUploading("");
  };

  const connectDrive = () => { goToGoogle("music"); };
  // returning from Google opens the section the customer left
  const section = new URLSearchParams(location.search).get("section");
  useEffect(() => { if (section) document.getElementById(`group-${section}`)?.scrollIntoView({ block: "start" }); }, [section]);
  const uploadSong = async (file: File, onProgress: (p: number) => void) => {
    try {
      return (await uploadWithProgress(`/api/invites/${invite.id}/upload?kind=music`, file, file.name, onProgress)).url;
    } catch (e) {
      needDrive(e, "music");
      throw e;
    }
  };

  const uploadWelcome = async (file: File, logo: boolean, onProgress: (p: number) => void) => {
    if (!driveOn && needDrive({}, "welcome")) throw new Error("Connect Google Drive to upload.");
    const { blob, name } = await prepareWelcomeImage(file, logo);
    try {
      return (await uploadWithProgress(`/api/invites/${invite.id}/upload?kind=welcome`, blob, name, onProgress)).url;
    } catch (e) {
      needDrive(e, "welcome");
      throw e;
    }
  };
  const previewWelcome = (name: string, journey: boolean) => {
    setShowPreview(true);
    setPreviewAuto(false);
    setWithOpener(journey);
    if (journey) setGuestPreview(name);
    setPreviewKey((k) => k + 1);
    setWelcomeTry({ name, journey, n: Date.now() });
  };
  const welcomeDone = () => {
    const journey = welcomeTry?.journey;
    setWelcomeTry(null);
    if (journey) setPreviewAuto(true);
  };

  // one invitation, drawn into whichever device the host is previewing
  const screen = (
    <>
      <Renderer key={previewKey} data={data} template={tpl} mode="preview" slug={slug} guestName={guestPreview} showOpener={withOpener} autoOpen={previewAuto} hideOpenerGuest={previewAuto && hasWelcome(data)} onTightFit={setTightName} />
      {welcomeTry && hasWelcome(data) && <WelcomeSplash key={welcomeTry.n} data={data} template={tpl} name={welcomeTry.name} hold={!welcomeTry.journey} onDone={welcomeDone} />}
    </>
  );

  const saveLabel = { saved: "All changes saved", saving: "Saving…", dirty: "Unsaved changes", error: "Couldn't save. Trying again…", stale: "Changed somewhere else" }[save];

  return (
    <div className={`editor ed ${showPreview ? "show-preview" : ""}`}>
      <aside className="ed-panel">
        <div className="ed-top">
          <Link to="/dashboard">← My invites</Link>
          <span className="save-state">{saveLabel}</span>
          <a className="btn btn-sm btn-ghost" href={`/i/${slug}`} target="_blank" rel="noreferrer">{paid ? "View" : "Preview"}</a>
        </div>
        <p className="cf-editor-help">
          Need help?{" "}
          <Link to={`/custom-design?template=${invite.template}&from=${invite.id}`} onClick={(e) => { if (!confirm("Share a copy of this invitation with our team along with your request? Your draft stays exactly as it is.")) e.preventDefault(); }}>
            Let our team personalize it for you.
          </Link>
        </p>
        {save === "stale" && (
          <div className="drive-banner" role="alert">
            <p className="tiny">This invitation was changed in another tab or device. Reload to continue with the latest version.</p>
            <button type="button" className="btn btn-sm" onClick={() => location.reload()}>Reload</button>
          </div>
        )}
        <div className="ed-body">
          <Group title="Share & publish" open>
            <PublishPanel
              inviteId={invite.id}
              slug={slug}
              paid={paid}
              exportsPaid={!!invite.exportsPaid}
              chargeExports={!!me?.exportsPaid}
              siteUrl={appUrl}
              defaultCurrency={defaultCurrency}
              couple={displayTitle(data)}
              photoHint={copy.photoHint}
              shareNoun={copy.shareNoun}
              leftovers={sampleLeftovers(data)}
              events={data.events.map((e) => ({ id: e.id, name: e.name }))}
              onPaid={() => setPaid(true)}
              onSlugChange={changeSlug}
            />
          </Group>

          {!driveOn && (
            <div className="drive-banner">
              <div>
                <strong>Photos are saved to your Google Drive</strong>
                <p className="tiny muted">Connect once. Your pictures, music and guests&apos; album uploads go to a private folder you own. We can only see files this app creates.</p>
              </div>
              <button className="btn btn-sm" onClick={() => goToGoogle("photos")}>Connect Drive</button>
            </div>
          )}
          {driveOn && driveFolderUrl && (
            <p className="hint">📁 Your photos live in <a href={driveFolderUrl} target="_blank" rel="noreferrer">this Google Drive folder</a>. Delete, edit or download them there any time.</p>
          )}

          <Group title={`Template · ${tpl.name}`}>
            <div className="tpl-pick">
              {sameOccasion.map((t) => (
                <button key={t.id} className={t.id === template ? "on" : ""} onClick={() => pickTemplate(t.id)} title={t.description}>
                  <TemplateThumb t={t} />
                  <span>{t.name}</span>
                </button>
              ))}
            </div>
            <p className="hint">Switching resets colours and fonts to the template&apos;s defaults. Your text, events and photos stay.</p>
          </Group>

          <Group title={copy.editorHeading}>
            {data.nameMode === "couple" ? (
              <div className="ed-row" style={{ gridTemplateColumns: "1fr 70px 1fr" }}>
                <Text label={occ.nameLabels[0]} value={data.name1} placeholder={copy.namePlaceholder} onChange={(v) => up((d) => void (d.name1 = v))} />
                <Text label="Joiner" value={data.joiner} onChange={(v) => up((d) => void (d.joiner = v))} placeholder="and" />
                <Text label={occ.nameLabels[1] || "Partner 2"} value={data.name2} onChange={(v) => up((d) => void (d.name2 = v))} />
              </div>
            ) : (
              <Text label={copy.name1} value={data.name1} placeholder={copy.namePlaceholder} onChange={(v) => up((d) => { const was = d.name1; d.name1 = v; renameHost(d, was); })} />
            )}
            {!data.name1.trim() && <p className="hint" role="alert">{copy.nameRequired}</p>}
            {tightName && <p className="hint" role="status">This name is long, so it is shown smaller to fit. Check the preview.</p>}

            <div className="ed-row">
              <Text label={copy.date} type="date" value={data.date} onChange={(v) => up((d) => void (d.date = v))} />
              <div className="ed-row">
                <Text label={copy.startTime} type="time" value={data.time} onChange={(v) => up((d) => void (d.time = v))} />
                <Text label={copy.endTime} type="time" value={data.endTime} onChange={(v) => up((d) => void (d.endTime = v))} />
              </div>
            </div>
            <label>
              {copy.timezone}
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
            <Text label={copy.venue} value={data.venueName} onChange={(v) => up((d) => void (d.venueName = v))} />
            <Text label={copy.venueAddress} area value={data.venueAddress} onChange={(v) => up((d) => void (d.venueAddress = v))} />
          </Group>

          <Group title="Your logo (initials monogram)">
            <LogoPicker data={data} tpl={tpl} up={up} />
          </Group>

          <Group title="Welcome Screen" id="group-welcome" open={section === "welcome"}>
            <WelcomePanel data={data} tpl={tpl} driveConnected={driveOn} onConnect={() => goToGoogle("welcome")} onUpload={uploadWelcome} onChange={(w) => up((d) => void (d.welcome = w))} onPreview={previewWelcome} />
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
            <label>
              Script font (taglines)
              <select value={data.scriptFont} onChange={(e) => up((d) => void (d.scriptFont = e.target.value))}>
                {SCRIPT_FONTS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
            <div className="ed-row">
              <label>
                Opening animation
                <select value={data.opener} onChange={(e) => up((d) => void (d.opener = e.target.value as InviteData["opener"]))}>
                  <option value="scroll">Scroll unrolls</option>
                  <option value="envelope">Envelope opens</option>
                  <option value="book">Book cover opens</option>
                  <option value="doors">Palace doors open</option>
                  <option value="curtain">Curtains part</option>
                  <option value="box">Gift box unwraps</option>
                  <option value="fade">Monogram fade</option>
                  <option value="none">None</option>
                </select>
              </label>
              <label>
                Effect
                <select value={data.effect} onChange={(e) => up((d) => void (d.effect = e.target.value as InviteData["effect"]))}>
                  {EFFECTS.map((x) => <option key={x.value} value={x.value}>{x.label}</option>)}
                </select>
              </label>
            </div>
            <label className="check">
              <input type="checkbox" checked={data.effectAlways} onChange={(e) => up((d) => void (d.effectAlways = e.target.checked))} /> Keep the effect gently going while guests scroll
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

          <Group title="Blessing & headlines">
            <label>
              Symbol
              <select value={data.blessing.symbol} onChange={(e) => up((d) => setBlessingSymbol(d, e.target.value))}>
                {BLESSING_SYMBOLS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
              </select>
            </label>
            {pageOn("blessing") && (<>
              <Text label="Blessing" value={data.blessing.text} onChange={(v) => up((d) => void (d.blessing.text = v))} />
              <Text label="Blessing subtext" value={data.blessing.subtext} onChange={(v) => up((d) => void (d.blessing.subtext = v))} />
            </>)}
            <Text label={copy.eyebrow} value={data.hero.eyebrow} onChange={(v) => up((d) => void (d.hero.eyebrow = v))} />
            <Text label={copy.tagline} value={data.hero.tagline} onChange={(v) => up((d) => void (d.hero.tagline = v))} />
            <Text label={copy.subtitle} value={data.hero.subtitle} onChange={(v) => up((d) => void (d.hero.subtitle = v))} />
            <label className="check">
              <input type="checkbox" checked={!!data.hero.scratchReveal} onChange={(e) => up((d) => void (d.hero.scratchReveal = e.target.checked))} /> Scratch-to-reveal the date
            </label>
            <Text label="Greeting on personal guest links" value={data.hero.greeting ?? ""} placeholder="Dear (or Respected, Hello…)" onChange={(v) => up((d) => void (d.hero.greeting = v))} />
            <label className="check">
              <input type="checkbox" checked={!!data.hero.typeNames} onChange={(e) => up((d) => void (d.hero.typeNames = e.target.checked))} /> Type the names in, letter by letter
            </label>
          </Group>

          <Group title={copy.hostsHeading}>
            <PageFields on={pageOn("families")} onEnable={enablePage("families")}>
            <Text label="Introduction" area value={data.families.intro} onChange={(v) => up((d) => void (d.families.intro = v))} />
            <div className="ed-row">
              <Text label="Side 1 title" value={data.families.side1Title} onChange={(v) => up((d) => void (d.families.side1Title = v))} />
              <Text label="Side 2 title" value={data.families.side2Title} onChange={(v) => up((d) => void (d.families.side2Title = v))} />
            </div>
            <div className="ed-row">
              <Text label="Side 1 names" area value={data.families.side1Text} onChange={(v) => up((d) => void (d.families.side1Text = v))} />
              <Text label="Side 2 names" area value={data.families.side2Text} onChange={(v) => up((d) => void (d.families.side2Text = v))} />
            </div>
            {familyExtras && (<>
            <div className="ed-row">
              <Text label="Elders heading" value={data.families.eldersTitle ?? ""} placeholder={copy.eldersPlaceholder} onChange={(v) => up((d) => void (d.families.eldersTitle = v))} />
            </div>
            <Text label="Blessings of elders / grandparents (one per line)" area value={data.families.elders ?? ""} onChange={(v) => up((d) => void (d.families.elders = v))} />
            <div className="ed-row">
              <Text label="A note from the little ones" value={data.families.kidsNote ?? ""} placeholder={copy.kidsNotePlaceholder} onChange={(v) => up((d) => void (d.families.kidsNote = v))} />
              <Text label="From (kids' names)" value={data.families.kidsFrom ?? ""} onChange={(v) => up((d) => void (d.families.kidsFrom = v))} />
            </div>
            </>)}
            </PageFields>
          </Group>

          <Group title="Story / journey">
            <PageFields on={pageOn("story")} onEnable={enablePage("story")}>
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
            </PageFields>
          </Group>

          <Group title="Schedule & dress codes">
            <label className="lbl">
              Layout
              <select className="field" value={data.eventsLayout ?? "swipe"} onChange={(e) => up((d) => void (d.eventsLayout = e.target.value as "list" | "swipe"))}>
                <option value="swipe">Swipeable cards</option>
                <option value="list">One below another</option>
              </select>
            </label>
            {data.events.map((ev, i) => (
              <div className="ed-sub" key={ev.id}>
                <div className="ed-sub-head">
                  {ev.name || `Event ${i + 1}`}
                  <span>
                    <button className="icon-btn" disabled={i === 0} onClick={() => up((d) => void (d.events = move(d.events, i, -1)))}>↑</button>{" "}
                    <button className="icon-btn" onClick={() => confirm(`Remove ${ev.name || "this event"}?`) && up((d) => void d.events.splice(i, 1))}>✕</button>
                  </span>
                </div>
                <Text label="Name" value={ev.name} onChange={(v) => up((d) => void (d.events[i].name = v))} placeholder={copy.eventPlaceholder} />
                <div className="ed-row">
                  <Text label="Date" type="date" value={ev.date} onChange={(v) => up((d) => void (d.events[i].date = v))} />
                  <Text label="Time" type="time" value={ev.time} onChange={(v) => up((d) => void (d.events[i].time = v))} />
                </div>
                <Text label="Where" value={ev.venue} onChange={(v) => up((d) => void (d.events[i].venue = v))} />
                <Text label="Address (if different from the main venue)" area value={ev.address ?? ""} placeholder="Leave blank if it's at the main venue" onChange={(v) => up((d) => void (d.events[i].address = v))} />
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

          <Group title="Photos" id="group-photos" open={section === "photos"}>
            <p className="hint"><b>The first photo is your link preview</b> on WhatsApp, iMessage, Instagram and Facebook. Use the arrows to choose which photo comes first.</p>
            {pageOn("gallery") && <Text label="Subtitle" value={data.gallery.subtitle} onChange={(v) => up((d) => void (d.gallery.subtitle = v))} />}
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
            {driveOn ? (
              <label className="btn btn-sm btn-ghost" style={{ flexDirection: "row" }}>
                + Add photos
                <input type="file" accept="image/*" multiple hidden onChange={(e) => uploadGallery(e.target.files)} />
              </label>
            ) : (
              <p className="hint">Photos are stored in your own Google Drive. <button type="button" className="link-btn" onClick={() => goToGoogle("photos")}>Connect Google Drive</button> to add them.</p>
            )}
            {uploading && <p className="hint">{uploading}</p>}
          </Group>

          <Group title="Music & Sound" id="group-music" open={section === "music"}>
            <MusicPanel music={data.music} driveConnected={driveOn} onConnect={connectDrive} onUpload={uploadSong} onChange={(m) => up((d) => void (d.music = m))} />
          </Group>

          <Group title="Wishes & photo album">
            <PageFields on={pageOn("wishes")} onEnable={enablePage("wishes")}>
            <Text label="Wishes subtitle" value={data.wishes.subtitle} onChange={(v) => up((d) => void (d.wishes.subtitle = v))} />
            <Text label="WhatsApp number for wishes (with country code)" type="tel" value={data.wishes.whatsappNumber} onChange={(v) => up((d) => void (d.wishes.whatsappNumber = v))} placeholder="+91 98765 43210" />
            <p className="hint">Optional. Adds a &ldquo;Send on WhatsApp&rdquo; button with the guest&apos;s message filled in.</p>
            </PageFields>
            {pageOn("album") && <Text label="Album subtitle" area value={data.album.subtitle} onChange={(v) => up((d) => void (d.album.subtitle = v))} />}
          </Group>

          <Group title="Venue page">
            <PageFields on={pageOn("venue")} onEnable={enablePage("venue")}>
            <Text label="Note" value={data.venue.note} onChange={(v) => up((d) => void (d.venue.note = v))} />
            <label className="check">
              <input type="checkbox" checked={data.venue.showMap} onChange={(e) => up((d) => void (d.venue.showMap = e.target.checked))} /> Show embedded map
            </label>
            </PageFields>
          </Group>

          <Group title="RSVP">
            <PageFields on={pageOn("rsvp")} onEnable={enablePage("rsvp")}>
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
                <Text label="Max people per RSVP (1 = invitee only)" type="number" value={String(data.rsvp.maxGuests)} onChange={(v) => up((d) => void (d.rsvp.maxGuests = Math.min(20, Math.max(1, Number(v) || 1))))} />
              </>
            )}
            </PageFields>
            <Text label="WhatsApp group / community invite link (optional)" value={data.whatsappGroup ?? ""} placeholder="https://chat.whatsapp.com/…" onChange={(v) => up((d) => void (d.whatsappGroup = v))} />
            {pageOn("rsvp") && (<>
            <Text label="WhatsApp number for RSVPs (optional, with country code)" value={data.rsvp.whatsapp ?? ""} placeholder="+91 98765 43210" onChange={(v) => up((d) => void (d.rsvp.whatsapp = v))} />
            <span className="lbl">Contacts</span>
            {data.rsvp.contacts.map((c, i) => (
              <div className="ed-row" key={i} style={{ gridTemplateColumns: "1fr 1fr auto" }}>
                <input type="text" value={c.name} placeholder="Name" onChange={(e) => up((d) => void (d.rsvp.contacts[i].name = e.target.value))} />
                <input type="tel" value={c.phone} placeholder="Phone" onChange={(e) => up((d) => void (d.rsvp.contacts[i].phone = e.target.value))} />
                <button className="icon-btn" onClick={() => up((d) => void d.rsvp.contacts.splice(i, 1))}>✕</button>
              </div>
            ))}
            <button className="btn btn-sm btn-ghost" onClick={() => up((d) => void d.rsvp.contacts.push({ name: "", phone: "" }))}>+ Add contact</button>
            </>)}
          </Group>

          <Group title="Guest FAQ">
            <PageFields on={pageOn("faq")} onEnable={enablePage("faq")}>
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
            </PageFields>
          </Group>

          <Group title="Closing">
            <PageFields on={pageOn("closing")} onEnable={enablePage("closing")}>
            <Text label="Closing line" area value={data.closing.text} onChange={(v) => up((d) => void (d.closing.text = v))} />
            <Text label="Hashtag" placeholder={copy.hashtagPlaceholder} value={data.closing.hashtag} onChange={(v) => up((d) => void (d.closing.hashtag = v))} />
            <Text label={copy.instagram} value={data.closing.instagram} onChange={(v) => up((d) => void (d.closing.instagram = v))} placeholder={copy.instagramPlaceholder} />
            </PageFields>
          </Group>
        </div>
      </aside>

      <section className="ed-preview">
        <div className="ed-preview-tools">
          <div className="device-switch" role="group" aria-label="Preview on">
            {DEVICES.map((x) => <button key={x.id} type="button" className={device === x.id ? "on" : ""} aria-pressed={device === x.id} onClick={() => setDevice(x.id)}>{x.label}</button>)}
          </div>
          <button
            className="btn btn-sm btn-ghost"
            onClick={() => {
              setWithOpener(true);
              setPreviewAuto(false);
              setWelcomeTry(null);
              setPreviewKey((k) => k + 1);
            }}
          >
            ▶ Replay opening
          </button>
          <input
            type="text"
            className="field ed-guest-preview"
            aria-label="Preview as guest"
            placeholder="Preview as guest: e.g. Satyam & Family"
            maxLength={80}
            value={guestPreview}
            onFocus={() => { setWithOpener(true); setPreviewKey((k) => k + 1); }}
            onChange={(e) => setGuestPreview(e.target.value)}
          />
          {welcomeTry && (
            <>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => previewWelcome(welcomeTry.name, welcomeTry.journey)}>↻ Replay welcome</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setWelcomeTry(null)}>Close welcome</button>
            </>
          )}
        </div>
        {device === "mobile" ? (
          <div className="phone">
            <div className="phone-screen">{screen}</div>
          </div>
        ) : (
          <DevicePreview device={device} onClose={() => setDevice("mobile")}>{screen}</DevicePreview>
        )}
      </section>

      <div className="mobile-switch">
        <button className="btn" onClick={() => setShowPreview((s) => !s)}>{showPreview ? "✎ Edit" : "👁 Preview"}</button>
      </div>
    </div>
  );
}

export default function Editor() {
  const { id } = useParams();
  const { me } = useMe();
  const [inv, setInv] = useState<{ invite: Props["invite"]; driveFolderUrl: string | null } | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!me) return;
    if (!me.user) return signIn(`/edit/${id}`);
    api<{ invite: Props["invite"]; driveFolderUrl: string | null }>(`/api/invites/${id}`).then(setInv).catch((e) => setError(e.message));
  }, [me, id]);
  if (error) return <div className="page center" style={{ paddingTop: 120 }}><p>{error}</p><Link to="/dashboard">Back to my invites</Link></div>;
  if (!inv || !me?.user) return <div className="page-loading" />;
  return <EditorInner invite={inv.invite} appUrl={me.siteUrl || location.origin} defaultCurrency={me.currency} driveConnected={me.user.driveConnected} driveFolderUrl={inv.driveFolderUrl} />;
}
