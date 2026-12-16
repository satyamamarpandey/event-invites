// Runs the real Worker locally with a throwaway database and throwaway secrets.
// Your .env, local data and production are never read or written. Needs `npm run build` first.
import { spawn, execFileSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as playwright from "playwright";

export async function start({ name, port = 8799, extra = {} }) {
  const base = `http://localhost:${port}`;
  const out = `test-results/qa/${name}`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ei-qa-"));
  const secret = randomBytes(32).toString("hex");
  const vars = { APP_URL: base, SESSION_SECRET: secret, TOKEN_ENC_KEY: randomBytes(32).toString("base64"), GOOGLE_CLIENT_ID: "test", GOOGLE_CLIENT_SECRET: "test", DEV_BYPASS_PAYMENT: "true", ...extra };
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(tmp, "env"), Object.entries(vars).map(([k, v]) => `${k}=${v}`).join("\n") + "\n");
  const wrangler = "node_modules/wrangler/bin/wrangler.js";
  const d1 = (...args) => execFileSync(process.execPath, [wrangler, "d1", ...args, "--local", "--persist-to", tmp], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: "1" } });
  const sql = (command) => d1("execute", "invites-db", "--command", command);
  // rows of a single SELECT
  const rows = (command) => JSON.parse(d1("execute", "invites-db", "--command", command, "--json"))[0].results;
  d1("migrations", "apply", "invites-db");
  sql("INSERT INTO users (id,email,name,created_at) VALUES ('host1','host@test.local','Host',0), ('host2','other@test.local','Other',0), ('admin1','admin@test.local','Admin',0)");
  const log = fs.openSync(`${out}/worker.log`, "w");
  const server = spawn(process.execPath, [wrangler, "dev", "--port", String(port), "--persist-to", tmp, "--env-file", path.join(tmp, "env"), "--show-interactive-dev-session=false"], { stdio: ["ignore", log, log] });

  const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
  const session = (uid, expiresIn = 3600, key = secret) => {
    const body = `${b64({ alg: "HS256" })}.${b64({ uid, exp: Math.floor(Date.now() / 1000) + expiresIn })}`;
    return `${body}.${createHmac("sha256", key).update(body).digest("base64url")}`;
  };
  const call = async (url, { method = "GET", body, form, raw, uid, cookie, ip, headers = {} } = {}) => {
    const h = { ...headers };
    if (body !== undefined) h["Content-Type"] = "application/json";
    if (uid || cookie) h.Cookie = `sid=${cookie ?? session(uid)}`;
    if (ip) h["cf-connecting-ip"] = ip;
    const res = await fetch(base + url, { method, redirect: "manual", headers: h, body: form ?? raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch { /* not JSON */ }
    return { status: res.status, location: res.headers.get("location"), headers: res.headers, json, text };
  };

  const results = [];
  const check = (area, scenario, ok, actual = "") => {
    const status = ok === null ? "NOT TESTED" : ok ? "PASS" : "FAIL";
    results.push({ area, scenario, status, actual: ok ? "" : String(actual).slice(0, 300) });
    if (ok === false) console.log("FAIL", area, "|", scenario, "|", String(actual).slice(0, 300));
  };

  for (let i = 0; ; i++) {
    try { await fetch(base + "/api/me"); break; } catch {
      if (i > 90) throw new Error("Worker did not start, see " + out + "/worker.log");
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  const browsers = [];
  const launch = async (type = "chromium") => { const b = await playwright[type].launch(); browsers.push(b); return b; };
  const errors = [];
  const newPage = async (browser, { uid, viewport = { width: 390, height: 844 }, ...context } = {}) => {
    const ctx = await browser.newContext({ viewport, ...context });
    if (uid) await ctx.addCookies([{ name: "sid", value: session(uid), url: base }]);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(`${new URL(page.url()).pathname}: ${e.message}`.slice(0, 200)));
    // third parties stay out of the run
    await page.route(/maps\.google\.com|checkout\.razorpay\.com|accounts\.google\.com|clerk\./, (r) => r.request().resourceType() === "script" ? r.fulfill({ contentType: "text/javascript", body: "" }) : r.fulfill({ contentType: "text/html", body: "<body></body>" }));
    return page;
  };

  const finish = async () => {
    for (const b of browsers) await b.close().catch(() => {});
    server.kill();
    if (process.platform === "win32") try { execFileSync("taskkill", ["/pid", String(server.pid), "/T", "/F"], { stdio: "ignore" }); } catch { /* already gone */ }
    fs.closeSync(log);
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* still releasing */ }
    fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
    const count = (s) => results.filter((r) => r.status === s).length;
    console.log(`${name}: ${count("PASS")} PASS, ${count("FAIL")} FAIL, ${count("NOT TESTED")} NOT TESTED`);
    process.exit(count("FAIL") ? 1 : 0);
  };

  return { base, out, call, check, sql, rows, session, secret, launch, newPage, errors, finish, results };
}
