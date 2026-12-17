import { Live, verify, run, statement } from "./memory.ts";
import { seed, append, bank, type Space } from "./store.ts";
import { facts } from "./rules.ts";
import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import assert from "node:assert/strict";
if (!process.env.HINDSIGHT_URL) {
  console.error("BLOCKED • configure server .env");
  process.exit(2);
}
const m = new Live(),
  path = "private/smoke.json";
const trace: any = {
  date: new Date().toISOString(),
  sdk: "1.3.2",
  status: "FAIL",
};
try {
  trace.server = (
    await m.client.getVersion({ signal: AbortSignal.timeout(15000) })
  ).api_version;
  if (!process.argv[2]) {
    const s = seed(1),
      i = s.items[0];
    const e = append(
      s,
      i,
      {
        kind: "Correction",
        fact: facts[3],
        note: "Use receipt code in subject",
      },
      crypto.randomUUID(),
      i.version,
    );
    const scope = bank(s, i.bid);
    await m.client.createBank(scope, { signal: AbortSignal.timeout(15000) });
    await m.client.createBank(bank(s, s.items[1].bid), {
      signal: AbortSignal.timeout(15000),
    });
    const start = Date.now();
    await m.write(scope, e, false);
    trace.retain = statement(e);
    while (
      !(await m.search(scope, "How should correspondence be titled?")).includes(
        e.id,
      )
    ) {
      assert(Date.now() - start < 90000);
      await sleep(2500);
    }
    trace.searchableMs = Date.now() - start;
    mkdirSync("private", { recursive: true });
    writeFileSync(path, JSON.stringify({ s, trace }));
    execFileSync(process.execPath, ["src/live.ts", "child"], {
      stdio: "inherit",
      timeout: 230000,
    });
  } else {
    const obj = JSON.parse(readFileSync(path, "utf8")),
      s: Space = obj.s;
    Object.assign(trace, obj.trace);
    const i = s.items[2],
      e = s.events.at(-1)!;
    const question = "Which identifier belongs in the email heading?";
    const ids = await m.search(bank(s, i.bid), question);
    trace.freshProcess = { question, ids };
    assert.equal(verify(s, i, ids)[0]?.id, e.id);
    trace.otherBuyer = await m.search(bank(s, s.items[1].bid), question);
    assert.equal(trace.otherBuyer.length, 0);
    trace.off = await run(s, i, null);
    trace.on = await run(s, i, m);
    assert.equal(trace.off.action, "clarify");
    assert.equal(trace.on.action, "request_document");
    assert(trace.on.reflect.includes(e.id));
    trace.status = "PASS";
    console.log(
      "PASS • independent process, isolation, reflect and recommendation",
    );
  }
} catch (err) {
  console.error(
    "Live verification failed",
    err instanceof Error ? err.name : "unknown",
  );
  process.exitCode = 1;
} finally {
  if (process.argv[2] || (!trace.searchableMs && process.exitCode))
    writeFileSync("evidence/live.json", JSON.stringify(trace, null, 2));
}
