import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { OCCASIONS, type OccasionId } from "@shared/model";
import Effects from "@/invite/Effects";
import { templatesFor } from "@/templates/registry";
import { MOODS, moodPalette, OccasionIcon } from "./occasions";
import Reveal from "./Reveal";
import Icon from "./icons";

/**
 * The first decision every host makes: what are we celebrating?
 * A dark stage with ten colour-story cards. Whichever card is in the spotlight
 * (hovered, focused, or auto-cycled) sets the particle effect raining over the section.
 */
export default function OccasionPicker() {
  const [active, setActive] = useState<OccasionId>("wedding");
  const [burst, setBurst] = useState(1);
  const hovering = useRef(false);
  const stage = useRef<HTMLElement>(null);
  const onScreen = useRef(false);

  useEffect(() => {
    const el = stage.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => { onScreen.current = e.isIntersecting; }, { threshold: 0.15 });
    io.observe(el);
    const id = window.setInterval(() => {
      if (hovering.current || !onScreen.current || document.hidden) return;
      setActive((a) => OCCASIONS[(OCCASIONS.findIndex((o) => o.id === a) + 1) % OCCASIONS.length].id);
      setBurst((b) => b + 1);
    }, 3800);
    return () => { io.disconnect(); window.clearInterval(id); };
  }, []);

  const spotlight = (id: OccasionId) => {
    hovering.current = true;
    if (id !== active) { setActive(id); setBurst((b) => b + 1); }
  };
  const mood = MOODS[active];

  return (
    <section className="occ-stage" id="occasions" ref={stage} style={{ "--glow": mood.glow, "--tint": mood.from } as CSSProperties}>
      <div className="occ-stage-glow" aria-hidden />
      <div className="site-fx" aria-hidden>
        <Effects kind={mood.effect} palette={moodPalette(mood)} burstKey={burst} ambient intensity={0.45} />
      </div>
      <div className="occ-stage-inner">
        <Reveal as="header" className="sec-head sec-head-light">
          <p className="kicker">Step one</p>
          <h2>What are you <em>celebrating?</em></h2>
          <p className="sub">Every occasion has its own collection, its own words and its own kind of magic. Choose yours to see the designs.</p>
        </Reveal>
        <div className="occ-grid" onPointerLeave={() => { hovering.current = false; }}>
          {OCCASIONS.map((o, i) => {
            const m = MOODS[o.id];
            const n = templatesFor(o.id).length;
            return (
              <Reveal key={o.id} delay={i * 55} kind="scale" className="occ-cell">
                <Link
                  to={`/templates/${o.id}`}
                  className={`occ-card ${active === o.id ? "is-active" : ""}`}
                  style={{ "--from": m.from, "--to": m.to, "--ink": m.ink, "--card-glow": m.glow } as CSSProperties}
                  onPointerEnter={() => spotlight(o.id)}
                  onFocus={() => spotlight(o.id)}
                  onBlur={() => { hovering.current = false; }}
                >
                  <span className="occ-sheen" aria-hidden />
                  <span className="occ-num" aria-hidden>{String(i + 1).padStart(2, "0")}</span>
                  <OccasionIcon id={o.id} className="occ-art" />
                  <span className="occ-text">
                    <strong>{o.label}</strong>
                    <span className="occ-kicker">{m.kicker}</span>
                  </span>
                  <span className="occ-foot">
                    <span>{n > 0 ? `${n} design${n === 1 ? "" : "s"}` : "Explore"}</span>
                    <Icon name="arrow" size={16} />
                  </span>
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
