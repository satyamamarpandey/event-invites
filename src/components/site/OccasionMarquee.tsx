import { Link } from "react-router-dom";
import { MARQUEE, openSuggest } from "@/lib/catalog";

/** One continuous strip. Pauses on hover/focus; each occasion opens the filtered gallery. */
export default function OccasionMarquee() {
  return (
    <section className="marquee" aria-label="Occasions">
      <div className="marquee-viewport">
        <div className="marquee-track">
          {[0, 1].map((k) => (
            <span key={k} aria-hidden={k === 1 || undefined}>
              {MARQUEE.map((m) => (
                <i key={m.label}>
                  <Link className="mq" to={m.to} tabIndex={k === 1 ? -1 : undefined}>{m.label}</Link>
                  <b className="sep" aria-hidden>✦</b>
                </i>
              ))}
            </span>
          ))}
        </div>
      </div>
      <div className="marquee-links">
        <Link to="/templates">Explore All Occasions</Link>
        <button type="button" onClick={openSuggest}>Suggest an Occasion</button>
      </div>
    </section>
  );
}
