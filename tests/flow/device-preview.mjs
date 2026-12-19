// Editor preview: Mobile / Tablet / Desktop / Full screen lay the invitation out at that device's real width.
import { start } from "./harness.mjs";

const h = await start({ name: "device-preview", port: 8780 });
const { call, check, base } = h;

try {
  const inv = (await call("/api/invites", { method: "POST", uid: "host1", body: { template: "rajwada", data: { occasion: "wedding", name1: "Kabir", name2: "Ananya", events: [{ id: "e1", name: "Haldi" }, { id: "e2", name: "Sangeet" }, { id: "e3", name: "Wedding" }] } } })).json.invite;
  const browser = await h.launch();
  const page = await h.newPage(browser, { uid: "host1", reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/edit/${inv.id}`);
  const sw = page.locator(".device-switch");
  await sw.waitFor({ timeout: 30000 });
  check("Preview", "switch offers Mobile, Tablet, Desktop, Full screen", (await sw.locator("button").allTextContents()).join(",") === "Mobile,Tablet,Desktop,Full screen");
  const stackWidth = () => page.evaluate(() => {
    const s = [...document.querySelectorAll(".invite-stack")].find((e) => e.getBoundingClientRect().width > 0);
    return s ? s.offsetWidth : 0;
  });

  for (const [label, want] of [["Tablet", 820], ["Desktop", 1440]]) {
    await sw.getByRole("button", { name: label }).click();
    const screen = page.locator(`.device-${label.toLowerCase()} .device-screen`);
    await screen.waitFor({ timeout: 10000 });
    await page.waitForFunction(([sel, px]) => document.querySelector(sel)?.offsetWidth === px, [`.device-${label.toLowerCase()} .device-screen`, want], { timeout: 5000 }).catch(() => {});
    const w = await screen.evaluate((e) => e.offsetWidth);
    check("Preview", `${label} lays out at ${want}px`, w === want, String(w));
    const sw2 = await stackWidth();
    check("Preview", `${label} invitation uses the wide layout (stack wider than the old 460px)`, sw2 > 460, String(sw2));
    const frame = await page.locator(".device-frame").boundingBox();
    const pane = await page.locator(".device-pane").boundingBox();
    const tools = await page.locator(".ed-preview-tools").boundingBox();
    check("Preview", `${label} frame fits inside the preview pane`, frame && pane && frame.width <= pane.width + 1 && frame.y >= tools.y + tools.height &&frame.y + frame.height <= pane.y + pane.height, JSON.stringify({ frame, pane }));
    await page.screenshot({ path: `${h.out}/editor-${label.toLowerCase()}.jpg`, type: "jpeg", quality: 60 });
  }

  await sw.getByRole("button", { name: "Full screen" }).click();
  const full = page.getByRole("dialog", { name: "Full-screen preview" });
  await full.waitFor({ timeout: 10000 });
  const fb = await full.boundingBox();
  check("Preview", "Full screen covers the window", fb && fb.width >= 1430 && fb.height >= 890, JSON.stringify(fb));
  await page.screenshot({ path: `${h.out}/editor-full.jpg`, type: "jpeg", quality: 60 });
  await page.getByRole("button", { name: "Close full screen" }).click();
  check("Preview", "closing full screen returns to Mobile", (await sw.getByRole("button", { name: "Mobile" }).getAttribute("aria-pressed")) === "true");
  check("Preview", "Mobile shows no device frame", (await page.locator(".device-frame").count()) === 0);
  check("Errors", "no page errors", h.errors.length === 0, h.errors.join(" | "));
} finally {
  await h.finish();
}
