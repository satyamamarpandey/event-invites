import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import Icon from "@/components/site/icons";

/** Listed row by row for the two-column grid. */
const FEATURES: { icon: string; label: string }[] = [
  { icon: "music", label: "Personalized music" },
  { icon: "wishes", label: "Guest wishes" },
  { icon: "rsvp", label: "Live RSVP tracking" },
  { icon: "album", label: "Shared photo albums" },
  { icon: "clock", label: "Event countdown" },
  { icon: "map", label: "Maps & directions" },
];

/** Feature summary and custom design note under the hero buttons. */
export default function HeroHighlights() {
  return (
    <div className="hero-more hero-in" style={{ "--d": "480ms" } as CSSProperties}>
      <h2 className="hero-more-title">Everything your celebration needs</h2>
      <ul className="hero-feats">
        {FEATURES.map((f) => (
          <li key={f.label}><Icon name={f.icon} size={18} />{f.label}</li>
        ))}
      </ul>
      <p className="hero-custom">
        Prefer a personal touch? Let our design team create your invitation within 7 days.{" "}
        <Link className="hero-custom-link" to="/custom-design">Explore Custom Design <span aria-hidden>→</span></Link>
      </p>
    </div>
  );
}
