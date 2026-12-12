import type { ReactNode } from "react";
import type { EffectKind, OccasionId, Palette } from "@shared/model";

/** Site-side art direction for each occasion: a colour story, a particle effect and a line-art icon. */
export type Mood = {
  from: string; to: string; ink: string; glow: string;
  effect: EffectKind; petal: string; accent: string;
  kicker: string;
};

export const MOODS: Record<OccasionId, Mood> = {
  wedding: { from: "#6d1526", to: "#3d0a15", ink: "#fbe9d2", glow: "#e7b65c", effect: "roses", petal: "#d6334f", accent: "#e7b65c", kicker: "Shaadi, nikah, anand karaj, vows" },
  engagement: { from: "#f7ded9", to: "#e9b9b6", ink: "#5a1f2c", glow: "#b0455c", effect: "hearts", petal: "#f08aa4", accent: "#f3c0c8", kicker: "Roka, sagai, the big yes" },
  birthday: { from: "#ff9a76", to: "#ef4f78", ink: "#fff7ee", glow: "#ffe08a", effect: "confetti", petal: "#ffd166", accent: "#4cc9f0", kicker: "First, sixteenth, sixtieth" },
  anniversary: { from: "#2a251d", to: "#12100c", ink: "#f4e3b5", glow: "#d9b45a", effect: "gold-dust", petal: "#f3dc94", accent: "#d9b45a", kicker: "Silver, golden, every year" },
  babyshower: { from: "#d9e9f6", to: "#e7d6f1", ink: "#35426b", glow: "#7b8fd1", effect: "bubbles", petal: "#a9c9f2", accent: "#f2b8d6", kicker: "Godh bharai, sprinkle, reveal" },
  housewarming: { from: "#f0a93c", to: "#c7572a", ink: "#fff6e4", glow: "#ffe2a1", effect: "marigold", petal: "#f59e0b", accent: "#ffe2a1", kicker: "Griha pravesh, new keys" },
  office: { from: "#1f2f5c", to: "#0d1530", ink: "#e9eefc", glow: "#8fb0ff", effect: "confetti", petal: "#8fb0ff", accent: "#ffd166", kicker: "Annual day, offsite, launch" },
  festive: { from: "#5b1a63", to: "#220b3a", ink: "#ffe9c4", glow: "#ffb84d", effect: "fireworks", petal: "#ff8fab", accent: "#ffc94d", kicker: "Diwali, Eid, Christmas, Holi" },
  graduation: { from: "#17574a", to: "#0a2c27", ink: "#eaf6e6", glow: "#e3c770", effect: "stars", petal: "#f4e4a3", accent: "#e3c770", kicker: "Convocation, results, next chapter" },
  farewell: { from: "#f6b274", to: "#c9566f", ink: "#fff5ea", glow: "#ffe7ae", effect: "fireflies", petal: "#ffe7ae", accent: "#fff1b8", kicker: "Retirement, send-off, bon voyage" },
};

/** Palette handed to the particle engine when an occasion is in the spotlight on a dark stage. */
export const moodPalette = (m: Mood, background = "#14100e"): Palette => ({ primary: m.glow, accent: m.accent, background, surface: background, text: "#ffffff", petal: m.petal });

const ICONS: Record<OccasionId, ReactNode> = {
  wedding: (
    <>
      <circle cx="18" cy="29" r="11" />
      <circle cx="31" cy="29" r="11" />
      <path d="M18 18l-3.5-5 3.5-4 3.5 4z" />
      <path d="M38 8v5M35.5 10.5h5" />
    </>
  ),
  engagement: (
    <>
      <circle cx="24" cy="30" r="12" />
      <path d="M24 18l-6-7 3-4h6l3 4z" />
      <path d="M18 11h12M21 7l3 11 3-11" />
      <path d="M8 10v4M6 12h4M40 14v4M38 16h4" />
    </>
  ),
  birthday: (
    <>
      <path d="M8 40h32M10 40V28a3 3 0 013-3h22a3 3 0 013 3v12" />
      <path d="M10 32c2.3 0 2.3 2.5 4.7 2.5S17 32 19.300 32s2.300 2.500 4.700 2.500S26.300 32 28.700 32s2.300 2.500 4.600 2.500S35.700 32 38 32" />
      <path d="M17 25v-6M24 25v-6M31 25v-6" />
      <path d="M17 15.500c-1.200-1.300-.6-2.800 0-4 .6 1.200 1.200 2.700 0 4zM24 15.500c-1.200-1.300-.6-2.800 0-4 .6 1.200 1.200 2.700 0 4zM31 15.500c-1.200-1.300-.6-2.800 0-4 .6 1.200 1.200 2.700 0 4z" />
    </>
  ),
  anniversary: (
    <>
      <path d="M11 9l9 3-2 12a5.500 5.500 0 01-7.500 2.500A5.500 5.500 0 018 19z" />
      <path d="M14.500 26.500L12 40M7 39l10 2" />
      <path d="M37 9l-9 3 2 12a5.500 5.500 0 007.500 2.500A5.500 5.500 0 0040 19z" />
      <path d="M33.500 26.500L36 40M41 39l-10 2" />
      <path d="M24 4v4M21 6h6" />
    </>
  ),
  babyshower: (
    <>
      <path d="M30 8a16 16 0 100 30 14 14 0 010-30z" />
      <path d="M35 14l1.400 3.200 3.400.400-2.500 2.300.700 3.400-3-1.700-3 1.700.700-3.400-2.500-2.300 3.400-.400z" />
      <path d="M41 28v3M39.500 29.500h3M10 8v3M8.500 9.500h3" />
    </>
  ),
  housewarming: (
    <>
      <path d="M6 23L24 8l18 15" />
      <path d="M10 20v20h28V20" />
      <path d="M20 40V30a4 4 0 018 0v10" />
      <path d="M14 22c2 3 5 3 6.700 0 1.700 3 4.900 3 6.600 0 1.700 3 4.700 3 6.700 0" />
      <path d="M31 9V6h4v6.500" />
    </>
  ),
  office: (
    <>
      <path d="M10 10h28L24 26z" />
      <path d="M24 26v13M16 40h16" />
      <path d="M14.500 15h19" />
      <circle cx="30" cy="8" r="2.500" />
      <path d="M40 22v4M38 24h4M7 26v3M5.500 27.500h3" />
    </>
  ),
  festive: (
    <>
      <path d="M6 27c2 8 9 12 18 12s16-4 18-12c-5 2.500-11 3.500-18 3.500S11 29.500 6 27z" />
      <path d="M24 24c-4-3-3.500-8 0-13 3.500 5 4 10 0 13z" />
      <path d="M24 5V3M14 12l-1.500-1.500M34 12l1.500-1.500" />
      <path d="M17 35h.010M24 36h.010M31 35h.010" />
    </>
  ),
  graduation: (
    <>
      <path d="M4 18l20-9 20 9-20 9z" />
      <path d="M12 22v9c3 4 7.500 5.500 12 5.500S33 35 36 31v-9" />
      <path d="M44 18v11" />
      <circle cx="44" cy="31.500" r="1.800" />
    </>
  ),
  farewell: (
    <>
      <path d="M42 6L5 21l13 5z" />
      <path d="M42 6L18 26v12l7-8" />
      <path d="M42 6l-9 33-8-9" />
      <path d="M6 36c3-1 5 1 8 0M8 42c2-.700 4 .700 6 0" />
    </>
  ),
};

export function OccasionIcon({ id, size = 48, className }: { id: OccasionId; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {ICONS[id]}
    </svg>
  );
}
