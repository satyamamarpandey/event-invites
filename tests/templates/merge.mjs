// Combine shard reports: node tests/templates/merge.mjs <dir>   (expects <dir>/shard*/results.json)
import fs from "node:fs";
import path from "node:path";
import { writeReport } from "./report.mjs";

const out = path.resolve(process.argv[2] ?? "test-results/template-audit");
const shards = fs.readdirSync(out).filter((d) => d.startsWith("shard")).sort();
const rows = [];
let discovered = 0;
for (const shard of shards) {
  const r = JSON.parse(fs.readFileSync(path.join(out, shard, "results.json"), "utf8"));
  discovered ||= r.summary.templatesDiscovered;
  rows.push(...r.rows.map((x) => ({ ...x, shot: x.shot && `${shard}/${x.shot}` })));
}
const summary = writeReport({ out, rows, discovered, browserName: "chromium" });
console.log(JSON.stringify(summary));
process.exit(summary.failed ? 1 : 0);
