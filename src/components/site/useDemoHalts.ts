import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

const IDLE_MS = 8000;

/** Reasons to hold the demo that do not come from its buttons: hands on the phone, or nobody looking. */
export function useDemoHalts(phone: RefObject<HTMLDivElement | null>) {
  const [busy, setBusy] = useState(false);
  const [away, setAway] = useState(false);
  const timer = useRef(0);

  const release = useCallback(() => {
    window.clearTimeout(timer.current);
    setBusy(false);
  }, []);

  const interact = useCallback(() => {
    setBusy(true);
    window.clearTimeout(timer.current);
    const settle = () => {
      const el = document.activeElement;
      // still filling in the form inside the phone
      if (el && phone.current?.contains(el) && el.matches("input, textarea, select")) timer.current = window.setTimeout(settle, IDLE_MS);
      else setBusy(false);
    };
    timer.current = window.setTimeout(settle, IDLE_MS);
  }, [phone]);

  useEffect(() => {
    let offScreen = false;
    const update = () => setAway(offScreen || document.hidden);
    const io = new IntersectionObserver(([e]) => { offScreen = e.intersectionRatio < 0.25; update(); }, { threshold: [0, 0.25] });
    if (phone.current) io.observe(phone.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      window.clearTimeout(timer.current);
    };
  }, [phone]);

  return { busy, away, interact, release };
}
