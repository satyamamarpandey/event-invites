// Renders one invitation video against a real local Worker. Needs ffmpeg.
// Usage: npm run build && npm run test:video
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { renderVideo } from "../../scripts/render-video.mjs";
import { start } from "./harness.mjs";

const h = await start({ name: "video" });
try {
  const made = await h.call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data: { occasion: "wedding" } } });
  const { id, slug } = made.json.invite;
  await h.call("/api/checkout", { method: "POST", uid: "host1", body: { inviteId: id, currency: "INR" } });
  // a generated chord stands in for the host's song, so no one's music is used
  const song = `${h.out}/tone.m4a`;
  execFileSync("ffmpeg", ["-y", "-f", "lavfi", "-i", "aevalsrc=0.12*(sin(2*PI*261.6*t)+sin(2*PI*329.6*t)+sin(2*PI*392*t))*(0.6+0.4*sin(2*PI*0.25*t)):d=30", "-c:a", "aac", song], { stdio: "ignore" });
  const out = `${h.out}/invitation.mp4`;
  const made2 = await renderVideo(`${h.base}/i/${slug}`, out, { song, start: 3 });
  console.log(made2, `${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
  h.check("Video", "an MP4 is written", fs.statSync(out).size > 500_000);
} catch (e) {
  h.check("Video", "run completed", false, e.stack);
}
await h.finish();
