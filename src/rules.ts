import { z } from "zod";
export const day = "2026-12-17";
export const localDay = (d: Date) =>
  d.toLocaleDateString("sv-SE", { timeZone: "Asia/Kolkata" });
export const delta = (a: string, b: string) =>
  (Date.parse(a) - Date.parse(b)) / 86400000;
export const plus = (a: string, n: number) =>
  new Date(Date.parse(a) + 86400000 * n).toISOString().slice(0, 10);
export const money = (n: number, c = "INR") =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: c,
    minimumFractionDigits: n % 100 ? 2 : 0,
  }).format(n / 100);
export const kinds = [
  "Document request",
  "Message",
  "Promise",
  "Proof supplied",
  "Correction",
  "Payment",
  "Settlement",
  "Dispute",
  "Resolved",
  "Snooze",
  "Reminder sent",
  "Outcome",
] as const;
export const facts = [
  "None",
  "PO and signed delivery note accepted",
  "Single reference via accounts payable replaces sales",
  "Goods receipt number in subject",
  "Use sales desk",
  "No routing preference",
  "Standard reminder worked",
] as const;
export const minor = z.number().int().positive().max(99999999999999);
const field = z.string().trim().min(1).max(100);
export const invoice = z
  .strictObject({
    ref: field,
    buyer: field,
    issued: z.iso.date(),
    due: z.union([z.iso.date(), z.literal("")]),
    amount: minor,
    currency: z.enum(["INR", "USD", "EUR"]),
    po: z.string().max(80),
    proof: z.boolean(),
    grn: z.string().max(80),
  })
  .refine((i) => !i.due || i.due >= i.issued);
export type Invoice = z.infer<typeof invoice> & {
  id: string;
  bid: string;
  version: number;
};
export const entry = z
  .strictObject({
    kind: z.enum(kinds),
    note: z.string().trim().max(1500),
    fact: z.enum(facts).default("None"),
    until: z.iso.date().optional(),
    value: minor.optional(),
    replaces: z.string().min(1).max(64).optional(),
  })
  .refine(
    (e) =>
      Boolean(e.until) === ["Promise", "Snooze"].includes(e.kind) &&
      Boolean(e.value) === ["Payment", "Settlement"].includes(e.kind) &&
      (e.fact === "None" || ["Correction", "Outcome"].includes(e.kind)) &&
      Boolean(e.note || e.value || e.until || e.replaces || e.fact !== "None"),
  );
export type Log = z.infer<typeof entry> & {
  id: string;
  iid: string;
  bid: string;
  at: string;
  recorded: string;
  source: string;
  actor: string;
  key: string;
};
export const dateOf = (e: Log) => localDay(new Date(e.at));
export function active(events: Log[], today = day) {
  const valid = events.filter((e) => dateOf(e) <= today);
  const old = new Set(valid.map((e) => e.replaces));
  return valid.filter((e) => !old.has(e.id));
}
export function state(i: Invoice, events: Log[], today = day) {
  const rows = active(
    events.filter((e) => e.iid === i.id),
    today,
  );
  const last = (...ks: string[]) => rows.findLast((e) => ks.includes(e.kind));
  const paid = rows.reduce((n, e) => n + (e.value || 0), 0);
  const balance = i.amount - paid,
    promise = last("Promise")?.until,
    snooze = rows
      .filter((e) => e.kind === "Snooze")
      .map((e) => e.until!)
      .sort()
      .at(-1),
    sent = last("Reminder sent");
  // A later note must not silently invalidate an unexpired agreement.
  const conflict =
    balance > 0 &&
    rows.some(
      (e) => e.kind === "Promise" && e.until! >= today && e.until !== promise,
    );
  const overdue = i.due ? Math.max(0, delta(today, i.due)) : 0;
  const proof = i.proof || !!last("Proof supplied");
  const dispute = last("Dispute", "Resolved")?.kind === "Dispute";
  return {
    balance,
    paid,
    promise,
    conflict,
    snooze,
    overdue,
    age: delta(today, i.issued),
    proof,
    dispute,
    request: last("Document request"),
    missed: !conflict && !!promise && promise < today && balance > 0,
    cool: sent
      ? plus(dateOf(sent), Number(process.env.COOLDOWN_DAYS || 3))
      : undefined,
  };
}
export const result = z.strictObject({
  action: z.enum([
    "clarify",
    "wait",
    "request_document",
    "prepare_followup",
    "resolve_dispute",
    "reconcile",
    "close",
    "human_review",
  ]),
  reason: z.string(),
  draft: z.string().nullable(),
  reviewOn: z.iso.date().nullable(),
  evidenceIds: z.array(z.string()),
  unknowns: z.array(z.string()),
  requiresApproval: z.literal(true),
});
export type Result = z.infer<typeof result>;
export function decide(
  i: Invoice,
  events: Log[],
  history: Log[],
  today = day,
): Result {
  const s = state(i, events, today),
    amt = money(s.balance, i.currency);
  function make(
    action: Result["action"],
    reason: string,
    draft: string | null = null,
    reviewOn: string | null = plus(today, 1),
    sources: Log[] = [],
    unknowns: string[] = [],
  ) {
    return result.parse({
      action,
      reason,
      draft,
      reviewOn,
      evidenceIds: sources.map((e) => e.id),
      unknowns,
      requiresApproval: true,
    });
  }
  if (s.balance < 0)
    return make("reconcile", "Overpayment • reconcile the excess");
  if (!s.balance) return make("close", "Paid in full", null, null);
  if (s.dispute)
    return make("resolve_dispute", "Open dispute • resolve before collection");
  if (!i.due) return make("human_review", "Confirm agreed due date");
  if (s.conflict)
    return make(
      "human_review",
      "Conflicting promise dates • withdraw the incorrect entry before following up",
    );
  if (s.snooze && s.snooze >= today)
    return make("wait", "Snoozed through " + s.snooze, null, plus(s.snooze, 1));
  if (s.promise && s.promise >= today)
    return make(
      "wait",
      "Payment promised by " + s.promise,
      null,
      plus(s.promise, 1),
    );
  if (s.cool && s.cool > today)
    return make("wait", "Reminder cooldown", null, s.cool);
  if (!s.request && !s.overdue)
    return make("wait", "Within agreed terms", null, plus(i.due, 1));
  const find = (...ns: number[]) =>
    history.findLast((e) => ns.some((n) => e.fact === facts[n]));
  const docs = find(1),
    route = find(2, 4, 5),
    grn = find(3),
    success = find(6);
  const ap = route?.fact === facts[2],
    sales = route?.fact === facts[4];
  const lead = "Hello, regarding " + i.ref + " (" + amt + " outstanding), ";
  if (grn && !i.grn)
    return make(
      "request_document",
      "Confirm goods receipt number before drafting",
      null,
      plus(today, 1),
      [grn],
      ["Goods receipt number"],
    );
  if (s.request && !docs && !ap && !sales && !grn)
    return make(
      "clarify",
      "Paperwork requested • preferred process unknown",
      lead + "which document do you need?",
      plus(today, 1),
      [],
      ["Missing document"],
    );
  const sources = [route, grn, s.request ? docs : success].filter(
    (e): e is Log => !!e,
  );
  const detail =
    s.request && docs && (ap || sales)
      ? " Are the PO and signed delivery note the paperwork you mean?"
      : "";
  const wording = ap
    ? "can accounts payable confirm receipt under this single consolidated reference?"
    : sales
      ? "could the sales desk confirm receipt?"
      : s.request
        ? docs
          ? "do you mean the PO and signed delivery note?"
          : "could you clarify the paperwork needed?"
        : "could you confirm the expected payment date?";
  return make(
    "prepare_followup",
    [
      ap
        ? "Consolidate through accounts payable"
        : sales
          ? "Route via sales desk"
          : s.missed
            ? "Promise elapsed"
            : "Review follow-up",
      s.request && docs ? "Check PO and signed delivery note availability" : "",
      s.proof ? "Proof already supplied" : "",
      grn ? "Include receipt in subject" : "",
    ]
      .filter(Boolean)
      .join(" • "),
    (grn ? "Subject: " + i.grn + " / " + i.ref + "\n" : "") +
      lead +
      wording +
      detail,
    plus(today, 2),
    sources,
  );
}
