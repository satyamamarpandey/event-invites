import puppeteer from "@cloudflare/puppeteer";
import type { Env } from "./env";

/** A4 in CSS pixels: the pages in src/invite/print.css are exactly this size. */
const PAGE = { width: 794, height: 1123 };

/** Opens the invitation's print view in a hosted browser and returns it as an A4 PDF. */
export async function renderPdf(env: Env, url: string) {
  const browser = await puppeteer.launch(env.BROWSER!);
  try {
    const page = await browser.newPage();
    await page.setViewport(PAGE);
    // keep the invitation's own design: print stylesheets are meant for the dashboard's guest list
    await page.emulateMediaType("screen");
    await page.goto(url, { waitUntil: "networkidle0", timeout: 30_000 });
    await page.waitForSelector("html[data-export-ready]", { timeout: 30_000 });
    return await page.pdf({ format: "a4", printBackground: true, margin: { top: 0, bottom: 0, left: 0, right: 0 } });
  } finally {
    await browser.close();
  }
}
