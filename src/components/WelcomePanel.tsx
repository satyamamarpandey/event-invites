import { useRef, useState, type ReactNode } from "react";
import { InviteLogo } from "@/invite/Renderer";
import { WELCOME_IMAGE_TYPES } from "@/lib/image";
import type { TemplateDef } from "@/templates/types";
import { defaultWelcome, displayTitle, welcomeInitials, WELCOME_ANIMATIONS, WELCOME_DURATIONS, WELCOME_GREETINGS, WELCOME_SHAPES, WELCOME_SIZES, type InviteData, type WelcomeScreen } from "@shared/model";

type Artwork = WelcomeScreen["artwork"];
type Props = {
  data: InviteData;
  tpl: TemplateDef;
  driveConnected: boolean;
  onConnect: () => void;
  /** Uploads to the host's Drive and resolves with the picture's address. */
  onUpload: (file: File, logo: boolean, onProgress: (percent: number) => void) => Promise<string>;
  onChange: (welcome: WelcomeScreen) => void;
  /** Plays the welcome in the preview phone; journey: carry on into the opening and the invitation. */
  onPreview: (guestName: string, journey: boolean) => void;
};

const SHAPE_LABEL: Record<WelcomeScreen["shape"], string> = { circle: "Circle", rounded: "Rounded", arch: "Arch", original: "Original" };
const SIZE_LABEL: Record<WelcomeScreen["size"], string> = { small: "Small", medium: "Medium", large: "Large" };
const ANIMATION_LABEL: Record<WelcomeScreen["animation"], string> = { fade: "Elegant fade", zoom: "Gentle zoom", rise: "Soft upward reveal", none: "No animation" };
const MESSAGES = ["We can't wait to celebrate with you.", "Your presence will make our day even more special.", "Join us as we celebrate this beautiful milestone."];
const CUSTOM = "__custom";

export default function WelcomePanel({ data, tpl, driveConnected, onConnect, onUpload, onChange, onPreview }: Props) {
  const w = data.welcome ?? { ...defaultWelcome(), enabled: false };
  const set = (patch: Partial<WelcomeScreen>) => onChange({ ...w, ...patch });
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const [sample, setSample] = useState("Satyam Pandey");
  const [customGreeting, setCustomGreeting] = useState(!WELCOME_GREETINGS.includes(w.greeting));
  const file = useRef<HTMLInputElement>(null);
  const isImage = ["photo", "logo", "invitePhoto"].includes(w.artwork);
  const photos = data.gallery.photos;

  const choose = (artwork: Artwork) => {
    setProblem("");
    // a photo of the invitation is kept when switching between pictures; a logo keeps its own shape
    const keep = artwork === w.artwork ? w.imageUrl : artwork === "invitePhoto" ? (photos.includes(w.imageUrl) ? w.imageUrl : photos[0] ?? "") : "";
    set({ artwork, imageUrl: keep, shape: artwork === "logo" ? "original" : w.shape === "original" ? "circle" : w.shape, position: { x: 50, y: 50, zoom: 1 } });
    if ((artwork === "photo" || artwork === "logo") && !keep) window.setTimeout(() => file.current?.click(), 0);
  };
  const upload = async (f: File | undefined) => {
    if (!f) return;
    setProblem("");
    if (!WELCOME_IMAGE_TYPES.includes(f.type)) return setProblem("Please choose a PNG, JPG or WebP image.");
    setProgress(0);
    try {
      const url = await onUpload(f, w.artwork === "logo", setProgress);
      set({ imageUrl: url, position: { x: 50, y: 50, zoom: 1 } });
    } catch (e) {
      setProblem((e as Error).message || "Upload failed. Please try again.");
    } finally {
      setProgress(null);
      if (file.current) file.current.value = "";
    }
  };

  const cards: { id: Artwork; label: string; needsDrive?: boolean; thumb: ReactNode }[] = [
    { id: "photo", label: "Upload a photo", needsDrive: true, thumb: w.artwork === "photo" && w.imageUrl ? <img src={w.imageUrl} alt="" /> : <span className="wp-ico" aria-hidden>📷</span> },
    { id: "logo", label: "Upload a logo", needsDrive: true, thumb: w.artwork === "logo" && w.imageUrl ? <img src={w.imageUrl} alt="" className="wp-contain" /> : <span className="wp-ico" aria-hidden>✦</span> },
    { id: "invitePhoto", label: "Invitation photo", needsDrive: true, thumb: photos[0] ? <img src={photos[0]} alt="" /> : <span className="wp-ico" aria-hidden>🖼</span> },
    { id: "monogram", label: "Monogram", thumb: <span className="wp-mono">{w.monogram.trim() || welcomeInitials(data)}</span> },
    { id: "template", label: "Template artwork", thumb: <span className="wp-tpl">{tpl.Decor?.({ slot: "opener", index: 0, data }) ?? <InviteLogo d={data} tpl={tpl} where="editor" />}</span> },
    { id: "none", label: "No artwork", thumb: <span className="wp-ico" aria-hidden>∅</span> },
  ];

  return (
    <div className="wp">
      <p className="hint">Make every guest feel special with a personalized welcome featuring your favourite photo, logo or monogram.</p>
      <label className="check">
        <input type="checkbox" checked={w.enabled} onChange={(e) => set({ enabled: e.target.checked })} /> Show a welcome screen after guests accept
      </label>
      {w.enabled && (
        <>
          <fieldset className="wp-set">
            <legend className="lbl">Welcome artwork</legend>
            <div className="wp-cards">
              {cards.filter((c) => driveConnected || !c.needsDrive).map((c) => (
                <button key={c.id} type="button" className={`wp-card ${w.artwork === c.id ? "on" : ""}`} aria-pressed={w.artwork === c.id} onClick={() => choose(c.id)}>
                  <span className="wp-thumb">{c.thumb}</span>
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
            {!driveConnected && (
              <p className="hint">Uploading a photo or logo needs Google Drive, where your pictures are kept. <button type="button" className="link-btn" onClick={onConnect}>Connect Google Drive</button></p>
            )}
          </fieldset>

          <input ref={file} type="file" hidden accept={WELCOME_IMAGE_TYPES.join(",")} onChange={(e) => upload(e.target.files?.[0])} aria-label="Choose a welcome picture" />
          {(w.artwork === "photo" || w.artwork === "logo") && driveConnected && (
            <div className="wp-upload">
              {w.imageUrl && <img className={`wp-preview ${w.artwork === "logo" ? "wp-contain" : ""}`} src={w.imageUrl} alt="Welcome picture" />}
              <div className="btn-row">
                <button type="button" className="btn btn-sm" disabled={progress !== null} onClick={() => file.current?.click()}>{w.imageUrl ? "Replace image" : w.artwork === "logo" ? "Upload logo" : "Upload photo"}</button>
                {w.imageUrl && <button type="button" className="btn btn-sm btn-ghost" onClick={() => set({ imageUrl: "" })}>Remove image</button>}
              </div>
              {progress !== null && <progress className="wp-progress" max={100} value={progress} aria-label="Upload progress">{progress}%</progress>}
              <p className="hint">PNG, JPG or WebP, up to 10 MB. {w.artwork === "logo" ? "Transparent backgrounds are kept." : ""}</p>
            </div>
          )}
          {w.artwork === "invitePhoto" && (photos.length ? (
            <div className="wp-photos" role="group" aria-label="Choose one of your invitation photos">
              {photos.map((src, i) => (
                <button key={src} type="button" className={w.imageUrl === src ? "on" : ""} aria-pressed={w.imageUrl === src} aria-label={`Photo ${i + 1}`} onClick={() => set({ imageUrl: src, position: { x: 50, y: 50, zoom: 1 } })}><img src={src} alt="" /></button>
              ))}
            </div>
          ) : <p className="hint">Add photos in the Photos section first, then pick one here.</p>)}
          {problem && <p className="wp-problem" role="alert">{problem}</p>}
          {w.artwork === "monogram" && (
            <label>Initials
              <input value={w.monogram} maxLength={4} placeholder={welcomeInitials(data)} onChange={(e) => set({ monogram: e.target.value.toUpperCase() })} />
            </label>
          )}

          {w.artwork !== "none" && w.artwork !== "template" && (
            <div className="wp-row2">
              <Choice label="Shape" value={w.shape} options={WELCOME_SHAPES} labels={SHAPE_LABEL} onChange={(shape) => set({ shape })} />
              <Choice label="Size" value={w.size} options={WELCOME_SIZES} labels={SIZE_LABEL} onChange={(size) => set({ size })} />
            </div>
          )}
          {w.artwork === "template" && <Choice label="Size" value={w.size} options={WELCOME_SIZES} labels={SIZE_LABEL} onChange={(size) => set({ size })} />}
          {isImage && w.imageUrl && (
            <fieldset className="wp-set">
              <legend className="lbl">Crop and position</legend>
              <Slider label="Left / right" min={0} max={100} value={w.position.x} onChange={(x) => set({ position: { ...w.position, x } })} />
              <Slider label="Up / down" min={0} max={100} value={w.position.y} onChange={(y) => set({ position: { ...w.position, y } })} />
              <Slider label="Zoom" min={1} max={3} step={0.05} value={w.position.zoom} onChange={(zoom) => set({ position: { ...w.position, zoom } })} />
              <button type="button" className="link-btn" onClick={() => set({ position: { x: 50, y: 50, zoom: 1 } })}>Reset position</button>
            </fieldset>
          )}
          {w.artwork !== "none" && w.artwork !== "template" && (
            <div className="wp-row2">
              <label className="check"><input type="checkbox" checked={w.border} onChange={(e) => set({ border: e.target.checked })} /> Decorative border</label>
              <label className="check"><input type="checkbox" checked={w.shadow} onChange={(e) => set({ shadow: e.target.checked })} /> Subtle shadow</label>
            </div>
          )}

          <label>Greeting above the guest&apos;s name
            <select className="field" value={customGreeting ? CUSTOM : w.greeting} onChange={(e) => {
              const custom = e.target.value === CUSTOM;
              setCustomGreeting(custom);
              if (!custom) set({ greeting: e.target.value });
            }}>
              {WELCOME_GREETINGS.map((g) => <option key={g} value={g}>{g}</option>)}
              <option value={CUSTOM}>Custom greeting</option>
            </select>
          </label>
          {customGreeting && <label>Your greeting<input value={w.greeting} maxLength={60} placeholder="e.g. Specially for" onChange={(e) => set({ greeting: e.target.value })} /></label>}
          <p className="hint">Each guest&apos;s own name appears below the greeting automatically.</p>

          <label className="check"><input type="checkbox" checked={w.showMessage} onChange={(e) => set({ showMessage: e.target.checked })} /> Show a message below the name</label>
          {w.showMessage && (
            <>
              <label>Message
                <input value={w.message} maxLength={200} placeholder={`With love, ${displayTitle(data)}`} onChange={(e) => set({ message: e.target.value })} />
              </label>
              <div className="cf-chips" role="group" aria-label="Message suggestions">
                {MESSAGES.map((m) => <button key={m} type="button" className={w.message === m ? "on" : ""} aria-pressed={w.message === m} onClick={() => set({ message: m })}>{m}</button>)}
              </div>
            </>
          )}

          <div className="wp-row2">
            <Choice label="Animation" value={w.animation} options={WELCOME_ANIMATIONS} labels={ANIMATION_LABEL} onChange={(animation) => set({ animation })} />
            <label>Duration
              <select className="field" value={w.duration} onChange={(e) => set({ duration: Number(e.target.value) as WelcomeScreen["duration"] })}>
                {WELCOME_DURATIONS.map((d) => <option key={d} value={d}>{d} seconds</option>)}
              </select>
            </label>
          </div>

          <div className="wp-preview-row">
            <label>Preview as
              <input value={sample} maxLength={80} placeholder="e.g. Satyam Pandey" onChange={(e) => setSample(e.target.value)} />
            </label>
            <div className="btn-row">
              <button type="button" className="btn btn-sm" onClick={() => onPreview(sample, false)}>Preview Welcome Screen</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => onPreview(sample, true)}>Preview complete journey</button>
            </div>
            <p className="hint">The sample name is only for this preview. Guests see their own name.</p>
          </div>
        </>
      )}
    </div>
  );
}

function Choice<T extends string>({ label, value, options, labels, onChange }: { label: string; value: T; options: readonly T[]; labels: Record<T, string>; onChange: (v: T) => void }) {
  return (
    <label>{label}
      <select className="field" value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => <option key={o} value={o}>{labels[o]}</option>)}
      </select>
    </label>
  );
}

function Slider({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number }) {
  return (
    <label className="wp-slider">{label}
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}
