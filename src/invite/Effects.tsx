import { useEffect, useRef } from "react";
import type { EffectKind, Palette } from "@shared/model";

/**
 * Canvas particle engine. One <canvas>, requestAnimationFrame, no dependencies.
 * - burst: a generous wave right after the invite opens (~5s of spawning)
 * - ambient: a gentle, sparse stream that keeps going (opt-in per invite)
 */

type P = {
  x: number; y: number; vx: number; vy: number; size: number; rot: number; vr: number;
  life: number; max: number; color: string; phase: number; flip: number; alt: number;
};

type Kind = Exclude<EffectKind, "none">;

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

function shade(hex: string, amt: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt > 0 ? (255 - v) * amt : v * amt))));
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

type Spec = {
  from: "top" | "bottom" | "anywhere" | "burstTop";
  count: number; // burst size
  ambientEvery: number; // ms between ambient spawns
  colors: (p: Palette) => string[];
  init: (p: P, w: number, h: number) => void;
  step?: (p: P, dt: number, t: number) => void;
  draw: (ctx: CanvasRenderingContext2D, p: P, t: number) => void;
};

const fall = (p: P, w: number) => {
  p.x = rnd(0, w);
  p.y = rnd(-80, -10);
};
const rise = (p: P, w: number, h: number) => {
  p.x = rnd(0, w);
  p.y = h + rnd(10, 80);
};

function petalPath(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.bezierCurveTo(s * 0.9, -s * 0.6, s * 0.7, s * 0.7, 0, s);
  ctx.bezierCurveTo(-s * 0.7, s * 0.7, -s * 0.9, -s * 0.6, 0, -s);
  ctx.closePath();
}
function heartPath(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.45, -s * 1.05, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.45, -s * 1.05, s * 1.1, -s * 0.35, 0, s * 0.35);
  ctx.closePath();
}
function starPath(ctx: CanvasRenderingContext2D, s: number, points = 4, inner = 0.32) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? s * inner : s;
    const a = (i * Math.PI) / points - Math.PI / 2;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
}

const SPECS: Record<Kind, Spec> = {
  petals: {
    from: "top", count: 70, ambientEvery: 900,
    colors: (p) => [p.petal, shade(p.petal, 0.35), shade(p.petal, 0.6)],
    init: (p, w) => { fall(p, w); p.size = rnd(6, 12); p.vy = rnd(40, 85); p.vx = rnd(-20, 20); p.vr = rnd(-2, 2); },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.3 + p.phase) * 28 * dt; p.flip = Math.cos(t * 2.4 + p.phase); },
    draw: (ctx, p) => { ctx.scale(Math.max(0.25, Math.abs(p.flip)), 1); petalPath(ctx, p.size); ctx.fillStyle = p.color; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(0, -p.size * 0.7); ctx.lineTo(0, p.size * 0.7); ctx.stroke(); },
  },
  roses: {
    from: "top", count: 60, ambientEvery: 1000,
    colors: () => ["#8e0f1f", "#b3122b", "#c81d3a", "#7a0c1a", "#d6334f"],
    init: (p, w) => { fall(p, w); p.size = rnd(9, 16); p.vy = rnd(45, 90); p.vx = rnd(-25, 25); p.vr = rnd(-1.6, 1.6); },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.1 + p.phase) * 30 * dt; p.flip = Math.cos(t * 2 + p.phase); },
    draw: (ctx, p) => {
      ctx.scale(Math.max(0.3, Math.abs(p.flip)), 1);
      const g = ctx.createRadialGradient(-p.size * 0.3, -p.size * 0.3, 1, 0, 0, p.size * 1.2);
      g.addColorStop(0, shade(p.color, 0.3)); g.addColorStop(1, p.color);
      ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.bezierCurveTo(p.size * 1.2, -p.size * 0.9, p.size, p.size * 0.8, 0, p.size * 0.8); ctx.bezierCurveTo(-p.size, p.size * 0.8, -p.size * 1.2, -p.size * 0.9, 0, -p.size); ctx.closePath();
      ctx.fillStyle = g; ctx.fill();
    },
  },
  marigold: {
    from: "top", count: 45, ambientEvery: 1200,
    colors: () => ["#f59e0b", "#f97316", "#fbbf24", "#ea580c"],
    init: (p, w) => { fall(p, w); p.size = rnd(6, 10); p.vy = rnd(55, 95); p.vx = rnd(-15, 15); p.vr = rnd(-3, 3); },
    draw: (ctx, p) => {
      for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); ctx.beginPath(); ctx.ellipse(p.size * 0.55, 0, p.size * 0.55, p.size * 0.32, 0, 0, TAU); ctx.fillStyle = i % 2 ? p.color : shade(p.color, 0.2); ctx.fill(); }
      ctx.beginPath(); ctx.arc(0, 0, p.size * 0.35, 0, TAU); ctx.fillStyle = shade(p.color, -0.25); ctx.fill();
    },
  },
  leaves: {
    from: "top", count: 40, ambientEvery: 1300,
    colors: (p) => [p.primary, shade(p.primary, 0.3), "#7a9a5a", "#a3b86c"],
    init: (p, w) => { fall(p, w); p.size = rnd(8, 14); p.vy = rnd(35, 70); p.vx = rnd(-20, 20); p.vr = rnd(-1.5, 1.5); },
    step: (p, dt, t) => { p.x += Math.sin(t * 0.9 + p.phase) * 40 * dt; p.flip = Math.cos(t * 1.8 + p.phase); },
    draw: (ctx, p) => { ctx.scale(Math.max(0.3, Math.abs(p.flip)), 1); ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.quadraticCurveTo(p.size * 0.8, 0, 0, p.size); ctx.quadraticCurveTo(-p.size * 0.8, 0, 0, -p.size); ctx.fillStyle = p.color; ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(0, p.size); ctx.stroke(); },
  },
  bubbles: {
    from: "bottom", count: 40, ambientEvery: 700,
    colors: (p) => [p.petal, p.accent, "#ffffff"],
    init: (p, w, h) => { rise(p, w, h); p.size = rnd(6, 22); p.vy = -rnd(30, 70); p.vx = 0; p.vr = 0; },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.6 + p.phase) * 22 * dt; },
    draw: (ctx, p) => {
      const g = ctx.createRadialGradient(-p.size * 0.35, -p.size * 0.35, p.size * 0.1, 0, 0, p.size);
      g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(0.6, "rgba(255,255,255,.05)"); g.addColorStop(1, "rgba(255,255,255,.18)");
      ctx.beginPath(); ctx.arc(0, 0, p.size, 0, TAU); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = p.color; ctx.globalAlpha *= 0.55; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.beginPath(); ctx.arc(-p.size * 0.4, -p.size * 0.4, p.size * 0.18, 0, TAU); ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.fill();
    },
  },
  stars: {
    from: "anywhere", count: 60, ambientEvery: 400,
    colors: (p) => [p.petal, p.accent, "#ffffff"],
    init: (p, w, h) => { p.x = rnd(0, w); p.y = rnd(0, h); p.size = rnd(2, 6); p.vx = 0; p.vy = rnd(-4, 4); p.vr = rnd(-0.3, 0.3); p.max = rnd(3, 6); },
    draw: (ctx, p, t) => { const tw = 0.5 + 0.5 * Math.sin(t * 3 + p.phase); ctx.globalAlpha *= tw; ctx.shadowColor = p.color; ctx.shadowBlur = 8; starPath(ctx, p.size * (0.7 + tw * 0.6)); ctx.fillStyle = p.color; ctx.fill(); },
  },
  sparkles: {
    from: "top", count: 55, ambientEvery: 500,
    colors: (p) => [p.accent, p.petal, "#fff6d5", "#ffd86b"],
    init: (p, w) => { fall(p, w); p.size = rnd(3, 7); p.vy = rnd(25, 55); p.vx = rnd(-8, 8); p.vr = rnd(-1, 1); },
    draw: (ctx, p, t) => { const tw = 0.55 + 0.45 * Math.sin(t * 6 + p.phase); ctx.globalAlpha *= tw; ctx.shadowColor = p.color; ctx.shadowBlur = 10; starPath(ctx, p.size, 4, 0.22); ctx.fillStyle = p.color; ctx.fill(); },
  },
  confetti: {
    from: "burstTop", count: 140, ambientEvery: 450,
    colors: (p) => [p.primary, p.accent, p.petal, "#f2c94c", "#56ccf2", "#eb5757", "#6fcf97", "#bb6bd9"],
    init: (p, w) => { p.x = w / 2 + rnd(-40, 40); p.y = -10; const a = rnd(Math.PI * 0.15, Math.PI * 0.85); const sp = rnd(220, 520); p.vx = Math.cos(a) * sp * (Math.random() < 0.5 ? -1 : 1); p.vy = Math.sin(a) * sp * 0.6; p.size = rnd(5, 9); p.vr = rnd(-8, 8); },
    step: (p, dt, t) => { p.vy += 260 * dt; p.vy = Math.min(p.vy, 140); p.vx *= 1 - 1.6 * dt; p.x += Math.sin(t * 4 + p.phase) * 20 * dt; p.flip = Math.cos(t * 7 + p.phase); },
    draw: (ctx, p) => { ctx.scale(1, Math.max(0.15, Math.abs(p.flip))); ctx.fillStyle = p.color; if (p.alt > 0.7) { ctx.beginPath(); ctx.arc(0, 0, p.size * 0.5, 0, TAU); ctx.fill(); } else ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6); },
  },
  balloons: {
    from: "bottom", count: 18, ambientEvery: 2600,
    colors: (p) => [p.primary, p.accent, p.petal, "#eb5757", "#56ccf2", "#f2c94c"],
    init: (p, w, h) => { rise(p, w, h); p.size = rnd(16, 26); p.vy = -rnd(55, 95); p.vx = 0; p.vr = 0; },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.1 + p.phase) * 18 * dt; p.rot = Math.sin(t * 1.3 + p.phase) * 0.12; },
    draw: (ctx, p) => {
      ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, p.size * 1.25); ctx.quadraticCurveTo(p.size * 0.3, p.size * 2, 0, p.size * 2.8); ctx.stroke();
      const g = ctx.createRadialGradient(-p.size * 0.35, -p.size * 0.45, p.size * 0.1, 0, 0, p.size * 1.3);
      g.addColorStop(0, shade(p.color, 0.55)); g.addColorStop(0.4, p.color); g.addColorStop(1, shade(p.color, -0.25));
      ctx.beginPath(); ctx.ellipse(0, 0, p.size, p.size * 1.22, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-3, p.size * 1.2); ctx.lineTo(3, p.size * 1.2); ctx.lineTo(0, p.size * 1.32); ctx.closePath(); ctx.fillStyle = shade(p.color, -0.2); ctx.fill();
    },
  },
  hearts: {
    from: "bottom", count: 35, ambientEvery: 900,
    colors: (p) => [p.petal, p.primary, shade(p.petal, 0.4), "#e63e6d"],
    init: (p, w, h) => { rise(p, w, h); p.size = rnd(7, 15); p.vy = -rnd(40, 80); p.vx = 0; p.vr = 0; },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.4 + p.phase) * 26 * dt; p.rot = Math.sin(t * 2 + p.phase) * 0.25; },
    draw: (ctx, p) => { heartPath(ctx, p.size); ctx.fillStyle = p.color; ctx.fill(); },
  },
  snow: {
    from: "top", count: 90, ambientEvery: 250,
    colors: () => ["#ffffff", "#f3f7ff", "#e8f0ff"],
    init: (p, w) => { fall(p, w); p.size = rnd(1.5, 4.5); p.vy = rnd(25, 60); p.vx = rnd(-10, 10); p.vr = 0; },
    step: (p, dt, t) => { p.x += Math.sin(t * 0.8 + p.phase) * 18 * dt; },
    draw: (ctx, p) => { ctx.shadowColor = "rgba(255,255,255,.9)"; ctx.shadowBlur = 4; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, TAU); ctx.fillStyle = p.color; ctx.fill(); },
  },
  lanterns: {
    from: "bottom", count: 16, ambientEvery: 2400,
    colors: () => ["#ffb347", "#ff9f1c", "#ffc46b"],
    init: (p, w, h) => { rise(p, w, h); p.size = rnd(9, 16); p.vy = -rnd(28, 50); p.vx = rnd(-6, 6); p.vr = 0; },
    step: (p, dt, t) => { p.x += Math.sin(t * 0.6 + p.phase) * 10 * dt; p.rot = Math.sin(t + p.phase) * 0.08; },
    draw: (ctx, p, t) => {
      const flick = 0.85 + 0.15 * Math.sin(t * 9 + p.phase);
      ctx.shadowColor = "rgba(255,170,60,.9)"; ctx.shadowBlur = 22 * flick;
      const g = ctx.createLinearGradient(0, -p.size, 0, p.size);
      g.addColorStop(0, shade(p.color, -0.15)); g.addColorStop(1, shade(p.color, 0.45));
      ctx.beginPath(); ctx.moveTo(-p.size * 0.65, -p.size); ctx.lineTo(p.size * 0.65, -p.size); ctx.lineTo(p.size * 0.5, p.size); ctx.lineTo(-p.size * 0.5, p.size); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(0, p.size * 0.75, p.size * 0.18, 0, TAU); ctx.fillStyle = "#fff3c4"; ctx.fill();
    },
  },
  fireflies: {
    from: "anywhere", count: 40, ambientEvery: 500,
    colors: (p) => ["#f7f3a1", p.accent, "#d9f99d"],
    init: (p, w, h) => { p.x = rnd(0, w); p.y = rnd(h * 0.2, h); p.size = rnd(1.5, 3.2); p.vx = rnd(-15, 15); p.vy = rnd(-15, 15); p.vr = 0; p.max = rnd(5, 9); },
    step: (p, dt, t) => { p.vx += Math.sin(t * 0.7 + p.phase) * 6 * dt; p.vy += Math.cos(t * 0.6 + p.phase) * 6 * dt; },
    draw: (ctx, p, t) => { const g = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + p.phase)); ctx.globalAlpha *= g; ctx.shadowColor = p.color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.arc(0, 0, p.size, 0, TAU); ctx.fillStyle = p.color; ctx.fill(); },
  },
};

export default function Effects({ kind, palette, burstKey, ambient, intensity = 1 }: { kind: EffectKind; palette: Palette; burstKey: number; ambient: boolean; intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef<{ parts: P[]; raf: number; last: number; spawnLeft: number; spawnUntil: number; nextAmbient: number }>({ parts: [], raf: 0, last: 0, spawnLeft: 0, spawnUntil: 0, nextAmbient: 0 });

  useEffect(() => {
    if (kind === "none" || !ref.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const spec = SPECS[kind as Kind];
    if (!spec) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d")!;
    const s = state.current;
    const colors = spec.colors(palette);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const spawn = () => {
      const p: P = { x: 0, y: 0, vx: 0, vy: 0, size: 6, rot: rnd(0, TAU), vr: 0, life: 0, max: 30, color: pick(colors), phase: rnd(0, TAU), flip: 1, alt: Math.random() };
      spec.init(p, W, H);
      s.parts.push(p);
    };

    const t0 = performance.now();
    if (burstKey > 0) {
      s.spawnLeft = Math.round(spec.count * intensity * (W < 500 ? 0.7 : 1));
      s.spawnUntil = t0 + (spec.from === "burstTop" ? 900 : spec.from === "anywhere" ? 1500 : 4500);
    }
    s.last = t0;
    s.nextAmbient = t0 + 4000;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - s.last) / 1000);
      s.last = now;
      const t = (now - t0) / 1000;
      if (s.spawnLeft > 0) {
        const remainingMs = Math.max(16, s.spawnUntil - now);
        const n = Math.max(1, Math.round((s.spawnLeft * 16) / remainingMs));
        for (let i = 0; i < n && s.spawnLeft > 0; i++, s.spawnLeft--) spawn();
      } else if (ambient && now > s.nextAmbient && s.parts.length < 40) {
        spawn();
        s.nextAmbient = now + spec.ambientEvery * rnd(0.7, 1.4);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      s.parts = s.parts.filter((p) => {
        p.life += dt;
        spec.step?.(p, dt, t);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        const out = p.y > H + 60 || p.y < -140 || (spec.from === "anywhere" && p.life > p.max);
        if (out) return false;
        const fadeIn = Math.min(1, p.life * 2.5);
        const fadeOut = spec.from === "anywhere" ? Math.min(1, (p.max - p.life) * 1.5) : 1;
        ctx.save();
        ctx.globalAlpha = 0.92 * fadeIn * fadeOut;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        spec.draw(ctx, p, t);
        ctx.restore();
        return true;
      });
      if (s.parts.length || s.spawnLeft > 0 || ambient) s.raf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(s.raf);
    s.raf = requestAnimationFrame(tick);
    const onVis = () => {
      if (document.hidden) cancelAnimationFrame(s.raf);
      else { s.last = performance.now(); s.raf = requestAnimationFrame(tick); }
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(s.raf);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [kind, burstKey, ambient, intensity, palette.petal, palette.accent, palette.primary]);

  if (kind === "none") return null;
  return <canvas ref={ref} className="fx-canvas" aria-hidden />;
}
