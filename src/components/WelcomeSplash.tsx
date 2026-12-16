import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Divider, InviteLogo, themeVars } from "@/invite/Renderer";
import { useAutoFitText } from "@/invite/autofit";
import type { TemplateDef } from "@/templates/types";
import { cleanGuestName, welcomeTitle } from "@shared/fields";
import { displayTitle, welcomeInitials, type InviteData, type WelcomeScreen } from "@shared/model";
import "@/styles/welcome.css";

/** How long the splash takes to fade into the opening. */
export const WELCOME_EXIT_MS = 500;

/** True when the invitation has a welcome screen to show. */
export const hasWelcome = (d: InviteData): d is InviteData & { welcome: WelcomeScreen } => !!d.welcome?.enabled;

/** The address of the welcome picture, or "" when it draws no picture. */
export function welcomeImage(w: WelcomeScreen) {
  return ["photo", "logo", "invitePhoto"].includes(w.artwork) ? w.imageUrl : "";
}

/** Starts fetching the picture early, so it is ready the moment the guest accepts. */
export function preloadWelcome(d: InviteData) {
  if (!hasWelcome(d)) return;
  const src = welcomeImage(d.welcome);
  if (src) new Image().src = src;
}

/** WCAG contrast between two #rgb / #rrggbb colours; 21 when a colour can't be read, so it is kept. */
function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    let h = hex.replace("#", "");
    if (h.length === 3 || h.length === 4) h = [...h.slice(0, 3)].map((c) => c + c).join("");
    if (h.length < 6) return null;
    return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  };
  const x = lum(a), y = lum(b);
  return x === null || y === null ? 21 : (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The template's accent colour where it reads well on the card, otherwise its text colour. */
function readableInk(d: InviteData) {
  const { primary, surface } = d.palette;
  return {
    "--ws-name": contrast(primary, surface) >= 3 ? "var(--c-primary)" : "var(--c-text)",
    "--ws-small": contrast(primary, surface) >= 4.5 ? "var(--c-primary)" : "var(--c-text)",
  };
}

type Props = {
  data: InviteData & { welcome: WelcomeScreen };
  template: TemplateDef;
  /** The guest's name. Without one the splash greets everyone with the event's name. */
  name?: string;
  /** Called once the splash has faded out (or the guest skipped it). */
  onDone: () => void;
  /** Editor preview: stay on the finished composition instead of leaving. */
  hold?: boolean;
};

/** A personal splash between "Accept Invitation" and the template's own opening. */
export default function WelcomeSplash({ data, template: tpl, name, onDone, hold = false }: Props) {
  const w = data.welcome;
  const guest = cleanGuestName(name);
  const [leaving, setLeaving] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useAutoFitText(root);
  // screen readers move to the greeting the moment it appears
  useEffect(() => root.current?.focus({ preventScroll: true }), []);

  const leave = () => setLeaving(true);
  useEffect(() => {
    if (hold) return;
    const id = window.setTimeout(leave, w.duration * 1000);
    return () => window.clearTimeout(id);
  }, [hold, w.duration]);
  useEffect(() => {
    if (!leaving) return;
    const id = window.setTimeout(() => done.current(), WELCOME_EXIT_MS);
    return () => window.clearTimeout(id);
  }, [leaving]);

  const message = w.showMessage ? w.message.trim() || (guest ? `With love, ${displayTitle(data)}` : "") : "";
  const style = { ...themeVars(data), ...readableInk(data), "--ws-scale": w.duration / 3 } as CSSProperties;
  return (
    <div
      ref={root}
      className={`invite ${tpl.className} occ-${data.occasion} welcome-splash ws-anim-${w.animation} ${leaving ? "is-leaving" : ""}`}
      style={style}
      role="dialog"
      tabIndex={-1}
      aria-modal="true"
      aria-label={guest ? `${w.greeting} ${guest}` : welcomeTitle(data)}
    >
      <div className="invite-page-decor" aria-hidden>{tpl.Decor?.({ slot: "page", index: 0, data })}</div>
      <div className="ws-card">
        <Artwork data={data} tpl={tpl} />
        {(guest ? w.greeting.trim() : true) && <p className="ws-greeting">{guest ? w.greeting : "You are invited to"}</p>}
        <h1 className="ws-open-name">{guest ?? welcomeTitle(data)}</h1>
        <div className="ws-divider"><Divider data={data} tpl={tpl} /></div>
        {message && <p className="ws-message">{message}</p>}
      </div>
      <button type="button" className="ws-skip" onClick={leave}>Skip</button>
    </div>
  );
}

function Artwork({ data, tpl }: { data: InviteData & { welcome: WelcomeScreen }; tpl: TemplateDef }) {
  const w = data.welcome;
  const src = welcomeImage(w);
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  if (w.artwork === "none") return null;
  const frame = `ws-art ws-size-${w.size} ${w.border ? "ws-border" : ""} ${w.shadow ? "ws-shadow" : ""}`;
  if (src && !broken) {
    const logo = w.artwork === "logo";
    const imgStyle: CSSProperties = { objectFit: logo ? "contain" : "cover", objectPosition: `${w.position.x}% ${w.position.y}%`, transform: `scale(${w.position.zoom})`, transformOrigin: `${w.position.x}% ${w.position.y}%` };
    return (
      <div className={`${frame} ws-shape-${w.shape} ${logo ? "ws-logo" : "ws-photo"}`}>
        <img src={src} alt="" style={imgStyle} decoding="async" onError={() => setBroken(true)} />
      </div>
    );
  }
  if (w.artwork === "template") {
    const art = tpl.Decor?.({ slot: "opener", index: 0, data }) ?? <InviteLogo d={data} tpl={tpl} where="opener" />;
    if (art) return <div className={`ws-art ws-size-${w.size} ws-template`}>{art}</div>;
  }
  // a monogram, and the fallback whenever a picture is missing or fails to load
  return (
    <div className={`${frame} ws-shape-${w.shape === "original" ? "circle" : w.shape} ws-monogram`}>
      <span>{w.monogram.trim() || welcomeInitials(data)}</span>
    </div>
  );
}
