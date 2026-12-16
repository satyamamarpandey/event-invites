import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Renderer from "@/invite/Renderer";
import Icon from "@/components/site/icons";
import { useAutoDemo } from "@/components/site/useAutoDemo";
import { useDemoHalts } from "@/components/site/useDemoHalts";
import { dataFromTemplate } from "@/lib/templates";
import { getTemplate, templatesFor } from "@/templates/registry";
import type { OccasionId } from "@shared/model";
import type { TemplateDef } from "@/templates/types";

/** Real templates shown in the phone. First id is preferred; the occasion's first template is the fallback. */
const SCENES: { label: string; id: string; occasion: OccasionId }[] = [
  { label: "Indian Wedding", id: "rajwada", occasion: "wedding" },
  { label: "Western Wedding", id: "chapel-classic", occasion: "wedding" },
  { label: "Birthday", id: "balloon-pop", occasion: "birthday" },
  { label: "Baby Shower", id: "cloud-nine", occasion: "babyshower" },
  { label: "Corporate Event", id: "gala-noir", occasion: "office" },
  { label: "Festival", id: "deepotsav", occasion: "festive" },
];

const NOTES = [
  { slot: "slot-a", dot: "ok", icon: "check", who: "The Mehtas are attending", what: "4 guests · Sangeet, Wedding" },
  { slot: "slot-b", dot: "heart", icon: "wishes", who: "Nani sent a wish", what: "Bahut bahut ashirwad, beta" },
];

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Freeze every animation inside the phone, so a paused opening really stops. */
function useFrozenAnimations(screen: React.RefObject<HTMLDivElement | null>, frozen: boolean) {
  useEffect(() => {
    if (!frozen) return;
    const running = (screen.current?.getAnimations({ subtree: true }) ?? []).filter((a) => a.playState === "running");
    running.forEach((a) => a.pause());
    return () => running.forEach((a) => { if (a.playState === "paused") a.play(); });
  }, [frozen, screen]);
}

/** The real invitation playing itself in the phone, looping the chosen occasion until the visitor picks another. */
export default function HeroPhone() {
  const scenes = useMemo(() => SCENES.map((s) => ({ ...s, t: (getTemplate(s.id) ?? templatesFor(s.occasion)[0]) as TemplateDef | undefined })).filter((s) => s.t), []);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [run, setRun] = useState(0);
  const [reduced] = useState(reducedMotion);
  /** The run (scene + replay) that has been opened; a new run is closed again. */
  const [openedRun, setOpenedRun] = useState(-1);
  const phone = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const { busy, away, interact, release } = useDemoHalts(phone);
  const n = scenes.length;
  const s = scenes[i];
  const data = useMemo(() => dataFromTemplate(s.t!), [s]);
  const opened = openedRun === run;

  const show = useCallback((next: (v: number) => number) => { release(); setI(next); setRun((r) => r + 1); }, [release]);
  const go = useCallback((d: number) => show((v) => (v + d + n) % n), [n, show]);
  const demo = useAutoDemo({ screen, runKey: `${s.t!.id}-${run}`, enabled: !reduced, halted: paused || busy || away, onDone: () => show((v) => v) });
  const frozen = (paused || away) && !demo.manualOpen;
  useFrozenAnimations(screen, frozen);

  const touch = () => { interact(); demo.touched(); };

  return (
    <div className="pp">
      <div className={`pp-notes ${opened ? "is-hidden" : ""}`} aria-hidden={opened}>
        {NOTES.map((n) => (
          <div key={n.slot} className={`pp-note ${n.slot}`}>
            <span className={`fc-dot ${n.dot}`}><Icon name={n.icon} size={14} /></span>
            <span><b>{n.who}</b><small>{n.what}</small></span>
          </div>
        ))}
      </div>
      <div className="pp-stage">
        <div className="stage-halo" aria-hidden />
        <div ref={phone} className="phone phone-hero" onPointerDown={touch} onWheel={touch} onTouchMove={touch} onKeyDown={touch} onInput={touch}>
          <div className="phone-notch" aria-hidden />
          <div ref={screen} className={`phone-screen ${demo.step === "leaving" ? "is-leaving" : ""}`} data-step={demo.step} style={{ "--screen-bg": data.palette.background } as CSSProperties}>
            <Renderer key={`${s.t!.id}-${run}`} data={data} template={s.t!} mode="demo" silent hideOpenHint showOpener={!reduced} autoOpen={demo.autoOpen} hold={frozen} onOpen={demo.onOpen} onOpened={() => { setOpenedRun(run); demo.onOpened(); }} />
          </div>
        </div>
      </div>
      <div className="pp-tools">
        <div className="pp-selector" role="group" aria-label="Occasion">
          <button className="pp-step" aria-label="Previous occasion" onClick={() => go(-1)}><Icon name="back" size={16} /></button>
          <span className="pp-label">{s.label}</span>
          <button className="pp-step" aria-label="Next occasion" onClick={() => go(1)}><Icon name="arrow" size={16} /></button>
        </div>
        <div className="pp-dots" role="tablist" aria-label="Choose occasion">
          {scenes.map((x, k) => (
            <button key={x.id} role="tab" aria-selected={k === i} aria-label={x.label} className={`pp-dot ${k === i ? "on" : ""}`} onClick={() => show(() => k)} />
          ))}
        </div>
        <div className="pp-buttons">
          {!reduced && <button className="pp-btn" aria-pressed={paused} aria-label={paused ? "Play the demo" : "Pause the demo"} onClick={() => { release(); setPaused((p) => !p); }}><Icon name={paused ? "play" : "pause"} /> {paused ? "Play" : "Pause"}</button>}
          <button className="pp-btn pp-btn-quiet" aria-label="Replay this invitation" onClick={() => { setPaused(false); show((v) => v); }}><Icon name="replay" /> Replay</button>
        </div>
      </div>
    </div>
  );
}
