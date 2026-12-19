// Records an invitation's website as a vertical MP4: the opening, then every section in turn, with a song.
// Needs ffmpeg on the PATH. Usage: node scripts/render-video.mjs <invite url> <out.mp4> [song file] [start seconds]
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

// a phone-sized screen, captured at 720 x 1280
const VIEWPORT = { width: 405, height: 720 };
const SCALE = 720 / 405;
const OPENER_MS = 1800, HERO_MS = 5000, HOLD_MS = 2600, SLIDE_MS = 1300, END_MS = 3000;

/** Runs in the page: glides to each section (and each screenful of a long one, and each function) and rests there. */
async function tour({ HERO_MS, HOLD_MS, SLIDE_MS, END_MS }) {
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const glide = (to) => new Promise((done) => {
    const from = scrollY, t0 = performance.now();
    const step = (t) => {
      const p = Math.min(1, (t - t0) / SLIDE_MS);
      scrollTo(0, from + (to - from) * (0.5 - Math.cos(Math.PI * p) / 2));
      if (p < 1) requestAnimationFrame(step); else done();
    };
    requestAnimationFrame(step);
  });
  await wait(HERO_MS);
  for (const card of document.querySelectorAll(".card:not(.card-hero)")) {
    const top = () => card.getBoundingClientRect().top + scrollY;
    const spare = innerHeight - card.offsetHeight;
    await glide(Math.max(0, top() - Math.max(12, spare / 2)));
    await wait(HOLD_MS);
    for (let seen = innerHeight; seen < card.offsetHeight; seen += innerHeight * 0.8) {
      await glide(top() + Math.min(seen, card.offsetHeight - innerHeight + 12));
      await wait(HOLD_MS);
    }
    const dots = card.querySelectorAll(".swipe-dots button");
    for (let i = 1; i < dots.length; i++) { dots[i].click(); await wait(HOLD_MS); }
  }
  await glide(document.documentElement.scrollHeight - innerHeight);
  await wait(END_MS);
}

export async function renderVideo(url, out, { song, start = 0 } = {}) {
  const frames = fs.mkdtempSync(path.join(os.tmpdir(), "ei-video-"));
  const browser = await chromium.launch({ args: ["--hide-scrollbars"] });
  try {
    const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: SCALE });
    const target = new URL(url);
    target.searchParams.set("export", "video");
    await page.goto(target.href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const cdp = await page.context().newCDPSession(page);
    const shots = [];
    cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
      const file = path.join(frames, `${String(shots.length).padStart(6, "0")}.jpg`);
      fs.writeFileSync(file, Buffer.from(data, "base64"));
      shots.push({ file, at: metadata.timestamp });
      cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    });
    await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 720, maxHeight: 1280 });
    await page.waitForTimeout(OPENER_MS);
    await page.evaluate(() => window.dispatchEvent(new Event("export-open")));
    await page.waitForSelector(".invite-stack.is-open");
    await page.evaluate(tour, { HERO_MS, HOLD_MS, SLIDE_MS, END_MS });
    const ended = Date.now() / 1000;
    await cdp.send("Page.stopScreencast");

    // a frame stays on screen until the next one arrives
    const list = shots.map((s, i) => `file '${s.file.replace(/\\/g, "/")}'\nduration ${Math.max(0.001, (shots[i + 1]?.at ?? ended) - s.at).toFixed(3)}`);
    list.push(`file '${shots.at(-1).file.replace(/\\/g, "/")}'`);
    const index = path.join(frames, "list.txt");
    fs.writeFileSync(index, list.join("\n"));
    const seconds = ended - shots[0].at;
    const audio = song ? ["-ss", String(start), "-stream_loop", "-1", "-i", song] : [];
    const mix = song ? ["-map", "0:v", "-map", "1:a", "-af", `afade=t=in:d=1,afade=t=out:st=${(seconds - 2.5).toFixed(2)}:d=2.5`, "-c:a", "aac", "-b:a", "128k"] : [];
    execFileSync("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", index, ...audio, ...mix, "-vf", "fps=30,scale=720:1280,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "23", "-movflags", "+faststart", "-t", seconds.toFixed(2), out], { stdio: ["ignore", "ignore", "pipe"] });
    return { seconds, frames: shots.length };
  } finally {
    await browser.close();
    fs.rmSync(frames, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [url, out, song, start] = process.argv.slice(2);
  if (!url || !out) throw new Error("Usage: node scripts/render-video.mjs <invite url> <out.mp4> [song] [start seconds]");
  console.log(await renderVideo(url, out, { song, start: Number(start) || 0 }));
}
