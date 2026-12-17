import { HindsightClient } from "@vectorize-io/hindsight-client";
import { z } from "zod";
import {
  active,
  decide,
  dateOf,
  facts,
  type Invoice,
  type Log,
} from "./rules.ts";
import { bank, type Space, type Store } from "./store.ts";
export const statement = (e: Log) =>
  dateOf(e) +
  " operator confirmed invoice " +
  e.kind +
  ": " +
  (e.until
    ? "payment promised by " + e.until
    : e.fact === "None"
      ? "prior fact withdrawn"
      : e.fact) +
  ". Source " +
  e.id +
  (e.replaces ? " replaces " + e.replaces : "");
const signal = () => AbortSignal.timeout(45000);
export const query =
  "Which invoice paperwork was accepted, what payment promises were made and which routing or subject corrections apply now?";
export interface Memory {
  live: boolean;
  write: (scope: string, e: Log, retry: boolean) => Promise<void>;
  search: (scope: string, q: string, tag?: string) => Promise<string[]>;
  reflect: (scope: string, ids: string[]) => Promise<unknown>;
}
export class Live implements Memory {
  live = true;
  client = new HindsightClient({
    baseUrl: process.env.HINDSIGHT_URL!,
    apiKey: process.env.HINDSIGHT_KEY || undefined,
    maxAttempts: 1,
  });
  async write(scope: string, e: Log, retry: boolean) {
    if (
      retry &&
      (await this.client.getDocument(scope, e.id, { signal: signal() }))
    )
      return;
    await this.client.retain(scope, statement(e), {
      documentId: e.id,
      metadata: { source: e.id },
      timestamp: e.at,
      tags: [e.id],
      async: false,
      signal: signal(),
    });
  }
  async search(scope: string, q: string, tag?: string) {
    const r = await this.client.recall(scope, q, {
      budget: "low",
      maxTokens: 1400,
      types: ["world", "experience"],
      tags: tag ? [tag] : undefined,
      tagsMatch: "all_strict",
      signal: signal(),
    });
    return r.results.flatMap((x) =>
      x.document_id &&
      (!x.metadata?.source || x.metadata.source === x.document_id)
        ? [x.document_id]
        : [],
    );
  }
  async reflect(scope: string, ids: string[]) {
    const r = await this.client.reflect(
      scope,
      "Return only the exact source aliases from the allowed list that support the current invoice document process or correction. Exclude contradicted claims. Return an empty list if uncertain. Allowed references " +
        ids.join(", "),
      {
        tags: ids,
        tagsMatch: "any_strict",
        budget: "low",
        signal: signal(),
        responseSchema: {
          type: "object",
          properties: {
            sources: { type: "array", items: { type: "string", enum: ids } },
          },
          required: ["sources"],
          additionalProperties: false,
        },
      },
    );
    return r.structured_output ?? JSON.parse(r.text);
  }
}
export class Simulation implements Memory {
  live = false;
  data = new Map<string, Set<string>>();
  async write(scope: string, e: Log) {
    const rows = this.data.get(scope) || new Set<string>();
    rows.add(e.id);
    this.data.set(scope, rows);
  }
  async search(scope: string) {
    return [...(this.data.get(scope) || [])];
  }
  async reflect(scope: string, ids: string[]) {
    return { sources: ids.filter((x) => this.data.get(scope)?.has(x)) };
  }
}
export function verify(s: Space, i: Invoice, ids: string[]) {
  const valid = active(s.events.filter((e) => e.bid === i.bid));
  const routes = valid.filter((e) =>
    [facts[2], facts[4], facts[5]].some((x) => x === e.fact),
  );
  return valid.filter(
    (e) =>
      e.iid !== i.id &&
      ids.includes(e.id) &&
      e.fact !== "None" &&
      (!routes.includes(e) || routes.at(-1) === e),
  );
}
export async function run(s: Space, i: Invoice, m: Memory | null) {
  const start = performance.now(),
    current = s.events.filter((e) => e.iid === i.id && e.bid === i.bid);
  const scope = bank(s, i.bid);
  let recall = m ? "Empty bank" : "Disabled",
    reflect = "Insufficient evidence",
    selected: Log[] = [],
    hits: string[] = [];
  if (m)
    try {
      if (s.outbox.some((d) => d.bank === scope)) {
        hits = await m.search(scope, query);
      }
      selected = verify(s, i, hits);
      if (
        !hits.length &&
        s.outbox.some((d) => d.bank === scope && d.status !== "confirmed")
      )
        recall = "Pending delivery";
      if (hits.length)
        recall = selected.length ? "Verified sources" : "No relevant history";
      const ids = decide(i, current, selected).evidenceIds;
      if (ids.length) {
        for (let j = 0; j < 2; j++)
          try {
            const { sources } = z
              .strictObject({
                sources: z.array(z.string().refine((x) => ids.includes(x))),
              })
              .parse(await m.reflect(scope, ids));
            reflect = sources.length
              ? "Tentative support • " + [...new Set(sources)].join(", ")
              : "Insufficient evidence";
            break;
          } catch {
            reflect = "Reflection unavailable • using recall only";
          }
      }
    } catch {
      recall = "Recall unavailable • ledger only";
    }
  const answer = decide(i, current, selected);
  return {
    ...answer,
    recall,
    reflect,
    hits: [
      ...new Set(
        hits.filter((id) =>
          s.events.some((e) => e.bid === i.bid && e.id === id),
        ),
      ),
    ],
    ms: Math.round(performance.now() - start),
  };
}
const busy = new Set<string>();
export async function sync(db: Store, n: number, m: Memory, force = false) {
  const s = db.read(n);
  for (const d of s.outbox) {
    const e = s.events.find((x) => x.id === d.id)!;
    const lock = d.bank + d.id;
    if (
      d.bank !== bank(s, e.bid) ||
      busy.has(lock) ||
      d.status === "confirmed" ||
      (!force && (d.next > Date.now() || d.attempts >= 4))
    )
      continue;
    busy.add(lock);
    try {
      d.attempts++;
      d.status = "pending";
      d.next = Date.now() + 60000;
      const save = () =>
        db.change(n, (a) => {
          if (a.wid === s.wid)
            Object.assign(
              a.outbox.find((x) => x.id === d.id)!,
              d,
            );
        });
      save();
      try {
        await m.write(d.bank, e, d.attempts > 1);
        if ((await m.search(d.bank, statement(e), e.id)).includes(e.id)) {
          d.status = "confirmed";
          d.synced = new Date().toISOString();
          d.error = "";
        } else d.error = "Awaiting indexing";
      } catch (err) {
        d.status = "failed";
        d.error = String(err).includes("429")
          ? "Rate limited"
          : "Provider unavailable";
      }
      d.next = Date.now() + Math.min(120000, 2000 * 2 ** d.attempts);
      save();
    } finally {
      busy.delete(lock);
    }
  }
}
export async function adapter(db: Store) {
  if (process.env.HINDSIGHT_URL) return new Live();
  const m = new Simulation();
  for (const n of [1, 5, 20]) {
    const s = db.read(n);
    for (const d of s.outbox)
      if (d.status === "confirmed")
        await m.write(
          d.bank,
          s.events.find((e) => e.id === d.id)!,
        );
  }
  return m;
}
