import { DatabaseSync } from "node:sqlite";
import { randomUUID as uid, createHash } from "node:crypto";
import {
  entry,
  invoice,
  day,
  state,
  active,
  plus,
  facts,
  type Invoice,
  type Log,
} from "./rules.ts";
export type Delivery = {
  id: string;
  bank: string;
  status: "pending" | "confirmed" | "failed";
  attempts: number;
  next: number;
  error: string;
  synced?: string;
};
export type Space = {
  wid: string;
  actor: string;
  step: number;
  items: Invoice[];
  events: Log[];
  outbox: Delivery[];
};
export const bank = (s: Space, bid: string) =>
  "riq-" +
  createHash("sha256")
    .update(s.wid + ":" + bid)
    .digest("hex")
    .slice(0, 32);
export function add(s: Space, input: unknown) {
  const i = invoice.parse(input);
  if (
    i.issued > day ||
    s.items.some((x) => x.ref.toLowerCase() === i.ref.toLowerCase())
  )
    throw Error("Invalid date or duplicate");
  const bid =
    s.items.find((x) => x.buyer.toLowerCase() === i.buyer.toLowerCase())?.bid ||
    uid();
  const item = { ...i, id: uid(), bid, version: 0 };
  s.items.push(item);
  return item;
}
export function append(
  s: Space,
  i: Invoice,
  data: unknown,
  key: string,
  version: number,
  id: string = uid(),
  date = day,
) {
  if (!s.items.includes(i)) throw Error("Scope");
  const e = entry.parse(data);
  const previous = s.events.find((x) => x.key === key);
  if (previous) {
    if (
      previous.iid !== i.id ||
      Object.keys(entry.shape).some(
        (k) => previous[k as keyof Log] !== e[k as keyof typeof e],
      )
    )
      throw Error("Key reused");
    return previous;
  }
  if (version !== i.version) throw Error("Stale");
  if (e.value && !Number.isSafeInteger(state(i, s.events).paid + e.value))
    throw Error("Unsafe payment total");
  if (e.kind === "Resolved" && !state(i, s.events).dispute)
    throw Error("No dispute to resolve");
  const prior = active(s.events).find((x) => x.id === e.replaces);
  if (
    e.replaces &&
    (!prior ||
      prior.bid !== i.bid ||
      (prior.iid !== i.id &&
        (!prior.fact || prior.fact === "None" || e.kind !== "Correction")) ||
      !["Correction", prior.kind].includes(e.kind))
  )
    throw Error("Invalid correction");
  if (
    e.kind === "Settlement" &&
    state(
      i,
      s.events.filter((x) => x !== prior),
    ).balance !== e.value
  )
    throw Error("Check settlement");
  if (e.kind === "Snooze" && e.until! < day) throw Error("Past");
  const recorded = new Date().toISOString();
  const row = {
    ...e,
    id,
    iid: i.id,
    bid: i.bid,
    recorded,
    at: date + "T06:30:00.000Z",
    actor: s.actor,
    key,
    source: key.startsWith("seed-") ? "Fixture" : "Operator",
  };
  s.events.push(row);
  i.version++;
  if (e.fact !== "None" || e.kind === "Promise" || e.replaces)
    s.outbox.push({
      id,
      bank: bank(s, i.bid),
      attempts: 0,
      status: "pending",
      next: 0,
      error: "",
    });
  return row;
}
export function seed(step: number): Space {
  const s: Space = {
    wid: uid(),
    actor: uid(),
    step,
    items: [],
    events: [],
    outbox: [],
  };
  function make(
    buyer: string,
    ref: string,
    amount: number,
    due = "2026-12-09",
  ) {
    return add(s, {
      buyer,
      ref,
      amount,
      due,
      issued: "2026-11-01",
      proof: false,
      currency: "INR",
      po: "",
      grn: "",
    });
  }
  const a = "Kaveri Tools",
    b = "Deccan Looms",
    c = "Lotus Paper Co.";
  const target = make(a, "INV-1042", 12000000),
    hold = make(b, "INV-1038", 5420000),
    fresh = make(a, "INV-1051", 3750000),
    other = make(c, "INV-1049", 1820000),
    p = make(c, "INV-1054", 4200000);
  const old = make(a, "INV-0982", 2300000),
    alt = make(a, "INV-0991", 6400000),
    past = make(b, "INV-0980", 3100000);
  function log(
    i: Invoice,
    id: string,
    kind: string,
    note: string,
    more = {},
    date = day,
  ) {
    append(s, i, { kind, note, ...more }, "seed-" + id, i.version, id, date);
  }
  const history = [
    "Invoice delivered",
    "Asked for order details",
    "Delivery receipt located",
    "PO and signed delivery note accepted",
    "Receipt acknowledged",
    "Sales desk handled references",
    "Statement reviewed",
    "Amount verified",
    "First invoice paid",
    "Next order delivered",
    "Requested copy",
    "Copy provided",
    "Checking internally",
    "New AP contact",
    "Sales no longer handles invoices. Use one consolidated reference via accounts payable.",
    "AP acknowledged",
    "Reconciliation in progress",
    "Payment promised",
    "Payment advice received",
    "Second invoice paid",
  ];
  history.slice(0, step).forEach((note, j) => {
    const n = j + 1,
      i = n <= 9 ? old : alt;
    const data: any =
      n === 4
        ? { fact: facts[1] }
        : n === 6
          ? { fact: facts[4] }
          : n === 15
            ? { fact: facts[2], replaces: "E006" }
            : n === 18
              ? { until: "2026-12-07" }
              : n === 9 || n === 20
                ? { value: i.amount }
                : {};
    log(
      i,
      "E" + String(n).padStart(3, "0"),
      n === 15
        ? "Correction"
        : data.fact
          ? "Outcome"
          : data.value
            ? "Settlement"
            : n === 18
              ? "Promise"
              : [2, 11].includes(n)
                ? "Document request"
                : n === 12
                  ? "Proof supplied"
                  : "Message",
      note,
      data,
      plus("2026-11-15", j),
    );
  });
  log(
    past,
    "B01",
    "Outcome",
    "Reminder acknowledged",
    { fact: facts[6] },
    "2026-12-01",
  );
  log(past, "B02", "Settlement", "Paid", { value: past.amount }, "2026-12-02");
  log(
    target,
    "T01",
    "Payment",
    "Bank receipt confirmed",
    { value: 3000000 },
    "2026-12-05",
  );
  log(
    hold,
    "B03",
    "Dispute",
    "Two boxes short. Investigate delivery.",
    {},
    "2026-12-10",
  );
  log(
    p,
    "L01",
    "Promise",
    "Buyer committed",
    { until: "2026-12-22" },
    "2026-12-16",
  );
  log(
    target,
    "T02",
    "Document request",
    "We’re checking this. Can you send the paperwork again?",
  );
  log(
    fresh,
    "N01",
    "Document request",
    "Could you resend the supporting records?",
  );
  log(other, "L02", "Document request", "Which papers can you send?");
  return s;
}
export class Store {
  db: DatabaseSync;
  constructor(path: string) {
    this.db = new DatabaseSync(path);
    this.db.exec(
      "PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS spaces(step INTEGER PRIMARY KEY,data TEXT); CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY,wid TEXT,data TEXT,decision TEXT,decided TEXT)",
    );
  }
  read(n: number): Space {
    const row = this.db.prepare("SELECT data FROM spaces WHERE step=?").get(n);
    if (!row) throw Error("Seed first");
    return JSON.parse(String(row.data));
  }
  change<T>(n: number, fn: (s: Space) => T, reset = false): T {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const s = reset ? seed(n) : this.read(n),
        out = fn(s);
      this.db
        .prepare("INSERT OR REPLACE INTO spaces VALUES(?,?)")
        .run(n, JSON.stringify(s));
      this.db.exec("COMMIT");
      return out;
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  init() {
    for (const n of [1, 5, 20])
      if (!this.db.prepare("SELECT step FROM spaces WHERE step=?").get(n))
        this.change(n, () => {}, true);
  }
}
