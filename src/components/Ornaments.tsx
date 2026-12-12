// Original SVG ornaments, drawn in palette colours via currentColor / CSS vars.
import type { Ornament } from "@/lib/invite";

function Sprig({ flip = false, className = "" }: { flip?: boolean; className?: string }) {
  const leaves = [0.15, 0.3, 0.45, 0.6, 0.75];
  return (
    <svg viewBox="0 0 200 120" className={className} style={{ transform: flip ? "scaleX(-1)" : undefined }} aria-hidden>
      <path d="M5 115 C 60 90, 110 60, 195 8" fill="none" stroke="var(--c-primary)" strokeWidth="2" opacity=".7" />
      {leaves.map((t, i) => {
        const x = 5 + 190 * t;
        const y = 115 - 107 * t - 6 * Math.sin(t * Math.PI);
        return (
          <g key={i}>
            <ellipse cx={x} cy={y - 12} rx="6" ry="15" transform={`rotate(${-35 + i * 4} ${x} ${y - 12})`} fill="var(--c-primary)" opacity=".55" />
            <ellipse cx={x + 10} cy={y + 8} rx="6" ry="14" transform={`rotate(${55 - i * 4} ${x + 10} ${y + 8})`} fill="var(--c-primary)" opacity=".4" />
          </g>
        );
      })}
      <circle cx="160" cy="30" r="9" fill="var(--c-accent)" opacity=".8" />
      <circle cx="172" cy="40" r="6" fill="var(--c-accent)" opacity=".6" />
      <circle cx="40" cy="98" r="7" fill="var(--c-accent)" opacity=".7" />
    </svg>
  );
}

function Mandala({ className = "" }: { className?: string }) {
  const petals = Array.from({ length: 16 });
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden>
      <g fill="none" stroke="var(--c-accent)" strokeWidth="1.2" opacity=".55">
        <circle r="96" />
        <circle r="88" strokeDasharray="2 4" />
        {petals.map((_, i) => (
          <path key={i} d="M0 -84 C 14 -64, 14 -48, 0 -36 C -14 -48, -14 -64, 0 -84 Z" transform={`rotate(${(360 / 16) * i})`} />
        ))}
        <circle r="34" />
        {petals.slice(0, 8).map((_, i) => (
          <path key={`b${i}`} d="M0 -32 C 9 -22, 9 -14, 0 -8 C -9 -14, -9 -22, 0 -32 Z" transform={`rotate(${45 * i + 22.5})`} />
        ))}
        <circle r="6" fill="var(--c-accent)" />
      </g>
    </svg>
  );
}

export function Arch({ className = "" }: { className?: string }) {
  // A scalloped jharokha-style arch used as a frame on the royal template.
  return (
    <svg viewBox="0 0 300 80" preserveAspectRatio="none" className={className} aria-hidden>
      <path
        d="M0 80 L0 40 Q 20 40 30 30 Q 45 32 55 20 Q 72 24 85 10 Q 105 14 120 4 Q 140 6 150 0 Q 160 6 180 4 Q 195 14 215 10 Q 228 24 245 20 Q 255 32 270 30 Q 280 40 300 40 L300 80"
        fill="none"
        stroke="var(--c-accent)"
        strokeWidth="1.5"
      />
      <path
        d="M10 80 L10 46 Q 28 46 37 37 Q 50 39 60 28 Q 76 31 88 18 Q 106 22 121 12 Q 140 14 150 8 Q 160 14 179 12 Q 194 22 212 18 Q 224 31 240 28 Q 250 39 263 37 Q 272 46 290 46 L290 80"
        fill="none"
        stroke="var(--c-accent)"
        strokeWidth=".8"
        opacity=".6"
      />
      <circle cx="150" cy="0" r="3" fill="var(--c-accent)" />
    </svg>
  );
}

export function Divider() {
  return (
    <svg viewBox="0 0 200 16" className="orn-divider" aria-hidden>
      <path d="M0 8 H80 M120 8 H200" stroke="var(--c-accent)" strokeWidth="1" />
      <path d="M100 1 L107 8 L100 15 L93 8 Z" fill="none" stroke="var(--c-accent)" strokeWidth="1.2" />
      <circle cx="86" cy="8" r="2" fill="var(--c-accent)" />
      <circle cx="114" cy="8" r="2" fill="var(--c-accent)" />
    </svg>
  );
}

function Stars({ className = "" }: { className?: string }) {
  const stars = [
    [20, 20, 2], [60, 45, 1.2], [110, 15, 1.6], [150, 60, 1], [190, 25, 2.2], [240, 50, 1.3], [280, 18, 1.8],
    [35, 80, 1], [130, 90, 1.4], [220, 95, 1.1], [270, 85, 1.6],
  ];
  return (
    <svg viewBox="0 0 300 110" className={className} aria-hidden>
      {stars.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill="var(--c-accent)" className="twinkle" style={{ animationDelay: `${(i % 5) * 0.6}s` }} />
      ))}
      <path d="M262 40 a18 18 0 1 0 14 30 a14 14 0 1 1 -14 -30 Z" fill="var(--c-accent)" opacity=".85" />
    </svg>
  );
}

function Garland({ className = "" }: { className?: string }) {
  const n = 9;
  return (
    <svg viewBox="0 0 300 60" className={className} preserveAspectRatio="none" aria-hidden>
      <path d="M0 4 Q150 70 300 4" fill="none" stroke="var(--c-primary)" strokeWidth="1.5" opacity=".6" />
      {Array.from({ length: n }).map((_, i) => {
        const t = (i + 0.5) / n;
        const x = 300 * t;
        const y = 4 + 66 * t * (1 - t) * 2 * 0.95;
        return <circle key={i} cx={x} cy={y} r="6" fill={i % 2 ? "var(--c-accent)" : "var(--c-petal)"} opacity=".9" />;
      })}
    </svg>
  );
}

/** Corner decorations placed absolutely inside each card. */
export function CardDecor({ ornament, variant }: { ornament: Ornament; variant: number }) {
  if (ornament === "botanical")
    return (
      <>
        <Sprig className={`decor decor-tl ${variant % 2 ? "decor-small" : ""}`} flip />
        <Sprig className={`decor decor-br ${variant % 2 ? "" : "decor-small"}`} />
      </>
    );
  if (ornament === "royal")
    return variant % 2 === 0 ? (
      <>
        <Arch className="decor decor-arch" />
        <Mandala className="decor decor-mandala" />
      </>
    ) : (
      <Garland className="decor decor-garland" />
    );
  if (ornament === "celestial") return <Stars className="decor decor-stars" />;
  return <div className="decor decor-rules" aria-hidden />;
}
