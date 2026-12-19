import { useEffect, useRef, useState, type RefObject } from "react";
import { planScroll, positionAt, type Leg } from "@/lib/demoScroll";

export type DemoStep = "cover" | "opening" | "intro" | "scroll" | "final" | "leaving";

const COVER_MS = 1500;
const OPENING_MAX_MS = 6000; // fallback if the opening never reports completion
const INTRO_MS = 2800;
const FINAL_MS = 2000;
const LEAVE_MS = 450;

type Run = { key: string; step: DemoStep; ms: number; legs: Leg[] | null; manualOpen: boolean; moved: boolean };
const freshRun = (key: string): Run => ({ key, step: "cover", ms: 0, legs: null, manualOpen: false, moved: false });

type Options = {
  screen: RefObject<HTMLDivElement | null>;
  /** Changes for every new invitation or replay. */
  runKey: string;
  enabled: boolean;
  /** Stops the clock and the scrolling. */
  halted: boolean;
  onDone: () => void;
};

/**
 * One frame loop drives the whole demo: cover, opening, introduction, scroll, final hold, leave.
 * Only time spent running counts, so a pause always resumes where it stopped.
 */
export function useAutoDemo({ screen, runKey, enabled, halted, onDone }: Options) {
  const state = useRef<Run>(freshRun(runKey));
  const done = useRef(onDone);
  done.current = onDone;
  const [view, setView] = useState({ key: runKey, step: "cover" as DemoStep });

  // Looked up by key rather than reset in an effect: the invitation reports in before our effects run.
  const current = () => {
    if (state.current.key !== runKey) state.current = freshRun(runKey);
    return state.current;
  };
  const enter = (step: DemoStep) => {
    state.current = { ...current(), step, ms: 0, legs: null };
    setView({ key: runKey, step });
  };

  useEffect(() => {
    if (!enabled || halted) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(1000, now - last);
      last = now;
      const run = current();
      run.ms += dt;
      const invite = screen.current?.querySelector<HTMLElement>(":scope > .invite");
      if (run.step === "cover" && run.ms >= COVER_MS) enter("opening");
      else if (run.step === "opening" && run.ms >= OPENING_MAX_MS) enter("intro");
      else if (run.step === "intro" && run.ms >= INTRO_MS) enter("scroll");
      else if (run.step === "scroll" && invite) {
        run.legs ??= planScroll(invite);
        const at = positionAt(run.legs, run.ms);
        if (run.legs.length) invite.scrollTop = at.y;
        if (at.done) enter("final");
      } else if (run.step === "final" && run.ms >= FINAL_MS) enter("leaving");
      else if (run.step === "leaving" && run.ms >= LEAVE_MS) {
        done.current();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, halted, runKey]);

  // After the visitor scrolled by hand, carry on from wherever they left the invitation.
  useEffect(() => {
    const run = current();
    if (halted || !run.moved) return;
    const invite = screen.current?.querySelector<HTMLElement>(":scope > .invite");
    const below = invite ? invite.scrollHeight - invite.clientHeight - invite.scrollTop : 0;
    state.current = { ...run, moved: false };
    if (run.step === "scroll" || (run.step === "final" && below > 40)) enter("scroll");
  }, [halted]);

  const step = view.key === runKey ? view.step : "cover";
  return {
    step,
    /** True from the moment the demo wants the invitation open. */
    autoOpen: enabled && step !== "cover",
    manualOpen: state.current.key === runKey && state.current.manualOpen,
    /** The invitation started opening; before our own turn it means the visitor tapped it. */
    onOpen: () => {
      if (current().step !== "cover") return;
      enter("opening");
      state.current.manualOpen = true;
    },
    onOpened: () => {
      const s = current().step;
      if (s === "cover" || s === "opening") enter("intro");
    },
    touched: () => { current().moved = true; },
  };
}
