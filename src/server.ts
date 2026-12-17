import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomUUID as uid, createHash } from "node:crypto";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { Store, add, append, bank } from "./store.ts";
import { adapter, run, sync, statement } from "./memory.ts";
import { state, day, decide } from "./rules.ts";
const port = Number(process.env.PORT || 4173);
z.coerce
  .number()
  .int()
  .min(0)
  .max(365)
  .parse(process.env.COOLDOWN_DAYS || 3);
const url = process.env.HINDSIGHT_URL;
const db = new Store(
  (url
    ? "live-" + createHash("sha256").update(url).digest("hex").slice(0, 12)
    : "simulation") + ".sqlite",
);
if (process.argv[2] === "migrate") process.exit();
db.init();
const m = await adapter(db);
const steps = [1, 5, 20];
if (!m.live || process.argv[2] === "seed")
  for (const n of steps) await sync(db, n, m);
if (process.argv[2] === "seed") {
  for (const n of steps)
    console.log(
      n,
      db.read(n).outbox.map((x) => x.status),
    );
  process.exit();
}
const schema = z.strictObject({
  step: z.union([z.literal(1), z.literal(5), z.literal(20)]),
  op: z.enum(["view", "event", "create", "import", "reset", "retry", "review"]),
  id: z.string().optional(),
  version: z.number().int().optional(),
  key: z.uuid().optional(),
  data: z.unknown().optional(),
});
export async function api(raw: unknown) {
  const { step: n, op, id, version, key, data } = schema.parse(raw);
  if (op === "reset") db.change(n, () => {}, true);
  let focus = id;
  if (["event", "create", "import", "review"].includes(op))
    db.change(n, (s) => {
      if (op === "create") focus = add(s, data).id;
      else if (op === "import") {
        const rows = parse<Record<string, string>>(z.string().parse(data), {
          columns: true,
          trim: true,
          skip_empty_lines: true,
          bom: true,
        });
        if (!rows.length || rows.length > 50) throw Error();
        for (const row of rows)
          focus = add(s, {
            ...row,
            amount: Number(row.amount),
            proof: z.enum(["true", "false"]).parse(row.proof) === "true",
          }).id;
      } else {
        const i = s.items.find((x) => x.id === id);
        if (!i || version === undefined || !key) throw Error();
        if (op === "event") append(s, i, data, key, version);
        else {
          const d = z
            .strictObject({
              choice: z.enum(["Approved locally", "Rejected"]),
              draft: z.string().max(3000),
            })
            .parse(data);
          const row = db.db
            .prepare(
              "SELECT data FROM reviews WHERE wid=? AND id=? AND decision IS NULL",
            )
            .get(s.wid, key);
          if (!row || version !== i.version) throw Error();
          const snap = JSON.parse(String(row.data));
          if (
            snap.i.id !== id ||
            snap.revision !== s.events.length ||
            (!snap.on.draft && d.choice !== "Rejected") ||
            (d.choice !== "Rejected" && !d.draft.trim())
          )
            throw Error();
          db.db
            .prepare("UPDATE reviews SET decision=?,decided=? WHERE id=?")
            .run(JSON.stringify(d), new Date().toISOString(), key);
          i.version++;
        }
      }
    });
  if (!m.live) await sync(db, n, m, true);
  else if (op === "retry" || op === "event" || op === "reset")
    void sync(db, n, m, op === "retry");
  const s = db.read(n),
    i = s.items.find((x) => x.id === focus) || s.items[0];
  const current = s.events.filter((x) => x.iid === i.id);
  const off = await run(s, i, null),
    on = await run(s, i, m);
  const latest = db.read(n);
  if (latest.wid !== s.wid || latest.events.length !== s.events.length)
    throw Error("Stale evidence");
  const rid = uid();
  db.db.prepare("INSERT INTO reviews(id,wid,data) VALUES(?,?,?)").run(
    rid,
    s.wid,
    JSON.stringify({
      i,
      current,
      revision: s.events.length,
      off,
      on,
      mode: m.live ? "live" : "simulation",
      model: "rules-1",
      time: new Date().toISOString(),
    }),
  );
  const events = s.events.filter((e) => e.bid === i.bid);
  const deliveries = latest.outbox
    .filter((d) => d.bank === bank(s, i.bid))
    .map(({ id, status, error, synced, attempts }) => ({
      id,
      status,
      error,
      synced,
      attempts,
      text: statement(events.find((e) => e.id === id)!),
    }));
  const last = db.db
    .prepare(
      "SELECT decision FROM reviews WHERE wid=? AND decision IS NOT NULL AND json_extract(data,'$.i.id')=? ORDER BY rowid DESC LIMIT 1",
    )
    .get(s.wid, i.id);
  return {
    day,
    step: n,
    rid,
    live: m.live,
    i,
    items: s.items.map((x) => ({
      ...x,
      ...state(x, s.events),
      status: decide(x, s.events, []).action,
    })),
    events,
    deliveries,
    on,
    off,
    last: last ? JSON.parse(String(last.decision)) : null,
  };
}
if (m.live)
  setInterval(() => {
    for (const n of steps) void sync(db, n, m);
  }, 15000);
createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; frame-ancestors 'none'; base-uri 'none'",
  );
  try {
    if (
      !["127.0.0.1", "localhost"].some(
        (h) => req.headers.host === h + ":" + port,
      )
    )
      throw Error();
    if (
      req.method === "POST" &&
      req.url === "/api" &&
      req.headers["content-type"] === "application/json" &&
      (!req.headers.origin ||
        req.headers.origin === "http://" + req.headers.host)
    ) {
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 80000) throw Error();
      }
      const out = await api(JSON.parse(body));
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(out));
      return;
    }
    const file = req.url === "/" ? "index.html" : req.url?.slice(1);
    if (!file || !["index.html", "app.js", "app.css"].includes(file))
      throw Error();
    res.setHeader(
      "Content-Type",
      (file.endsWith("js")
        ? "application/javascript"
        : file.endsWith("css")
          ? "text/css"
          : "text/html") + "; charset=utf-8",
    );
    res.end(readFileSync("public/" + file));
  } catch {
    res.writeHead(400);
    res.end(
      "Check fields, duplicate reference or stale version. Refresh and review before retrying.",
    );
  }
}).listen(port, "127.0.0.1", () =>
  console.log("RecoverIQ http://127.0.0.1:" + port),
);
