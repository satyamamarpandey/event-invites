// The PDF download against a real local Worker and hosted-browser emulation.
// Usage: npm run build && npm run test:export
import fs from "node:fs";
import { start } from "./harness.mjs";

const h = await start({ name: "export" });
const samples = [["wedding", "rajwada"], ["farewell", "signing-off"], ["birthday", "rajwada"]];
try {
  for (const [i, [occasion, template]] of samples.entries()) {
    const made = await h.call("/api/invites", { method: "POST", uid: "host1", body: { template, data: { occasion } } });
    const id = made.json.id ?? made.json.invite?.id;
    const pdf = (uid) => fetch(`${h.base}/api/invites/${id}/export/pdf`, { method: "POST", headers: uid ? { Cookie: `sid=${h.session(uid)}`, "cf-connecting-ip": `10.0.0.${i}` } : {} });
    if (i === 0) {
      h.check("Export", "a draft cannot be downloaded", (await pdf("host1")).status === 402);
      h.check("Export", "signed-out visitors are refused", (await pdf()).status === 401);
      h.check("Export", "another host cannot download it", (await pdf("host2")).status === 404);
    }
    await h.call("/api/checkout", { method: "POST", uid: "host1", body: { inviteId: id, currency: "INR" } });
    const res = await pdf("host1");
    const bytes = Buffer.from(await res.arrayBuffer());
    h.check("Export", `${template ?? occasion} downloads as a PDF`, res.status === 200 && bytes.subarray(0, 5).toString() === "%PDF-", `${res.status} ${bytes.subarray(0, 200)}`);
    if (res.status === 200) fs.writeFileSync(`${h.out}/${i}-${template ?? occasion}.pdf`, bytes);
  }
} catch (e) {
  h.check("Export", "run completed", false, e.stack);
}
await h.finish();
