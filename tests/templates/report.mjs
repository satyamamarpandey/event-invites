import fs from "node:fs";
import path from "node:path";

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const COLS = ["suite", "template", "name", "occasion", "width", "scenario", "nameFit", "visibility", "fitting", "contrast", "overlap", "linkCorrect", "fallback", "status", "issues", "shot"];

export function writeReport({ out, rows, discovered, browserName }) {
  const failing = rows.filter((r) => r.status === "FAIL");
  const byType = {};
  for (const r of failing) for (const i of r.issues) byType[i.split(":")[0]] = (byType[i.split(":")[0]] || 0) + 1;
  const summary = {
    browser: browserName,
    templatesDiscovered: discovered,
    templatesTested: new Set(rows.filter((r) => r.suite === "matrix").map((r) => r.template)).size,
    cases: rows.length,
    passed: rows.filter((r) => r.status === "PASS").length,
    failed: failing.length,
    skipped: rows.filter((r) => r.status === "SKIP").length,
    templatesWithFailures: new Set(failing.map((r) => r.template)).size,
    issuesByType: byType,
  };
  fs.writeFileSync(path.join(out, "results.json"), JSON.stringify({ summary, rows }, null, 1));
  const csv = (v) => `"${String(Array.isArray(v) ? v.join(" | ") : v ?? "").replace(/"/g, '""')}"`;
  fs.writeFileSync(path.join(out, "results.csv"), "﻿" + [COLS.join(","), ...rows.map((r) => COLS.map((c) => csv(r[c])).join(","))].join("\n"));

  const table = (list) => `<table><tr>${COLS.map((c) => `<th>${c}</th>`).join("")}</tr>${list.map((r) => `<tr class="${r.status}">${COLS.map((c) => `<td>${c === "shot" ? (r.shot ? `<a href="${r.shot}">view</a>` : "") : c === "issues" ? r.issues.map(esc).join("<br>") : esc(r[c] ?? "")}</td>`).join("")}</tr>`).join("")}</table>`;
  const gallery = {};
  for (const r of rows) if (r.shot && (r.suite === "matrix" || r.suite === "personalization")) ((gallery[r.occasion] ??= {})[r.template] ??= []).push(r);
  const html = `<!doctype html><meta charset="utf-8"><title>Template audit (${browserName})</title>
<style>body{font:14px system-ui;margin:24px;color:#222}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:4px 7px;vertical-align:top;text-align:left}tr.FAIL{background:#fde8e8}tr.SKIP{background:#f4f4f4}figure{display:inline-block;margin:6px;vertical-align:top}figure img{width:180px;border:1px solid #ccc}figcaption{font-size:11px;max-width:180px}details{margin:10px 0}</style>
<h1>Template audit</h1><pre>${esc(JSON.stringify(summary, null, 2))}</pre>
<h2>Failures (${failing.length})</h2>${failing.length ? table(failing) : "<p>None.</p>"}
<h2>Screenshots</h2>${Object.entries(gallery).map(([o, ts]) => `<details><summary>${o}</summary>${Object.entries(ts).map(([t, list]) => `<h3>${t}</h3>${list.map((r) => `<figure><img loading="lazy" src="${r.shot}"><figcaption>${r.width} ${r.scenario} ${r.status}</figcaption></figure>`).join("")}`).join("")}</details>`).join("")}
<details><summary>All ${rows.length} cases</summary>${table(rows)}</details>`;
  fs.writeFileSync(path.join(out, "report.html"), html);
  return summary;
}
