import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import type { api } from "./server.ts";
import { money, day, kinds, facts, dateOf, type Log } from "./rules.ts";
import "./style.css";
type View = Awaited<ReturnType<typeof api>>;
const title = (s: string) =>
  s[0].toUpperCase() + s.slice(1).replaceAll("_", " ");
const initial = JSON.parse(sessionStorage.getItem("focus") || "{}");
function App() {
  const [v, set] = useState<View>(),
    [busy, loading] = useState(false),
    [error, fail] = useState(""),
    [draft, edit] = useState(""),
    [panel, show] = useState(""),
    [compare, toggle] = useState(false),
    [kind, pick] = useState<string>("Correction"),
    [preview, confirmData] = useState<any>(),
    [search, filter] = useState(""),
    [queue, list] = useState(false);
  async function load(
    op = "view",
    data?: unknown,
    id = v?.i.id,
    step = v?.step || 20,
  ) {
    loading(true);
    fail("");
    try {
      const res = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step,
          op,
          id,
          version: v?.i.version,
          key: op === "review" ? v?.rid : crypto.randomUUID(),
          data,
        }),
      });
      if (!res.ok) throw Error(await res.text());
      const next: View = await res.json();
      set(next);
      edit(next.on.draft || "");
      show("");
      confirmData(null);
      list(false);
      if (op !== "review") window.scrollTo(0, 0);
      sessionStorage.setItem("focus", JSON.stringify({ id: next.i.id, step }));
    } catch (e) {
      fail(String(e));
    } finally {
      loading(false);
    }
  }
  useEffect(() => {
    void load("view", undefined, initial.id, initial.step ?? 1);
  }, []);
  if (!v)
    return (
      <main>
        {error || "Reading invoice ledger…"}{" "}
        {error && <button onClick={() => location.reload()}>Retry</button>}
      </main>
    );
  const { i, items, on, off, events, deliveries } = v;
  const x = items.find((a) => a.id === i.id)!,
    cash = (n: number) => money(n, i.currency);
  const current = events.filter((e) => e.iid === i.id).reverse(),
    pending = deliveries.filter((d) => d.status !== "confirmed").length;
  const rows = items.filter((a) =>
    (a.buyer + " " + a.ref).toLowerCase().includes(search.toLowerCase()),
  );
  const refs = (ids: string[]) =>
    ids.map((id) => (
      <a key={id} href={"#e" + id}>
        {id.slice(0, 8)}
      </a>
    ));
  const synced = deliveries
    .map((d) => d.synced || "")
    .sort()
    .at(-1);
  function phrase(t: string, key: number) {
    const fact = /signed delivery/i.test(t)
      ? facts[1]
      : /sales desk/i.test(t)
        ? facts[4]
        : facts[2];
    const source = events.find(
      (e) => e.fact === fact && on.evidenceIds.includes(e.id),
    );
    return source ? (
      <a
        className="phrase"
        key={key}
        href={"#e" + source.id}
        title={"Source " + source.id}
      >
        <mark>{t}</mark>
      </a>
    ) : (
      t
    );
  }
  function event(e: Log, printed = false) {
    return (
      <article id={(printed ? "print-" : "e") + e.id} key={e.id}>
        <small>
          {dateOf(e)} · {e.source} · {items.find((a) => a.id === e.iid)?.ref}
        </small>
        <div>
          <b>
            {e.kind}{" "}
            {e.value
              ? money(e.value, items.find((a) => a.id === e.iid)!.currency)
              : e.until}
          </b>{" "}
          <code>{e.id}</code>
        </div>
        {e.note}
        <div>
          {e.fact !== "None" && e.fact}{" "}
          {e.replaces && <>replaces {refs([e.replaces])}</>}{" "}
          {events.some((a) => a.replaces === e.id) && <mark>Superseded</mark>}
        </div>
      </article>
    );
  }
  function open(p: string) {
    show(p);
    confirmData(null);
    fail("");
  }
  function submit(form: HTMLFormElement) {
    const data: any = Object.fromEntries(new FormData(form));
    for (const k of ["value", "amount"])
      if (data[k]) data[k] = Math.round(Number(data[k]) * 100);
    if (panel === "create") data.proof = !!data.proof;
    if (data.replaces === "") delete data.replaces;
    confirmData(data);
  }
  return (
    <>
      <header>
        <strong>
          <span>↗</span> RecoverIQ
        </strong>
        <small>Studio Brass &nbsp; / &nbsp; Synthetic workspace</small>
        <button onClick={() => open("trace")}>
          {v.live ? "Live Hindsight" : "Simulation"} ·{" "}
          {pending ? pending + " unsynced" : "Trace ↗"}
        </button>
      </header>
      {busy && <div role="status">Checking evidence…</div>}
      {error && <p role="alert">{error}</p>}
      <fieldset disabled={busy}>
        <nav>
          <div>
            <b>Preloaded interactions</b>{" "}
            {([1, 5, 20] as const).map((n) => (
              <button
                key={n}
                aria-pressed={n === v.step}
                onClick={() => load("view", undefined, "", n)}
              >
                {n}
              </button>
            ))}
          </div>
          <small>As of 17 Dec 2026 · IST</small>
          <button className="compare" onClick={() => toggle(!compare)}>
            {compare ? "Hide comparison" : "Compare memory"}
          </button>
        </nav>
        <main className={queue ? "queue" : ""}>
          <aside>
            <div className="line">
              <h2>
                Invoices <small>{items.length}</small>
              </h2>
              <button onClick={() => open("create")}>＋ New</button>
            </div>
            <input
              aria-label="Find invoice"
              placeholder="Search buyer or invoice"
              value={search}
              onChange={(e) => filter(e.target.value)}
            />
            {rows.map((a) => (
              <button
                key={a.id}
                className="row"
                aria-pressed={a.id === i.id}
                onClick={() => load("view", undefined, a.id)}
              >
                <span className="line">
                  <b>{a.buyer}</b>
                  <b>{money(a.balance, a.currency)}</b>
                </span>
                <small>
                  {a.ref} ·{" "}
                  <span className={a.dispute ? "red" : ""}>
                    {a.dispute
                      ? "Disputed"
                      : !a.balance
                        ? "Settled"
                        : a.conflict
                          ? "Review promises"
                          : a.promise && !a.missed
                            ? "Promised"
                            : a.request
                              ? "Paperwork"
                              : title(a.status)}
                  </span>
                </small>
              </button>
            ))}
            {!rows.length && <p>No matches</p>}
            <button onClick={() => open("import")}>Import CSV</button>{" "}
            <button onClick={() => open("reset")}>Reset demo</button>
          </aside>
          <section>
            <button className="mobile" onClick={() => list(true)}>
              ← Invoices
            </button>
            <div className="line">
              <div>
                <small>
                  {i.ref} &nbsp; / &nbsp; {i.currency}
                </small>
                <h1>{i.buyer}</h1>
              </div>
              <div className="total">
                <small>Outstanding</small>
                <h1>{cash(x.balance)}</h1>
              </div>
            </div>
            <div className="metrics">
              <span>
                Invoice <b>{cash(i.amount)}</b>
              </span>
              <span>
                Paid <b>{cash(x.paid)}</b>
              </span>
              <span>
                Due {i.due || "unknown"}{" "}
                <b className="red">
                  {x.balance > 0 && x.overdue
                    ? x.overdue + " days overdue"
                    : title(x.status)}
                </b>
              </span>
              <span>
                Promise{" "}
                <b>
                  {x.conflict ? "Conflicting dates" : x.promise || "None"}{" "}
                  {x.missed ? "· missed" : ""}
                </b>
              </span>
            </div>
            {x.request && (
              <blockquote>
                <small>Buyer request · {dateOf(x.request)}</small>
                <div>“{x.request.note}”</div>
              </blockquote>
            )}
            {compare && (
              <div className="pair">
                {[off, on].map((a, j) => (
                  <div key={j}>
                    <small>
                      {j
                        ? "With memory · " + on.recall
                        : "Memory off · same invoice"}
                    </small>
                    <h3>{title(a.action)}</h3>
                    {a.reason}
                    <p>
                      {a.draft &&
                        a.draft
                          .split(
                            /(accounts payable|single consolidated reference|PO and signed delivery note|sales desk)/gi,
                          )
                          .map((t, k) => (k % 2 && j ? phrase(t, k) : t))}
                    </p>
                    {refs(a.evidenceIds)}
                  </div>
                ))}
              </div>
            )}
            <div className="card">
              <div className="line">
                <small>Next action · {on.recall}</small>
                <small>
                  {on.reviewOn ? "Review " + on.reviewOn : "Complete"}
                </small>
              </div>
              {on.reflect.includes("unavailable") && <p>{on.reflect}</p>}
              <h2>{title(on.action)}</h2>
              {on.reason} {refs(on.evidenceIds)}
              {on.draft && (
                <>
                  <textarea
                    aria-label="Editable draft"
                    rows={3}
                    value={draft}
                    onChange={(e) => edit(e.target.value)}
                  />
                  <button
                    className="primary"
                    onClick={() =>
                      load(
                        "review",
                        { choice: "Approved locally", draft },
                        i.id,
                      )
                    }
                  >
                    Approve locally
                  </button>{" "}
                  <button
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(draft);
                        fail("Copied locally • nothing sent");
                      } catch {
                        fail("Select draft and copy manually");
                      }
                    }}
                  >
                    Copy
                  </button>{" "}
                </>
              )}
              <button
                onClick={() => load("review", { choice: "Rejected", draft })}
              >
                Reject
              </button>{" "}
              <button
                onClick={() => {
                  pick("Snooze");
                  open("event");
                }}
              >
                Snooze
              </button>
              {v.last && (
                <details>
                  <summary>
                    Previous decision · {v.last.choice} · nothing sent
                  </summary>
                  {v.last.draft}
                </details>
              )}
            </div>
            <div className="line tools">
              <button
                className="primary"
                onClick={() => {
                  pick("Correction");
                  open("event");
                }}
              >
                ＋ Log event
              </button>
              <button onClick={() => open("trace")}>Memory trace</button>
              <button onClick={() => print()}>Print evidence</button>
            </div>
            <h2>Evidence timeline</h2>
            <p>
              Issued {i.issued} · {x.age} days old · PO {i.po || "missing"} ·
              Delivery proof {x.proof ? "provided" : "unconfirmed"} · Receipt{" "}
              {i.grn || "missing"}
            </p>
            {current.map((e) => event(e))}
            <h3>Other invoices · {i.buyer}</h3>
            {events
              .filter((e) => e.iid !== i.id)
              .reverse()
              .map((e) => event(e))}
          </section>
        </main>
      </fieldset>
      {panel && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={() => open("")}
        >
          <div className="line">
            <h2>{title(panel)}</h2>
            <button onClick={() => open("")}>Close</button>
          </div>
          {error && <p role="alert">{error}</p>}
          {busy && <p>Working…</p>}
          {panel === "trace" ? (
            <>
              <b>
                {v.live ? "Live Hindsight" : "Offline simulation"} · {on.ms} ms
              </b>
              <p>Last searchable {synced || "—"}</p>
              <p>
                Recall · {on.recall} {on.hits.join(", ")}
              </p>
              <p>Reflect · {on.reflect}</p>
              <button disabled={busy} onClick={() => load("retry")}>
                Retry & refresh
              </button>
              {deliveries.map((d) => (
                <article key={d.id}>
                  Retain · {d.text}
                  <div>
                    <b>{d.status === "confirmed" ? "Searchable" : d.status}</b>{" "}
                    · attempts {d.attempts} {d.error}
                  </div>
                </article>
              ))}
            </>
          ) : panel === "reset" ? (
            <button disabled={busy} onClick={() => load("reset")}>
              Replace this synthetic checkpoint only
            </button>
          ) : (
            <>
              <form
                hidden={!!preview}
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(e.currentTarget);
                }}
              >
                {panel === "event" ? (
                  <>
                    <label>
                      Confirmed type
                      <select
                        name="kind"
                        value={kind}
                        onChange={(e) => pick(e.target.value)}
                      >
                        {kinds.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Original note (local)
                      <textarea
                        name="note"
                        placeholder="Record what happened"
                      />
                    </label>
                    {["Correction", "Outcome"].includes(kind) && (
                      <label>
                        Verified buyer preference
                        <select name="fact">
                          {facts.map((f) => (
                            <option key={f}>{f}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    {["Promise", "Snooze"].includes(kind) && (
                      <label>
                        Through
                        <input type="date" name="until" required />
                      </label>
                    )}
                    {["Payment", "Settlement"].includes(kind) && (
                      <label>
                        Confirmed amount
                        <input
                          name="value"
                          type="number"
                          step=".01"
                          min=".01"
                          defaultValue={
                            kind === "Settlement" ? x.balance / 100 : undefined
                          }
                          required
                        />
                      </label>
                    )}
                    {kind === "Correction" && (
                      <label>
                        Withdraw prior fact (optional)
                        <select name="replaces">
                          <option value="">No withdrawal</option>
                          {events
                            .filter(
                              (e) =>
                                (e.iid === i.id || e.fact !== "None") &&
                                !events.some((a) => a.replaces === e.id),
                            )
                            .map((e) => (
                              <option key={e.id} value={e.id}>
                                {e.id} · {e.kind} {e.until} {e.note}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                  </>
                ) : panel === "import" ? (
                  <label>
                    Paste CSV with header • amount in minor units
                    <textarea
                      required
                      rows={6}
                      name="csv"
                      defaultValue={
                        "ref,buyer,issued,due,amount,currency,po,proof,grn\n"
                      }
                    />
                  </label>
                ) : (
                  <>
                    {[
                      "ref",
                      "buyer",
                      "issued",
                      "due",
                      "amount",
                      "po",
                      "grn",
                    ].map((k) => (
                      <label key={k}>
                        {(
                          {
                            ref: "Invoice reference",
                            po: "Purchase order",
                            grn: "Goods receipt number",
                          } as any
                        )[k] || title(k)}
                        <input
                          name={k}
                          required={[
                            "ref",
                            "buyer",
                            "issued",
                            "amount",
                          ].includes(k)}
                          type={
                            ["issued", "due"].includes(k)
                              ? "date"
                              : k === "amount"
                                ? "number"
                                : "text"
                          }
                          step={k === "amount" ? ".01" : undefined}
                          max={k === "issued" ? day : undefined}
                        />
                      </label>
                    ))}
                    <label>
                      Currency
                      <select name="currency">
                        <option>INR</option>
                        <option>USD</option>
                        <option>EUR</option>
                      </select>
                    </label>
                    <label>
                      <input type="checkbox" name="proof" /> Delivery proof
                      supplied
                    </label>
                  </>
                )}
                <button>Preview</button>
              </form>
              {preview && (
                <>
                  <h3>Review before saving</h3>Amounts below in minor units.
                  Corrections withdraw the entire selected entry.
                  <pre>{JSON.stringify(preview, null, 2)}</pre>
                  <button disabled={busy} onClick={() => confirmData(null)}>
                    Edit
                  </button>{" "}
                  <button
                    disabled={busy}
                    className="primary"
                    onClick={() => load(panel, preview.csv ?? preview)}
                  >
                    Confirm
                  </button>
                </>
              )}
            </>
          )}
        </dialog>
      )}
      <div className="print">
        <h1>Working record for human review</h1>
        {day} · {i.buyer} · {i.ref} · Issued {i.issued} · Due{" "}
        {i.due || "unknown"}
        <h2>
          {cash(i.amount)} less {cash(x.paid)} = {cash(x.balance)}
        </h2>
        PO {i.po || "missing"} · Delivery proof{" "}
        {x.proof ? "provided" : "missing"} · Goods receipt {i.grn || "missing"}
        {current.map((e) => event(e, true))}
      </div>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
