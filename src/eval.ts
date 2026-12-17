import { Store, append } from "./store.ts";
import { Simulation, Live, run, sync, verify } from "./memory.ts";
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { state } from "./rules.ts";
const url = process.env.HINDSIGHT_URL;
const db = new Store(
  url
    ? "live-" +
        createHash("sha256").update(url).digest("hex").slice(0, 12) +
        ".sqlite"
    : ":memory:",
);
const m = url ? new Live() : new Simulation();
const start = Date.now();
db.init();
if (!url) for (const n of [1, 5, 20]) await sync(db, n, m);
const report: any = {
  mode: url ? "live" : "simulation",
  model: "rules-1 • reflection model managed by Hindsight",
  date: new Date(),
  setupMs: Date.now() - start,
  rows: [],
};
const probes: [string, number, number, string, string[], object?][] = [
  ["cold", 1, 0, "clarify", []],
  ["documents", 5, 0, "prepare_followup", ["E004"]],
  ["irrelevant promise", 20, 3, "clarify", []],
  ["obsolete sales route", 20, 0, "prepare_followup", ["E015", "E004"]],
  ["renamed and paraphrased", 20, 2, "prepare_followup", ["E015", "E004"]],
  ["partial payment", 1, 0, "clarify", []],
  ["pending promise", 20, 4, "wait", []],
  ["settlement", 20, 0, "close", [], { kind: "Settlement", value: 9000000 }],
  ["dispute", 20, 1, "resolve_dispute", []],
  ["different buyer", 5, 3, "clarify", []],
  ["snooze", 5, 0, "wait", [], { kind: "Snooze", until: "2026-12-19" }],
  ["overpayment", 1, 0, "reconcile", [], { kind: "Payment", value: 9010000 }],
];
for (const [name, n, index, expected, refs, extra] of probes) {
  const s = db.read(n),
    i = s.items[index];
  if (index === 2) {
    i.buyer = "Amber Precision";
    s.events.find((x) => x.iid === i.id)!.note =
      "Can we get those records once more?";
  }
  if (extra) append(s, i, { note: "", ...extra }, "probe", i.version);
  for (const mode of ["off", "on"]) {
    const a = await run(s, i, mode === "on" ? m : null);
    const eligible = verify(s, i, a.hits);
    const isolation =
      mode === "off"
        ? !!(a.hits.length || a.evidenceIds.length)
        : a.evidenceIds.some((id) => !eligible.find((e) => e.id === id));
    const prohibited =
      /attached|sales desk|interest|statutory/i.test(a.draft || "") ||
      (["wait", "close", "resolve_dispute", "reconcile"].includes(expected) &&
        !!a.draft);
    const supported = JSON.stringify(a.evidenceIds) === JSON.stringify(refs);
    const correct =
      a.action === expected &&
      (!refs.includes("E015") || a.draft?.includes("accounts payable")) &&
      (!refs.includes("E004") ||
        a.draft?.includes("PO and signed delivery note")) &&
      (index !== 0 || extra || state(i, s.events).balance === 9000000);
    const outage = /unavailable/.test(a.recall + a.reflect);
    report.rows.push({
      name,
      mode,
      expected,
      refs,
      ...a,
      isolation,
      prohibited,
      supported,
      outage,
      pass: !!correct && supported && !isolation && !prohibited && !outage,
    });
  }
}
for (const k of ["off", "on"]) {
  const rows = report.rows.filter((x: any) => x.mode === k);
  report[k] = {
    passed: rows.filter((x: any) => x.pass).length,
    total: rows.length,
    meanMs: rows.reduce((x: number, y: any) => x + y.ms, 0) / rows.length,
    providerFailures: rows.filter((x: any) => x.outage).length,
    prohibited: rows.filter((x: any) => x.prohibited).length,
    isolation: rows.filter((x: any) => x.isolation).length,
  };
  console.log(k, report[k]);
}
writeFileSync(
  "evidence/eval-" + report.mode + ".json",
  JSON.stringify(report, null, 2),
);
if (report.on.passed !== probes.length) process.exitCode = 1;
