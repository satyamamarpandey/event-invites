// Builds qa/results.json, qa/results.csv and qa/report.html from every suite's results plus the hand-kept register in qa/register.json.
import fs from "node:fs";
import path from "node:path";

const read = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null);
const rows = [];
const add = (kind, suite, list) => list.forEach((r) => rows.push({ kind, suite, ...r }));

for (const dir of fs.existsSync("test-results/qa") ? fs.readdirSync("test-results/qa") : []) {
  const list = read(path.join("test-results/qa", dir, "results.json"));
  if (list && dir !== "dbg") add(dir.startsWith("api") ? "Automated integration (real local Worker + database)" : "Browser test (real local Worker + database)", dir, list);
}
{
  const list = read("test-results/flow/results.json");
  if (list) add("Browser test (real local Worker + database)", "publishing", list.map((r) => ({ area: "Publishing & universal link", scenario: r.name, status: r.status, actual: r.detail })));
}
// layout suites render with a mocked API
for (const dir of fs.existsSync("test-results") ? fs.readdirSync("test-results") : []) {
  if (!dir.startsWith("qa-layout")) continue;
  const data = read(path.join("test-results", dir, "results.json"));
  const list = Array.isArray(data) ? data : data?.rows ?? data?.results ?? [];
  add("Browser test (template harness / mocked API)", dir, list.map((r) => ({ area: `Template ${r.suite}`, scenario: [r.template, r.scenario, r.width].filter(Boolean).join(" · "), status: r.status === "SKIP" ? "NOT TESTED" : r.status, actual: (r.issues ?? []).join("; ") })));
}

const register = read("qa/register.json") ?? { manual: [], defects: [], notes: {} };
add("Manual / not executable here", "register", register.manual);

const count = (s) => rows.filter((r) => r.status === s).length;
const summary = {
  planned: rows.length, executed: count("PASS") + count("FAIL"), passed: count("PASS"), failed: count("FAIL"), blocked: count("BLOCKED"), notTested: count("NOT TESTED"), notApplicable: count("NOT APPLICABLE"),
  defects: register.defects.length, ...Object.fromEntries(["P0", "P1", "P2", "P3"].map((p) => [p, register.defects.filter((d) => d.severity === p).length])),
  corrected: register.defects.filter((d) => d.status === "Fixed").length, remaining: register.defects.filter((d) => d.status !== "Fixed").length,
  ...register.notes,
};
fs.mkdirSync("qa", { recursive: true });
fs.writeFileSync("qa/results.json", JSON.stringify({ summary, rows, defects: register.defects }, null, 1));
const csv = (v) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
fs.writeFileSync("qa/results.csv", ["kind,suite,area,scenario,status,actual", ...rows.map((r) => [r.kind, r.suite, r.area, r.scenario, r.status, r.actual].map(csv).join(","))].join("\n"));

const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
const table = (head, body) => `<table><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr>${body.map((r) => `<tr>${r.map((c) => `<td class="${/^(PASS|FAIL|BLOCKED|NOT TESTED|NOT APPLICABLE)$/.test(c) ? c.replace(" ", "") : ""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
const areas = [...new Set(rows.map((r) => r.area))];
const md = fs.existsSync("qa/SUMMARY.md") ? fs.readFileSync("qa/SUMMARY.md", "utf8") : "";
fs.writeFileSync("qa/report.html", `<!doctype html><meta charset="utf-8"><title>Event Invites QA report</title>
<style>body{font:14px/1.5 system-ui;margin:24px auto;max-width:1100px;padding:0 16px}table{border-collapse:collapse;width:100%;margin:8px 0 24px}td,th{border:1px solid #ddd;padding:4px 8px;text-align:left;vertical-align:top}pre{white-space:pre-wrap;background:#faf7f2;padding:16px;border-radius:8px}.PASS{color:#176b2c}.FAIL{color:#a11;font-weight:700}.BLOCKED{color:#8a5a00}.NOTTESTED{color:#666}</style>
<h1>Event Invites: QA report</h1><pre>${esc(md)}</pre>
<h2>Totals</h2>${table(["Measure", "Value"], Object.entries(summary).map(([k, v]) => [k, String(v)]))}
<h2>Defects</h2>${table(["Ref", "Severity", "Defect", "Cause", "Fix", "Retest", "Status"], register.defects.map((d) => [d.ref, d.severity, d.title, d.cause, d.fix, d.retest, d.status]))}
<h2>By area</h2>${table(["Area", "Pass", "Fail", "Blocked", "Not tested"], areas.map((a) => [a, ...["PASS", "FAIL", "BLOCKED", "NOT TESTED"].map((s) => String(rows.filter((r) => r.area === a && r.status === s).length))]))}
<h2>Failures, blocked and not tested</h2>${table(["Area", "Scenario", "Status", "Actual / reason"], rows.filter((r) => r.status !== "PASS" && !String(r.suite).startsWith("qa-layout")).map((r) => [r.area, r.scenario, r.status, r.actual]))}
<h2>Every feature test</h2>${table(["Kind", "Area", "Scenario", "Status"], rows.filter((r) => !String(r.suite).startsWith("qa-layout")).map((r) => [r.kind, r.area, r.scenario, r.status]))}
<p>Template layout cases (${rows.filter((r) => String(r.suite).startsWith("qa-layout")).length}) are listed in results.csv.</p>`);
console.log(JSON.stringify(summary));
