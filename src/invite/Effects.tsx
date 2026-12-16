import { useEffect, useRef } from "react";
import type { EffectKind, Palette } from "@shared/model";

/**
 * Canvas particle engine. One <canvas>, requestAnimationFrame, no dependencies.
 * - burst: a generous wave right after the invite opens (~5s of spawning)
 * - ambient: a gentle, sparse stream that keeps going (opt-in per invite)
 *
 * Rich shapes (petals, blooms, bubbles, balloons...) are painted once into small
 * offscreen sprites and then stamped with drawImage, so per-frame cost stays low
 * even with gradients, veins and highlights. Particles carry a depth (z) for
 * parallax and two tumble angles for a faux-3D flip.
 */

type Sprite = HTMLCanvasElement;

type P = {
  x: number; y: number; vx: number; vy: number; size: number; rot: number; vr: number;
  life: number; max: number; color: string; phase: number; flip: number; alt: number;
  z: number; // depth 0.6 (far) .. 1.25 (near)
  a: number; va: number; // tumble around the vertical axis
  b: number; vb: number; // tumble around the horizontal axis
  k: number; // variant / stage
  img?: Sprite; img2?: Sprite;
  dead?: boolean;
};

type Env = {
  w: number; h: number; dark: boolean; small: boolean; colors: string[];
  sprite: (key: string, px: number, draw: (c: CanvasRenderingContext2D, u: number) => void) => Sprite;
  emit: (init: Partial<P>) => void;
};

type Kind = Exclude<EffectKind, "none">;

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

function rgb(c: string): [number, number, number] {
  if (c[0] === "#") {
    const h = c.slice(1);
    const n = parseInt(h.length === 3 ? h.split("").map((x) => x + x).join("") : h.slice(0, 6), 16);
    if (Number.isFinite(n)) return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const m = c.match(/[\d.]+/g);
  return m && m.length >= 3 ? [+m[0], +m[1], +m[2]] : [200, 160, 90];
}
/** amt > 0 lightens towards white, amt < 0 darkens towards black. */
function shade(c: string, amt: number) {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (amt > 0 ? (255 - v) * amt : v * amt))));
  const [r, g, b] = rgb(c);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function alpha(c: string, a: number) {
  const [r, g, b] = rgb(c);
  return `rgba(${r},${g},${b},${a})`;
}
function lum(c: string) {
  const [r, g, b] = rgb(c);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

type Spec = {
  from: "top" | "bottom" | "anywhere" | "burstTop";
  count: number; // burst size
  ambientEvery: number; // ms between ambient spawns
  cap?: number; // hard particle cap (default 150)
  ambientCap?: number; // ambient stops spawning above this (default 40)
  glow?: boolean; // additive blending on dark backgrounds
  colors: (p: Palette, dark: boolean) => string[];
  init: (p: P, env: Env, burst: boolean) => void;
  step?: (p: P, dt: number, t: number, env: Env) => void;
  draw: (ctx: CanvasRenderingContext2D, p: P, t: number, env: Env) => void;
};

/* ---------- spawn helpers ---------- */
const fall = (p: P, env: Env) => { p.x = rnd(-20, env.w + 20); p.y = rnd(-90, -14); };
const rise = (p: P, env: Env) => { p.x = rnd(0, env.w); p.y = env.h + rnd(14, 90); };
/** Random depth; nearer particles are bigger, faster and more opaque. */
const depth = (p: P, lo = 0.6, hi = 1.25) => { p.z = lo + Math.pow(Math.random(), 1.4) * (hi - lo); p.size *= p.z; p.vy *= p.z; };
const stamp = (ctx: CanvasRenderingContext2D, img: Sprite | undefined, s: number) => { if (img) ctx.drawImage(img, -s, -s, s * 2, s * 2); };
/** Shared flutter used by petals / leaves: pendulum sway, with the fall slowing at the ends of each swing. */
function flutter(p: P, dt: number, t: number, amp: number, freq: number) {
  const s = Math.sin(t * freq + p.phase);
  const c = Math.cos(t * freq + p.phase);
  p.x += (s * amp + Math.sin(t * 0.27 + p.phase * 0.3) * 14) * p.z * dt;
  p.y -= Math.abs(s) * p.vy * 0.28 * dt;
  p.rot += c * 0.9 * dt;
  p.a += p.va * dt * (0.7 + 0.5 * Math.abs(c));
  p.b += p.vb * dt;
}
/** Faux-3D tumble: squash on both axes, swap to the darker underside when flipped. */
function tumble(ctx: CanvasRenderingContext2D, p: P, s: number, minX = 0.14, minY = 0.55) {
  const fx = Math.cos(p.a);
  const fy = Math.cos(p.b);
  ctx.scale(Math.max(minX, Math.abs(fx)), minY + (1 - minY) * Math.abs(fy));
  stamp(ctx, fx < 0 && p.img2 ? p.img2 : p.img, s);
}

/* ---------- sprite painters (u = half the sprite size) ---------- */
function petalPath(c: CanvasRenderingContext2D, u: number, wide = 1) {
  const w = u * wide;
  c.beginPath();
  c.moveTo(0, u * 0.94);
  c.bezierCurveTo(-w * 0.5, u * 0.74, -w * 0.98, u * 0.12, -w * 0.74, -u * 0.48);
  c.bezierCurveTo(-w * 0.56, -u * 0.92, -w * 0.14, -u * 0.98, 0, -u * 0.76);
  c.bezierCurveTo(w * 0.14, -u * 0.98, w * 0.56, -u * 0.92, w * 0.74, -u * 0.48);
  c.bezierCurveTo(w * 0.98, u * 0.12, w * 0.5, u * 0.74, 0, u * 0.94);
  c.closePath();
}
function paintPetal(c: CanvasRenderingContext2D, u: number, color: string, wide: number, back: boolean, velvet = false) {
  const base = back ? shade(color, -0.16) : color;
  petalPath(c, u, wide);
  const g = c.createLinearGradient(0, u * 0.95, 0, -u * 0.95);
  g.addColorStop(0, shade(base, velvet ? -0.5 : -0.3));
  g.addColorStop(0.08, shade(base, velvet ? -0.2 : 0.2)); // pale claw where the petal joined the flower
  g.addColorStop(0.4, base);
  g.addColorStop(1, shade(base, velvet ? 0.12 : 0.34));
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  // cupped shading: light on one flank, shadow on the other
  const s = c.createLinearGradient(-u * wide, -u * 0.2, u * wide, u * 0.2);
  s.addColorStop(0, `rgba(255,255,255,${back ? 0.08 : 0.3})`);
  s.addColorStop(0.42, "rgba(255,255,255,0)");
  s.addColorStop(0.7, "rgba(0,0,0,0)");
  s.addColorStop(1, alpha(shade(base, -0.7), velvet ? 0.5 : 0.34));
  c.fillStyle = s;
  c.fillRect(-u, -u, u * 2, u * 2);
  if (!back) {
    // rolled lip catching the light
    const lip = c.createRadialGradient(-u * 0.22 * wide, -u * 0.72, 0, -u * 0.22 * wide, -u * 0.72, u * 0.62);
    lip.addColorStop(0, `rgba(255,255,255,${velvet ? 0.22 : 0.42})`);
    lip.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = lip;
    c.fillRect(-u, -u, u * 2, u * 2);
  }
  c.strokeStyle = alpha(shade(base, back ? -0.4 : 0.65), velvet ? 0.16 : 0.24);
  c.lineWidth = Math.max(0.6, u * 0.022);
  for (let i = -2; i <= 2; i++) {
    c.beginPath();
    c.moveTo(0, u * 0.9);
    c.quadraticCurveTo(i * u * 0.2 * wide, u * 0.1, i * u * 0.33 * wide, -u * 0.62);
    c.stroke();
  }
  c.restore();
  petalPath(c, u, wide);
  c.strokeStyle = alpha(shade(base, -0.5), 0.22);
  c.lineWidth = Math.max(0.5, u * 0.02);
  c.stroke();
}
function paintRose(c: CanvasRenderingContext2D, u: number, color: string) {
  const rings: [number, number, number][] = [[0.98, 6, 0.3], [0.74, 5, 0.9], [0.5, 4, 0.2], [0.28, 3, 1.1]];
  rings.forEach(([R, n, off], ri) => {
    for (let i = 0; i < n; i++) {
      const a = off + (i * TAU) / n;
      const cx = Math.cos(a) * R * u * 0.42;
      const cy = Math.sin(a) * R * u * 0.42;
      const r = R * u * 0.6;
      const g = c.createRadialGradient(cx - Math.cos(a) * r * 0.5, cy - Math.sin(a) * r * 0.5, r * 0.1, cx, cy, r);
      g.addColorStop(0, shade(color, -0.45 + ri * 0.05));
      g.addColorStop(0.7, shade(color, -0.1 + ri * 0.06));
      g.addColorStop(1, shade(color, 0.16 + ri * 0.07));
      c.beginPath();
      c.ellipse(cx, cy, r, r * 0.86, a, 0, TAU);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = alpha(shade(color, -0.6), 0.5);
      c.lineWidth = Math.max(0.6, u * 0.025);
      c.stroke();
    }
  });
  c.beginPath();
  c.arc(0, 0, u * 0.09, 0, TAU);
  c.fillStyle = shade(color, -0.55);
  c.fill();
}
function paintMarigold(c: CanvasRenderingContext2D, u: number, color: string) {
  const rings: [number, number, number][] = [[1, 16, 0], [0.76, 13, 0.2], [0.52, 10, 0.5], [0.3, 7, 0.1]];
  rings.forEach(([R, n, off], ri) => {
    const col = shade(color, ri * 0.09 - 0.06);
    for (let i = 0; i < n; i++) {
      c.save();
      c.rotate(off + (i * TAU) / n);
      const r = R * u * 0.96;
      const hw = (Math.PI / n) * r * 1.05;
      const g = c.createLinearGradient(0, 0, r, 0);
      g.addColorStop(0, shade(col, -0.4));
      g.addColorStop(0.75, col);
      g.addColorStop(1, shade(col, 0.28));
      c.beginPath();
      c.moveTo(r * 0.2, 0);
      c.bezierCurveTo(r * 0.5, -hw, r * 0.95, -hw * 1.05, r, -hw * 0.3);
      c.lineTo(r * 0.93, 0); // ruffled notch
      c.lineTo(r, hw * 0.3);
      c.bezierCurveTo(r * 0.95, hw * 1.05, r * 0.5, hw, r * 0.2, 0);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = alpha(shade(col, -0.55), 0.35);
      c.lineWidth = Math.max(0.5, u * 0.018);
      c.stroke();
      c.restore();
    }
  });
  c.beginPath();
  c.arc(0, 0, u * 0.12, 0, TAU);
  c.fillStyle = shade(color, -0.3);
  c.fill();
}
function paintLeaf(c: CanvasRenderingContext2D, u: number, color: string, back: boolean) {
  const base = back ? shade(color, 0.18) : color;
  const path = () => {
    c.beginPath();
    c.moveTo(0, u * 0.82);
    c.bezierCurveTo(-u * 0.62, u * 0.42, -u * 0.58, -u * 0.4, u * 0.06, -u * 0.96);
    c.bezierCurveTo(u * 0.56, -u * 0.36, u * 0.5, u * 0.46, 0, u * 0.82);
    c.closePath();
  };
  path();
  const g = c.createLinearGradient(-u * 0.6, 0, u * 0.6, 0);
  g.addColorStop(0, shade(base, -0.22));
  g.addColorStop(0.5, base);
  g.addColorStop(0.52, shade(base, 0.2));
  g.addColorStop(1, shade(base, 0.02));
  c.fillStyle = g;
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = alpha(shade(base, 0.7), 0.4);
  c.lineWidth = Math.max(0.6, u * 0.03);
  c.beginPath();
  c.moveTo(0, u * 0.82);
  c.quadraticCurveTo(-u * 0.06, 0, u * 0.06, -u * 0.96);
  c.stroke();
  c.lineWidth = Math.max(0.4, u * 0.018);
  for (let i = 0; i < 5; i++) {
    const y = u * (0.55 - i * 0.3);
    c.beginPath(); c.moveTo(-u * 0.02, y); c.quadraticCurveTo(-u * 0.3, y - u * 0.12, -u * 0.6, y - u * 0.34); c.stroke();
    c.beginPath(); c.moveTo(-u * 0.02, y); c.quadraticCurveTo(u * 0.3, y - u * 0.12, u * 0.6, y - u * 0.34); c.stroke();
  }
  c.restore();
  c.strokeStyle = shade(base, -0.4);
  c.lineWidth = Math.max(0.7, u * 0.035);
  c.beginPath(); c.moveTo(0, u * 0.8); c.lineTo(-u * 0.04, u * 0.98); c.stroke();
}
function paintBubble(c: CanvasRenderingContext2D, u: number, tint: string, dark: boolean) {
  const r = u * 0.92;
  // faint body
  const body = c.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
  body.addColorStop(0, "rgba(255,255,255,0)");
  body.addColorStop(0.72, alpha(tint, dark ? 0.05 : 0.07));
  body.addColorStop(0.93, alpha(tint, dark ? 0.24 : 0.3));
  body.addColorStop(1, alpha(shade(tint, dark ? 0.5 : -0.1), 0.5));
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = body; c.fill();
  // thin-film iridescence around the rim
  const anyC = c as CanvasRenderingContext2D & { createConicGradient?: (a: number, x: number, y: number) => CanvasGradient };
  if (anyC.createConicGradient) {
    const k = anyC.createConicGradient(-0.6, 0, 0);
    const stops = ["#ff7ac8", "#ffd86b", "#7df2c0", "#6bc8ff", "#b08cff", "#ff7ac8"];
    stops.forEach((s, i) => k.addColorStop(i / (stops.length - 1), alpha(s, dark ? 0.85 : 0.75)));
    const tmp = document.createElement("canvas");
    tmp.width = tmp.height = Math.ceil(u * 2);
    const tc = tmp.getContext("2d");
    if (tc) {
      tc.translate(u, u);
      tc.fillStyle = k; tc.fillRect(-u, -u, u * 2, u * 2);
      const fade = tc.createRadialGradient(0, 0, r * 0.74, 0, 0, r);
      fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(0.75, "rgba(0,0,0,.55)"); fade.addColorStop(1, "rgba(0,0,0,1)");
      tc.globalCompositeOperation = "destination-in";
      tc.beginPath(); tc.arc(0, 0, r, 0, TAU); tc.fillStyle = fade; tc.fill();
      c.drawImage(tmp, -u, -u);
    }
  }
  c.beginPath(); c.arc(0, 0, r - 0.5, 0, TAU);
  c.strokeStyle = dark ? "rgba(255,255,255,.55)" : alpha(shade(tint, -0.25), 0.45);
  c.lineWidth = Math.max(0.7, u * 0.025); c.stroke();
  // window highlight + bounce light
  c.save(); c.rotate(-0.75);
  const hl = c.createLinearGradient(0, -r * 0.8, 0, -r * 0.45);
  hl.addColorStop(0, "rgba(255,255,255,.95)"); hl.addColorStop(1, "rgba(255,255,255,.1)");
  c.beginPath(); c.ellipse(0, -r * 0.62, r * 0.34, r * 0.14, 0, 0, TAU); c.fillStyle = hl; c.fill();
  c.restore();
  c.beginPath(); c.arc(-r * 0.28, -r * 0.3, r * 0.05, 0, TAU); c.fillStyle = "rgba(255,255,255,.9)"; c.fill();
  c.save(); c.rotate(2.4);
  c.beginPath(); c.ellipse(0, -r * 0.7, r * 0.3, r * 0.07, 0, 0, TAU); c.fillStyle = "rgba(255,255,255,.35)"; c.fill();
  c.restore();
}
function starPath(c: CanvasRenderingContext2D, s: number, points = 4, inner = 0.32) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 ? s * inner : s;
    const a = (i * Math.PI) / points - Math.PI / 2;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
}
/** A lens-flare style glint: soft halo, a concave 4-point star and hairline rays. */
function paintGlint(c: CanvasRenderingContext2D, u: number, color: string, halo = 0.5) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, u);
  g.addColorStop(0, alpha(color, halo)); g.addColorStop(0.35, alpha(color, halo * 0.3)); g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g; c.fillRect(-u, -u, u * 2, u * 2);
  c.fillStyle = color;
  c.beginPath();
  const r = u * 0.92, k = u * 0.09;
  c.moveTo(0, -r); c.quadraticCurveTo(k, -k, r, 0); c.quadraticCurveTo(k, k, 0, r); c.quadraticCurveTo(-k, k, -r, 0); c.quadraticCurveTo(-k, -k, 0, -r);
  c.fill();
  c.save(); c.rotate(Math.PI / 4); c.globalAlpha = 0.7;
  c.beginPath();
  const r2 = u * 0.42, k2 = u * 0.05;
  c.moveTo(0, -r2); c.quadraticCurveTo(k2, -k2, r2, 0); c.quadraticCurveTo(k2, k2, 0, r2); c.quadraticCurveTo(-k2, k2, -r2, 0); c.quadraticCurveTo(-k2, -k2, 0, -r2);
  c.fill(); c.restore();
  c.beginPath(); c.arc(0, 0, u * 0.1, 0, TAU); c.fillStyle = shade(color, 0.7); c.fill();
}
function paintGlow(c: CanvasRenderingContext2D, u: number, color: string, core = 0.22) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, u);
  g.addColorStop(0, shade(color, 0.6)); g.addColorStop(core, alpha(color, 0.85)); g.addColorStop(core * 2.2, alpha(color, 0.25)); g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g; c.fillRect(-u, -u, u * 2, u * 2);
}
function heartPath(c: CanvasRenderingContext2D, s: number) {
  c.beginPath();
  c.moveTo(0, s * 0.86);
  c.bezierCurveTo(-s * 1.25, s * 0.02, -s * 0.72, -s * 0.98, 0, -s * 0.36);
  c.bezierCurveTo(s * 0.72, -s * 0.98, s * 1.25, s * 0.02, 0, s * 0.86);
  c.closePath();
}
function paintHeart(c: CanvasRenderingContext2D, u: number, color: string) {
  const s = u * 0.9;
  heartPath(c, s);
  const g = c.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.05, 0, 0, s * 1.15);
  g.addColorStop(0, shade(color, 0.5)); g.addColorStop(0.45, color); g.addColorStop(1, shade(color, -0.35));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.rotate(-0.5);
  c.beginPath(); c.ellipse(-s * 0.2, -s * 0.5, s * 0.3, s * 0.13, 0, 0, TAU);
  c.fillStyle = "rgba(255,255,255,.55)"; c.fill();
  c.restore();
}
function paintBalloon(c: CanvasRenderingContext2D, u: number, color: string) {
  const rx = u * 0.7, ry = u * 0.86, cy = -u * 0.1;
  c.beginPath();
  c.moveTo(0, cy + ry);
  c.bezierCurveTo(-rx * 0.75, cy + ry * 0.82, -rx, cy + ry * 0.3, -rx, cy - ry * 0.08);
  c.bezierCurveTo(-rx, cy - ry * 0.68, -rx * 0.56, cy - ry, 0, cy - ry);
  c.bezierCurveTo(rx * 0.56, cy - ry, rx, cy - ry * 0.68, rx, cy - ry * 0.08);
  c.bezierCurveTo(rx, cy + ry * 0.3, rx * 0.75, cy + ry * 0.82, 0, cy + ry);
  c.closePath();
  const g = c.createRadialGradient(-rx * 0.38, cy - ry * 0.42, rx * 0.08, -rx * 0.1, cy - ry * 0.1, rx * 1.5);
  g.addColorStop(0, shade(color, 0.62)); g.addColorStop(0.28, shade(color, 0.12)); g.addColorStop(0.62, color); g.addColorStop(1, shade(color, -0.42));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  // rim light on the shadow side + soft gloss
  const rim = c.createRadialGradient(0, cy, rx * 0.75, 0, cy, rx * 1.12);
  rim.addColorStop(0, "rgba(255,255,255,0)"); rim.addColorStop(1, alpha(shade(color, 0.7), 0.35));
  c.fillStyle = rim; c.fillRect(-u, -u, u * 2, u * 2);
  c.rotate(-0.55);
  c.beginPath(); c.ellipse(-rx * 0.1, cy - ry * 0.56, rx * 0.16, ry * 0.3, 0, 0, TAU); c.fillStyle = "rgba(255,255,255,.5)"; c.fill();
  c.restore();
  // knot
  c.beginPath(); c.moveTo(-u * 0.07, cy + ry - u * 0.01); c.lineTo(u * 0.07, cy + ry - u * 0.01); c.lineTo(u * 0.1, cy + ry + u * 0.1); c.lineTo(-u * 0.1, cy + ry + u * 0.1); c.closePath();
  c.fillStyle = shade(color, -0.3); c.fill();
}
function paintLantern(c: CanvasRenderingContext2D, u: number, color: string) {
  const top = -u * 0.62, bot = u * 0.58, wt = u * 0.5, wb = u * 0.34;
  c.beginPath();
  c.moveTo(-wt * 0.8, top);
  c.quadraticCurveTo(0, top - u * 0.22, wt * 0.8, top);
  c.bezierCurveTo(wt * 1.25, top + u * 0.3, wb * 1.3, bot - u * 0.3, wb, bot);
  c.lineTo(-wb, bot);
  c.bezierCurveTo(-wb * 1.3, bot - u * 0.3, -wt * 1.25, top + u * 0.3, -wt * 0.8, top);
  c.closePath();
  const g = c.createRadialGradient(0, bot - u * 0.1, u * 0.05, 0, u * 0.05, u * 1.05);
  g.addColorStop(0, "#fff6cf"); g.addColorStop(0.25, shade(color, 0.45)); g.addColorStop(0.6, color); g.addColorStop(1, shade(color, -0.4));
  c.fillStyle = g; c.fill();
  c.save(); c.clip();
  c.strokeStyle = alpha(shade(color, -0.55), 0.3); c.lineWidth = Math.max(0.5, u * 0.02);
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * wt * 0.4, top - u * 0.1); c.quadraticCurveTo(i * wt * 0.62, 0, i * wb * 0.5, bot); c.stroke(); }
  c.restore();
  c.fillStyle = shade(color, -0.55);
  c.fillRect(-wb, bot - u * 0.02, wb * 2, u * 0.07);
}
function paintDiya(c: CanvasRenderingContext2D, u: number, clay: string) {
  // bowl
  c.beginPath();
  c.moveTo(-u * 0.8, u * 0.22);
  c.quadraticCurveTo(-u * 0.55, u * 0.86, 0, u * 0.86);
  c.quadraticCurveTo(u * 0.55, u * 0.86, u * 0.8, u * 0.22);
  c.quadraticCurveTo(u * 0.95, u * 0.16, u * 0.98, u * 0.04); // spout
  c.quadraticCurveTo(u * 0.6, u * 0.34, 0, u * 0.34);
  c.quadraticCurveTo(-u * 0.55, u * 0.34, -u * 0.8, u * 0.22);
  c.closePath();
  const g = c.createLinearGradient(0, u * 0.2, 0, u * 0.9);
  g.addColorStop(0, shade(clay, 0.25)); g.addColorStop(0.5, clay); g.addColorStop(1, shade(clay, -0.45));
  c.fillStyle = g; c.fill();
  // oil surface
  c.beginPath(); c.ellipse(0, u * 0.25, u * 0.72, u * 0.12, 0, 0, TAU);
  c.fillStyle = shade(clay, -0.35); c.fill();
  c.strokeStyle = "#f3c969"; c.lineWidth = Math.max(0.8, u * 0.045); c.stroke();
  c.fillStyle = "#f6d98b";
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * u * 0.24, u * 0.56 + Math.abs(i) * -u * 0.04, u * 0.04, 0, TAU); c.fill(); }
}
function flame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, flick: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.9 + flick * 0.12, 0.86 + flick * 0.3);
  const g = ctx.createLinearGradient(0, 0, 0, -s * 2);
  g.addColorStop(0, "#fff7d6"); g.addColorStop(0.35, "#ffd25e"); g.addColorStop(1, "rgba(255,120,30,.85)");
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-s * 0.85, -s * 0.5, -s * 0.3, -s * 1.3, 0, -s * 2);
  ctx.bezierCurveTo(s * 0.3, -s * 1.3, s * 0.85, -s * 0.5, 0, 0);
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
}
function paintWing(c: CanvasRenderingContext2D, u: number, color: string) {
  // right-hand pair of wings; body axis is x = -u*0.9
  const x0 = -u * 0.9;
  const fore = () => { c.beginPath(); c.moveTo(x0, -u * 0.05); c.bezierCurveTo(x0 + u * 0.3, -u * 0.95, x0 + u * 1.5, -u * 1.05, x0 + u * 1.78, -u * 0.5); c.bezierCurveTo(x0 + u * 1.9, -u * 0.12, x0 + u * 1.1, u * 0.12, x0, u * 0.05); c.closePath(); };
  const hind = () => { c.beginPath(); c.moveTo(x0, u * 0.02); c.bezierCurveTo(x0 + u * 0.9, u * 0.02, x0 + u * 1.45, u * 0.3, x0 + u * 1.2, u * 0.74); c.bezierCurveTo(x0 + u * 0.9, u * 1.05, x0 + u * 0.3, u * 0.8, x0, u * 0.14); c.closePath(); };
  const g = c.createRadialGradient(x0, 0, u * 0.1, x0, 0, u * 1.9);
  g.addColorStop(0, shade(color, 0.55)); g.addColorStop(0.45, color); g.addColorStop(0.85, shade(color, -0.25)); g.addColorStop(1, shade(color, -0.7));
  for (const shape of [hind, fore]) {
    shape(); c.fillStyle = g; c.fill();
    c.strokeStyle = shade(color, -0.72); c.lineWidth = Math.max(0.8, u * 0.07); c.stroke();
    c.save(); c.clip();
    c.strokeStyle = alpha(shade(color, -0.7), 0.4); c.lineWidth = Math.max(0.4, u * 0.025);
    for (let i = 0; i < 6; i++) { const a = -1.1 + i * 0.42; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + Math.cos(a) * u * 2, Math.sin(a) * u * 2); c.stroke(); }
    c.restore();
  }
  c.fillStyle = "rgba(255,255,255,.85)";
  ([[1.5, -0.62, 0.06], [1.32, -0.76, 0.045], [1.62, -0.42, 0.04], [1.08, 0.72, 0.05]] as const).forEach(([x, y, r]) => { c.beginPath(); c.arc(x0 + u * x, u * y, u * r, 0, TAU); c.fill(); });
}
function paintFlake(c: CanvasRenderingContext2D, u: number, color: string) {
  c.strokeStyle = color; c.lineCap = "round"; c.lineWidth = Math.max(1, u * 0.09);
  for (let i = 0; i < 6; i++) {
    c.save(); c.rotate((i * TAU) / 6);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -u * 0.9);
    c.moveTo(0, -u * 0.45); c.lineTo(-u * 0.2, -u * 0.64); c.moveTo(0, -u * 0.45); c.lineTo(u * 0.2, -u * 0.64);
    c.moveTo(0, -u * 0.68); c.lineTo(-u * 0.13, -u * 0.82); c.moveTo(0, -u * 0.68); c.lineTo(u * 0.13, -u * 0.82);
    c.stroke(); c.restore();
  }
}
function paintSoft(c: CanvasRenderingContext2D, u: number, color: string, hard = 0.45) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, u);
  g.addColorStop(0, color); g.addColorStop(hard, alpha(color, 0.9)); g.addColorStop(1, alpha(color, 0));
  c.fillStyle = g; c.fillRect(-u, -u, u * 2, u * 2);
}

const GOLD_DARKBG = ["#f6d67a", "#e9b949", "#fff1c1", "#d4a437", "#ffe9a8"];
const GOLD_LIGHTBG = ["#c9952b", "#b07d1a", "#dcae45", "#a8721a", "#e2bb5c"];
const FESTIVE = ["#ff5a7a", "#ffc94d", "#4cc9f0", "#7ae582", "#c77dff", "#ff8fab", "#ffd166"];

const SPECS: Record<Kind, Spec> = {
  petals: {
    from: "top", count: 64, ambientEvery: 850,
    colors: (p) => [p.petal, p.petal, shade(p.petal, 0.3), shade(p.petal, 0.55), shade(p.petal, -0.12)],
    init: (p, env) => {
      fall(p, env); p.size = rnd(8, 14); p.vy = rnd(42, 80); p.vx = rnd(-14, 14); p.vr = rnd(-0.7, 0.7); p.va = rnd(1.2, 3) * (p.alt < 0.5 ? -1 : 1); p.vb = rnd(0.6, 1.8); depth(p);
      const wide = p.alt > 0.6 ? 0.72 : 1;
      p.img = env.sprite(`pt${p.color}${wide}f`, 72, (c, u) => paintPetal(c, u, p.color, wide, false));
      p.img2 = env.sprite(`pt${p.color}${wide}b`, 72, (c, u) => paintPetal(c, u, p.color, wide, true));
    },
    step: (p, dt, t) => flutter(p, dt, t, 34, 1.25),
    draw: (ctx, p) => tumble(ctx, p, p.size),
  },
  roses: {
    from: "top", count: 54, ambientEvery: 950,
    colors: () => ["#8e0f1f", "#b3122b", "#c81d3a", "#7a0c1a", "#d6334f", "#a80f2b"],
    init: (p, env) => {
      fall(p, env); p.vx = rnd(-16, 16); p.vr = rnd(-0.6, 0.6); p.va = rnd(1, 2.6) * (p.alt < 0.5 ? -1 : 1); p.vb = rnd(0.5, 1.5);
      if (p.alt > 0.9) { // an occasional whole bloom
        p.k = 1; p.size = rnd(13, 19); p.vy = rnd(70, 105); p.vr = rnd(-1.2, 1.2); depth(p, 0.8, 1.15);
        p.img = env.sprite(`rb${p.color}`, 96, (c, u) => paintRose(c, u, p.color));
      } else {
        p.size = rnd(10, 17); p.vy = rnd(46, 88); depth(p);
        p.img = env.sprite(`rp${p.color}f`, 80, (c, u) => paintPetal(c, u, p.color, 1.04, false, true));
        p.img2 = env.sprite(`rp${p.color}b`, 80, (c, u) => paintPetal(c, u, p.color, 1.04, true, true));
      }
    },
    step: (p, dt, t) => { if (p.k) { p.x += Math.sin(t * 0.9 + p.phase) * 12 * dt; p.b += p.vb * dt; } else flutter(p, dt, t, 36, 1.1); },
    draw: (ctx, p) => { if (p.k) { ctx.scale(1, 0.8 + 0.2 * Math.cos(p.b)); stamp(ctx, p.img, p.size); } else tumble(ctx, p, p.size); },
  },
  marigold: {
    from: "top", count: 44, ambientEvery: 1100,
    colors: () => ["#f59e0b", "#f97316", "#fbbf24", "#ea580c", "#f8b011"],
    init: (p, env) => {
      fall(p, env); p.vx = rnd(-12, 12); p.va = rnd(0.8, 2.2); p.vb = rnd(0.6, 1.6);
      if (p.alt > 0.55) { // loose petals from a broken garland
        p.k = 1; p.size = rnd(5, 8); p.vy = rnd(45, 80); p.vr = rnd(-1, 1); depth(p);
        p.img = env.sprite(`mp${p.color}f`, 48, (c, u) => paintPetal(c, u, p.color, 0.5, false));
        p.img2 = env.sprite(`mp${p.color}b`, 48, (c, u) => paintPetal(c, u, p.color, 0.5, true));
      } else {
        p.size = rnd(9, 14); p.vy = rnd(60, 100); p.vr = rnd(-2, 2); depth(p, 0.75, 1.2);
        p.img = env.sprite(`mg${p.color}`, 96, (c, u) => paintMarigold(c, u, p.color));
      }
    },
    step: (p, dt, t) => { if (p.k) flutter(p, dt, t, 30, 1.4); else { p.x += Math.sin(t * 1.1 + p.phase) * 14 * dt; p.b += p.vb * dt; } },
    draw: (ctx, p) => { if (p.k) tumble(ctx, p, p.size); else { ctx.scale(1, 0.72 + 0.28 * Math.abs(Math.cos(p.b))); stamp(ctx, p.img, p.size); } },
  },
  leaves: {
    from: "top", count: 38, ambientEvery: 1300,
    colors: (p) => [p.primary, shade(p.primary, 0.25), "#7a9a5a", "#a3b86c", "#5f8552"],
    init: (p, env) => {
      fall(p, env); p.size = rnd(10, 16); p.vy = rnd(34, 66); p.vx = rnd(-18, 18); p.vr = rnd(-0.8, 0.8); p.va = rnd(0.9, 2.2) * (p.alt < 0.5 ? -1 : 1); p.vb = rnd(0.5, 1.4); depth(p);
      p.img = env.sprite(`lf${p.color}f`, 72, (c, u) => paintLeaf(c, u, p.color, false));
      p.img2 = env.sprite(`lf${p.color}b`, 72, (c, u) => paintLeaf(c, u, p.color, true));
    },
    step: (p, dt, t) => flutter(p, dt, t, 46, 0.95),
    draw: (ctx, p) => tumble(ctx, p, p.size, 0.12, 0.6),
  },
  bubbles: {
    from: "bottom", count: 38, ambientEvery: 700,
    colors: (p) => [p.petal, p.accent, "#9fd8ff", "#ffc2e2"],
    init: (p, env) => {
      rise(p, env); p.size = Math.pow(Math.random(), 1.6) * 20 + 6; p.vy = -rnd(28, 60) * (0.7 + 10 / (p.size + 10)); p.vx = 0; p.vr = rnd(-0.2, 0.2); p.rot = rnd(-0.3, 0.3);
      p.img = env.sprite(`bb${p.color}${env.dark}`, 128, (c, u) => paintBubble(c, u, p.color, env.dark));
    },
    step: (p, dt, t) => { p.x += (Math.sin(t * 1.3 + p.phase) * 20 + Math.sin(t * 0.4 + p.phase * 2) * 10) * dt; },
    draw: (ctx, p, t) => { const w = Math.sin(t * 3.2 + p.phase) * 0.045; ctx.scale(1 + w, 1 - w); stamp(ctx, p.img, p.size); },
  },
  stars: {
    from: "anywhere", count: 60, ambientEvery: 380, ambientCap: 46, glow: true,
    colors: (p, dark) => (dark ? [p.petal, p.accent, "#ffffff", "#fff3c9"] : [p.accent, shade(p.accent, -0.2), shade(p.petal, -0.15), "#c9a24a"]),
    init: (p, env) => {
      p.x = rnd(0, env.w); p.y = rnd(0, env.h); p.vx = 0; p.vy = rnd(-3, 3); p.vr = rnd(-0.25, 0.25);
      if (p.alt > 0.95) { // shooting star
        p.k = 2; p.x = rnd(-40, env.w * 0.6); p.y = rnd(0, env.h * 0.4); p.vx = rnd(280, 460); p.vy = p.vx * rnd(0.3, 0.55); p.size = rnd(2, 3); p.max = rnd(0.9, 1.5); p.rot = Math.atan2(p.vy, p.vx); p.vr = 0;
      } else if (p.alt > 0.45) {
        p.k = 0; p.size = rnd(4, 10); p.max = rnd(3, 6); p.rot = rnd(-0.2, 0.2);
        p.img = env.sprite(`st${p.color}`, 64, (c, u) => paintGlint(c, u, p.color, env.dark ? 0.5 : 0.28));
      } else {
        p.k = 1; p.size = rnd(1.5, 3.5); p.max = rnd(3, 7);
        p.img = env.sprite(`sd${p.color}`, 32, (c, u) => paintGlow(c, u, p.color, 0.3));
      }
    },
    draw: (ctx, p, t) => {
      if (p.k === 2) {
        const len = 90;
        const g = ctx.createLinearGradient(0, 0, -len, 0);
        g.addColorStop(0, p.color); g.addColorStop(1, alpha(p.color, 0));
        ctx.strokeStyle = g; ctx.lineWidth = p.size; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-len, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, p.size * 0.9, 0, TAU); ctx.fillStyle = shade(p.color, 0.6); ctx.fill();
        return;
      }
      const tw = 0.5 + 0.5 * Math.sin(t * (p.k ? 2.2 : 3.4) + p.phase);
      const tw2 = tw * tw * (3 - 2 * tw);
      ctx.globalAlpha *= 0.15 + 0.85 * tw2;
      stamp(ctx, p.img, p.size * (0.6 + tw2 * 0.6));
    },
  },
  sparkles: {
    from: "top", count: 60, ambientEvery: 480, glow: true,
    colors: (p, dark) => (dark ? [p.accent, p.petal, "#fff6d5", "#ffd86b"] : [p.accent, shade(p.accent, -0.15), "#d9a93f", shade(p.petal, -0.1)]),
    init: (p, env) => {
      fall(p, env); p.vy = rnd(22, 52); p.vx = rnd(-8, 8); p.vr = rnd(-0.8, 0.8);
      if (p.alt > 0.4) { p.k = 0; p.size = rnd(4, 9); p.img = env.sprite(`sg${p.color}`, 64, (c, u) => paintGlint(c, u, p.color, env.dark ? 0.45 : 0.25)); }
      else { p.k = 1; p.size = rnd(1.6, 3.4); p.img = env.sprite(`ss${p.color}`, 32, (c, u) => paintGlow(c, u, p.color, 0.3)); }
      depth(p);
    },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.1 + p.phase) * 12 * dt; },
    draw: (ctx, p, t) => { const tw = 0.5 + 0.5 * Math.sin(t * 5.5 + p.phase); ctx.globalAlpha *= 0.25 + 0.75 * tw * tw; stamp(ctx, p.img, p.size * (0.65 + tw * 0.5)); },
  },
  confetti: {
    from: "burstTop", count: 150, ambientEvery: 420, cap: 190,
    colors: (p) => [p.primary, p.accent, p.petal, "#f2c94c", "#56ccf2", "#eb5757", "#6fcf97", "#bb6bd9"],
    init: (p, env, burst) => {
      p.size = rnd(5, 9); p.vr = rnd(-5, 5); p.va = rnd(4, 11) * (p.alt < 0.5 ? -1 : 1); p.vb = rnd(2, 6); p.z = rnd(0.7, 1.2); p.size *= p.z;
      p.k = p.alt > 0.86 ? 2 : p.alt > 0.68 ? 1 : 0; // streamer / disc / paper
      if (burst) { // two cannons, one from each side
        const side = Math.random() < 0.5 ? -1 : 1;
        p.x = side < 0 ? -12 : env.w + 12; p.y = env.h * rnd(0.3, 0.62);
        const sp = rnd(0.45, 1) * Math.min(900, 340 + env.w * 0.55);
        const a = rnd(0.5, 1.25);
        p.vx = -side * Math.cos(a) * sp; p.vy = -Math.sin(a) * sp * 1.05;
      } else { p.x = rnd(0, env.w); p.y = rnd(-60, -10); p.vx = rnd(-30, 30); p.vy = rnd(40, 120); }
    },
    step: (p, dt, t) => {
      p.vy += 620 * dt; const term = 135 * p.z; if (p.vy > term) p.vy += (term - p.vy) * Math.min(1, 5 * dt);
      p.vx *= 1 - Math.min(1, 1.5 * dt); p.x += Math.sin(t * 3.4 + p.phase) * 26 * dt; p.a += p.va * dt; p.b += p.vb * dt;
    },
    draw: (ctx, p) => {
      const f = Math.cos(p.a);
      ctx.fillStyle = f < 0 ? shade(p.color, -0.28) : p.color;
      if (p.k === 2) {
        ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = p.size * 0.32; ctx.lineCap = "round";
        ctx.beginPath();
        for (let i = 0; i <= 8; i++) { const yy = (i - 4) * p.size * 0.5; const xx = Math.sin(i * 1.1 + p.a) * p.size * 0.5; if (i) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }
        ctx.stroke();
      } else if (p.k === 1) {
        ctx.scale(Math.max(0.12, Math.abs(f)), 1); ctx.beginPath(); ctx.arc(0, 0, p.size * 0.5, 0, TAU); ctx.fill();
      } else {
        ctx.scale(Math.max(0.1, Math.abs(f)), 0.5 + 0.5 * Math.abs(Math.cos(p.b)));
        ctx.fillRect(-p.size * 0.38, -p.size * 0.62, p.size * 0.76, p.size * 1.24);
        ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.fillRect(-p.size * 0.38, -p.size * 0.62, p.size * 0.76, p.size * 0.4);
      }
    },
  },
  balloons: {
    from: "bottom", count: 16, ambientEvery: 2400, ambientCap: 10,
    colors: (p) => [p.primary, p.accent, p.petal, "#eb5757", "#56ccf2", "#f2c94c"],
    init: (p, env) => {
      rise(p, env); p.y += 40; p.size = rnd(20, 32); p.vy = -rnd(52, 92); p.vx = rnd(-6, 6); p.vr = 0; depth(p, 0.7, 1.15);
      p.img = env.sprite(`bl${p.color}`, 128, (c, u) => paintBalloon(c, u, p.color));
    },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.1 + p.phase) * 18 * dt; p.rot = Math.sin(t * 1.3 + p.phase) * 0.13; },
    draw: (ctx, p, t) => {
      const s = p.size, y0 = s * 0.86;
      ctx.strokeStyle = stringColor(p.color); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(0, y0);
      const sw = Math.sin(t * 2.2 + p.phase) * s * 0.3;
      ctx.bezierCurveTo(sw, y0 + s * 0.7, -sw, y0 + s * 1.4, sw * 0.5, y0 + s * 2.2);
      ctx.stroke();
      stamp(ctx, p.img, s);
    },
  },
  hearts: {
    from: "bottom", count: 34, ambientEvery: 900,
    colors: (p) => [p.petal, p.primary, shade(p.petal, 0.3), "#e63e6d", "#ff7096"],
    init: (p, env) => {
      rise(p, env); p.size = rnd(8, 16); p.vy = -rnd(38, 78); p.vx = 0; p.vr = 0; p.va = rnd(0.6, 1.6); depth(p);
      p.img = env.sprite(`ht${p.color}`, 72, (c, u) => paintHeart(c, u, p.color));
    },
    step: (p, dt, t) => { p.x += Math.sin(t * 1.4 + p.phase) * 26 * dt; p.rot = Math.sin(t * 1.8 + p.phase) * 0.28; p.a += p.va * dt; },
    draw: (ctx, p, t) => { const beat = 1 + 0.07 * Math.sin(t * 5 + p.phase); ctx.scale(beat * (0.72 + 0.28 * Math.abs(Math.cos(p.a))), beat); stamp(ctx, p.img, p.size); },
  },
  snow: {
    from: "top", count: 90, ambientEvery: 240, ambientCap: 60,
    colors: (_p, dark) => (dark ? ["#ffffff", "#f3f7ff", "#e8f0ff"] : ["#b9cbe6", "#a9bedd", "#cddaf0"]),
    init: (p, env) => {
      fall(p, env); p.size = rnd(1.6, 4.6); p.vy = rnd(24, 58); p.vx = rnd(-8, 8); p.vr = rnd(-0.6, 0.6); depth(p);
      if (p.size > 3.6) { p.k = 1; p.size *= 1.9; p.img = env.sprite(`sf${p.color}`, 48, (c, u) => paintFlake(c, u, p.color)); }
      else p.img = env.sprite(`sn${p.color}`, 24, (c, u) => paintSoft(c, u, p.color, 0.4));
    },
    step: (p, dt, t) => { p.x += (Math.sin(t * 0.8 + p.phase) * 18 + Math.sin(t * 0.21) * 12) * dt; },
    draw: (ctx, p) => stamp(ctx, p.img, p.k ? p.size : p.size * 1.5),
  },
  lanterns: {
    from: "bottom", count: 14, ambientEvery: 2400, ambientCap: 10,
    colors: () => ["#ffb347", "#ff9f1c", "#ffc46b", "#ff8a3d"],
    init: (p, env) => {
      rise(p, env); p.size = rnd(15, 25); p.vy = -rnd(26, 48); p.vx = rnd(-6, 6); p.vr = 0; depth(p, 0.55, 1.15);
      p.img = env.sprite(`ln${p.color}`, 112, (c, u) => paintLantern(c, u, p.color));
      p.img2 = env.sprite("lnglow", 96, (c, u) => paintSoft(c, u, "rgb(255,176,74)", 0.1));
    },
    step: (p, dt, t) => { p.x += Math.sin(t * 0.6 + p.phase) * 10 * dt; p.rot = Math.sin(t + p.phase) * 0.07; },
    draw: (ctx, p, t, env) => {
      const flick = 0.82 + 0.18 * Math.sin(t * 9 + p.phase) * Math.sin(t * 5.3 + p.phase * 2);
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * (env.dark ? 0.6 : 0.4) * flick;
      stamp(ctx, p.img2, p.size * 2.3);
      ctx.globalAlpha = a;
      stamp(ctx, p.img, p.size);
      flame(ctx, 0, p.size * 0.5, p.size * 0.09, flick);
    },
  },
  fireflies: {
    from: "anywhere", count: 40, ambientEvery: 480, glow: true,
    colors: (p, dark) => (dark ? ["#f7f3a1", p.accent, "#d9f99d", "#ffe98a"] : ["#c9a227", shade(p.accent, -0.1), "#a8b63a"]),
    init: (p, env) => {
      p.x = rnd(0, env.w); p.y = rnd(env.h * 0.15, env.h); p.size = rnd(1.8, 3.4); p.vx = rnd(-14, 14); p.vy = rnd(-14, 14); p.vr = 0; p.max = rnd(5, 9);
      p.img = env.sprite(`ff${p.color}`, 48, (c, u) => paintGlow(c, u, p.color, 0.14));
    },
    step: (p, dt, t) => { p.vx += Math.sin(t * 0.7 + p.phase) * 9 * dt; p.vy += Math.cos(t * 0.6 + p.phase * 1.7) * 9 * dt; },
    draw: (ctx, p, t) => { const g = Math.max(0, Math.sin(t * 2.2 + p.phase)); ctx.globalAlpha *= 0.2 + 0.8 * g * g; stamp(ctx, p.img, p.size * (3 + g * 1.6)); },
  },
  butterflies: {
    from: "bottom", count: 14, ambientEvery: 2200, ambientCap: 9,
    colors: (p) => [p.petal, p.accent, shade(p.petal, 0.25), "#f4a261", "#7fb7e6"],
    init: (p, env, burst) => {
      p.size = rnd(8, 13); p.z = rnd(0.75, 1.15); p.size *= p.z; p.vr = 0;
      const fromSide = Math.random() < 0.45;
      if (fromSide) { const left = Math.random() < 0.5; p.x = left ? -24 : env.w + 24; p.y = rnd(env.h * 0.25, env.h * 0.95); p.b = left ? rnd(-0.6, -0.1) : Math.PI + rnd(0.1, 0.6); }
      else { p.x = rnd(env.w * 0.05, env.w * 0.95); p.y = env.h + rnd(20, burst ? 160 : 60); p.b = -Math.PI / 2 + rnd(-0.7, 0.7); }
      p.a = rnd(46, 78); // cruising speed
      p.va = rnd(10, 15); // wing-beat rate
      p.img = env.sprite(`bf${p.color}`, 96, (c, u) => { c.scale(0.94, 0.94); c.translate(-u * 0.1, 0); paintWing(c, u, p.color); });
    },
    step: (p, dt, t) => {
      p.b += (Math.sin(t * 1.5 + p.phase) * 1.5 + Math.sin(t * 0.43 + p.phase * 2) * 0.5) * dt;
      const bob = Math.sin(t * p.va + p.phase);
      p.vx = Math.cos(p.b) * p.a; p.vy = Math.sin(p.b) * p.a - 14 + bob * 16;
      p.rot = Math.atan2(Math.sin(p.b) * p.a - 14, p.vx) + Math.PI / 2;
    },
    draw: (ctx, p, t) => {
      const f = 0.12 + 0.88 * Math.abs(Math.sin(t * p.va * 0.5 + p.phase));
      const s = p.size * 1.1;
      for (const side of [1, -1]) { ctx.save(); ctx.scale(side * f, 1); if (p.img) ctx.drawImage(p.img, 0, -s, s * 2, s * 2); ctx.restore(); }
      ctx.fillStyle = "#2a1c14";
      ctx.beginPath(); ctx.ellipse(0, 0, p.size * 0.1, p.size * 0.62, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#2a1c14"; ctx.lineWidth = 0.7;
      ctx.beginPath(); ctx.moveTo(0, -p.size * 0.55); ctx.quadraticCurveTo(-p.size * 0.2, -p.size * 0.95, -p.size * 0.34, -p.size * 1.02);
      ctx.moveTo(0, -p.size * 0.55); ctx.quadraticCurveTo(p.size * 0.2, -p.size * 0.95, p.size * 0.34, -p.size * 1.02); ctx.stroke();
    },
  },
  "gold-dust": {
    from: "anywhere", count: 110, ambientEvery: 160, cap: 170, ambientCap: 90, glow: true,
    colors: (p, dark) => (dark ? [...GOLD_DARKBG, p.accent] : GOLD_LIGHTBG),
    init: (p, env) => {
      p.x = rnd(0, env.w); p.y = rnd(-10, env.h); p.vx = rnd(-6, 6); p.vy = rnd(4, 20); p.vr = rnd(-0.5, 0.5); p.max = rnd(3.5, 8);
      if (p.alt > 0.93) { p.k = 2; p.size = rnd(8, 16); p.img = env.sprite(`gb${p.color}`, 64, (c, u) => paintSoft(c, u, p.color, 0.72)); }
      else if (p.alt > 0.72) { p.k = 1; p.size = rnd(3.5, 7); p.img = env.sprite(`gg${p.color}`, 64, (c, u) => paintGlint(c, u, p.color, env.dark ? 0.4 : 0.2)); }
      else { p.k = 0; p.size = rnd(1, 2.6); p.img = env.sprite(`gd${p.color}`, 24, (c, u) => paintGlow(c, u, p.color, 0.34)); }
    },
    step: (p, dt, t) => { p.x += Math.sin(t * 0.7 + p.phase) * 9 * dt; p.y += Math.cos(t * 0.5 + p.phase) * 5 * dt; },
    draw: (ctx, p, t) => {
      if (p.k === 2) { ctx.globalAlpha *= 0.16 + 0.08 * Math.sin(t * 1.2 + p.phase); stamp(ctx, p.img, p.size); return; }
      const tw = 0.5 + 0.5 * Math.sin(t * (p.k ? 4.2 : 6.5) + p.phase);
      ctx.globalAlpha *= 0.2 + 0.8 * tw * tw;
      stamp(ctx, p.img, p.size * (p.k ? 0.6 + tw * 0.5 : 1.6));
    },
  },
  fireworks: {
    from: "anywhere", count: 7, ambientEvery: 1500, cap: 300, ambientCap: 170, glow: true,
    colors: (p, dark) => (dark ? [p.accent, p.petal, ...FESTIVE] : [p.accent, p.primary, "#d9364f", "#d48a00", "#1f8fbf", "#7a3fc0", "#2f9e57"]),
    init: (p, env) => {
      p.k = 0; p.x = rnd(env.w * 0.12, env.w * 0.88); p.y = env.h + 8; p.vx = rnd(-26, 26); p.vr = 0; p.rot = 0; p.size = 1.6; p.max = 6;
      p.vy = -Math.sqrt(2 * 300 * env.h * rnd(0.5, 0.86));
    },
    step: (p, dt, _t, env) => {
      if (p.k === 0) {
        p.vy += 300 * dt;
        if (Math.random() < 0.5) env.emit({ k: 2, x: p.x, y: p.y, vx: rnd(-10, 10), vy: rnd(10, 40), size: 1.1, max: rnd(0.3, 0.6), color: "#ffd9a0" });
        if (p.vy > -60) {
          p.dead = true;
          const n = Math.round(rnd(34, 52) * (env.small ? 0.7 : 1));
          const ring = Math.random() < 0.3;
          const power = rnd(150, 250) * (env.small ? 0.78 : 1);
          const c2 = pick(env.colors);
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + rnd(-0.1, 0.1);
            const sp = power * (ring ? rnd(0.9, 1) : Math.sqrt(Math.random()) * 0.9 + 0.1);
            env.emit({ k: 1, x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: rnd(1.3, 2.2), max: rnd(1, 1.7), color: i % 3 === 0 ? c2 : p.color });
          }
          env.emit({ k: 3, x: p.x, y: p.y, vx: 0, vy: 0, size: power * 0.5, max: 0.35, color: p.color });
        }
      } else if (p.k === 1) {
        const d = 1 - Math.min(1, 2.1 * dt);
        p.vx *= d; p.vy = p.vy * d + 95 * dt;
      }
    },
    draw: (ctx, p) => {
      const left = p.max === Infinity ? 1 : Math.max(0, 1 - p.life / p.max);
      if (p.k === 3) { ctx.globalAlpha *= left * 0.35; const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size); g.addColorStop(0, alpha(p.color, 0.9)); g.addColorStop(1, alpha(p.color, 0)); ctx.fillStyle = g; ctx.fillRect(-p.size, -p.size, p.size * 2, p.size * 2); return; }
      const twinkle = p.k === 1 && left < 0.35 ? 0.4 + 0.6 * Math.abs(Math.sin(p.life * 30 + p.phase)) : 1;
      ctx.globalAlpha *= (p.k === 0 ? 1 : Math.min(1, left * 1.6)) * twinkle;
      const tail = p.k === 1 ? 0.075 : 0.05;
      ctx.strokeStyle = p.color; ctx.lineWidth = p.size; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-p.vx * tail, -p.vy * tail); ctx.stroke();
      ctx.fillStyle = shade(p.color, 0.55);
      ctx.beginPath(); ctx.arc(0, 0, p.size * 0.72, 0, TAU); ctx.fill();
    },
  },
  diyas: {
    from: "bottom", count: 14, ambientEvery: 2100, ambientCap: 10,
    colors: () => ["#b5562e", "#a4472a", "#c56a3a", "#8f3d22"],
    init: (p, env) => {
      rise(p, env); p.size = rnd(11, 17); p.vy = -rnd(24, 44); p.vx = rnd(-5, 5); p.vr = 0; depth(p, 0.6, 1.15);
      p.img = env.sprite(`dy${p.color}`, 96, (c, u) => paintDiya(c, u, p.color));
      p.img2 = env.sprite("dyglow", 96, (c, u) => paintSoft(c, u, "rgb(255,190,90)", 0.08));
    },
    step: (p, dt, t) => { p.x += Math.sin(t * 0.7 + p.phase) * 12 * dt; p.rot = Math.sin(t * 0.9 + p.phase) * 0.06; },
    draw: (ctx, p, t, env) => {
      const flick = 0.5 + 0.5 * Math.sin(t * 10 + p.phase) * Math.sin(t * 6.1 + p.phase * 3);
      const a = ctx.globalAlpha;
      ctx.globalAlpha = a * (env.dark ? 0.7 : 0.5) * (0.8 + flick * 0.2);
      ctx.save(); ctx.translate(0, -p.size * 0.15); stamp(ctx, p.img2, p.size * 2.4); ctx.restore();
      ctx.globalAlpha = a;
      stamp(ctx, p.img, p.size);
      flame(ctx, p.size * 0.6, p.size * 0.16, p.size * 0.24, flick);
    },
  },
};

function stringColor(color: string) {
  return alpha(shade(color, -0.5), 0.45);
}

const MAX_PIXELS = 2.4e6;

export default function Effects({ kind, palette, burstKey, ambient, intensity = 1 }: { kind: EffectKind; palette: Palette; burstKey: number; ambient: boolean; intensity?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const state = useRef<{ parts: P[]; raf: number; last: number; spawnLeft: number; spawnUntil: number; nextAmbient: number; kind: string; slow: number; q: number }>({ parts: [], raf: 0, last: 0, spawnLeft: 0, spawnUntil: 0, nextAmbient: 0, kind: "", slow: 0, q: 1 });

  useEffect(() => {
    if (kind === "none" || !ref.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const spec = SPECS[kind as Kind];
    if (!spec) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = state.current;
    if (s.kind !== kind) { s.parts = []; s.kind = kind; }
    const dark = lum(palette.background) < 0.45;
    const colors = spec.colors(palette, dark);
    const additive = !!spec.glow && dark;
    const cache = new Map<string, Sprite>();
    let dpr = 1, W = 0, H = 0;
    const env: Env = {
      w: 0, h: 0, dark, small: false, colors,
      sprite: (key, px, draw) => {
        let cv = cache.get(key);
        if (!cv) {
          cv = document.createElement("canvas");
          cv.width = cv.height = px;
          const c = cv.getContext("2d");
          if (c) { c.translate(px / 2, px / 2); draw(c, px / 2); }
          cache.set(key, cv);
        }
        return cv;
      },
      emit: (init) => { if (s.parts.length < cap) s.parts.push({ ...blank(), ...init }); },
    };
    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      if (W * H * dpr * dpr > MAX_PIXELS) dpr = Math.max(1, Math.sqrt(MAX_PIXELS / Math.max(1, W * H)));
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      env.w = W; env.h = H; env.small = W < 500;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const cap = Math.round((spec.cap ?? 150) * (env.small ? 0.75 : 1));
    const narrow = W > 0 && W < 340;
    const ambientCap = (spec.ambientCap ?? 40) * (narrow ? 0.4 : 1);

    const blank = (): P => ({ x: 0, y: 0, vx: 0, vy: 0, size: 6, rot: 0, vr: 0, life: 0, max: Infinity, color: pick(colors), phase: rnd(0, TAU), flip: 1, alt: Math.random(), z: 1, a: rnd(0, TAU), va: 0, b: rnd(0, TAU), vb: 0, k: 0 });
    const spawn = (burst: boolean) => {
      if (s.parts.length >= cap || W < 2) return;
      const p = blank();
      p.rot = rnd(0, TAU);
      if (spec.from === "anywhere") p.max = 30;
      spec.init(p, env, burst);
      if (narrow) p.size *= 0.7; // phone-sized invitations: smaller pieces that leave the words readable
      s.parts.push(p);
    };

    const t0 = performance.now();
    if (burstKey > 0) {
      s.spawnLeft = Math.round(spec.count * intensity * (narrow ? 0.35 : env.small ? 0.7 : 1));
      s.spawnUntil = t0 + (spec.from === "burstTop" ? 700 : spec.from === "anywhere" ? 1500 : 4500);
    }
    s.last = t0;
    s.nextAmbient = t0 + (burstKey > 0 ? 4000 : 500);
    let visible = true;
    let running = false;

    const tick = (now: number) => {
      const raw = (now - s.last) / 1000;
      const dt = Math.min(0.05, raw);
      s.last = now;
      // adaptive quality: if frames stay slow, thin out the ambient stream
      if (raw > 0.034 && raw < 0.3) s.slow++; else if (s.slow > 0) s.slow -= 0.25;
      if (s.slow > 45) { s.q = Math.max(0.4, s.q * 0.75); s.slow = 0; }
      const t = (now - t0) / 1000;
      if (s.spawnLeft > 0) {
        const remainingMs = Math.max(16, s.spawnUntil - now);
        const n = Math.max(1, Math.round((s.spawnLeft * 16) / remainingMs));
        for (let i = 0; i < n && s.spawnLeft > 0; i++, s.spawnLeft--) spawn(true);
      } else if (ambient && now > s.nextAmbient && s.parts.length < ambientCap * s.q) {
        spawn(false);
        s.nextAmbient = now + (spec.ambientEvery * rnd(0.7, 1.4)) / Math.max(0.35, Math.min(1.6, intensity)) / s.q;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = additive ? "lighter" : "source-over";
      const parts = s.parts;
      let n = 0;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.life += dt;
        spec.step?.(p, dt, t, env);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.dead || p.life > p.max || p.y > H + 110 || p.y < -190 || p.x < -220 || p.x > W + 220) continue;
        parts[n++] = p;
        const fadeIn = Math.min(1, p.life * 2.5);
        const fadeOut = p.max === Infinity ? 1 : Math.min(1, (p.max - p.life) * 1.5);
        ctx.save();
        ctx.globalAlpha = (0.5 + 0.46 * Math.min(1, p.z)) * fadeIn * fadeOut;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        spec.draw(ctx, p, t, env);
        ctx.restore();
      }
      parts.length = n;
      ctx.globalCompositeOperation = "source-over";
      if (parts.length || s.spawnLeft > 0 || ambient) s.raf = requestAnimationFrame(tick);
      else running = false;
    };
    const start = () => {
      cancelAnimationFrame(s.raf);
      if (document.hidden || !visible) { running = false; return; }
      running = true;
      s.last = performance.now();
      s.raf = requestAnimationFrame(tick);
    };
    const stop = () => { cancelAnimationFrame(s.raf); running = false; };
    start();
    const onVis = () => (document.hidden ? stop() : start());
    document.addEventListener("visibilitychange", onVis);
    // also pause while the canvas itself is scrolled out of view (site sections)
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) stop(); else if (!running) start();
    }) : null;
    io?.observe(canvas);
    return () => {
      stop();
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [kind, burstKey, ambient, intensity, palette.petal, palette.accent, palette.primary, palette.background]);

  if (kind === "none") return null;
  return <canvas ref={ref} className="fx-canvas" aria-hidden />;
}
