# When Is a Hindsight Write Actually Searchable?

A freshly confirmed preference took 3,986 milliseconds to become searchable in a live test. The next process found it by asking a different question. The interesting number is the interval between those two operations, because an operator can leave a screen in much less time than that.

RecoverIQ is a small accounts receivable console. An operator can tell it that a particular buyer requires a goods receipt number in the subject of future messages. That preference should affect another invoice for the same buyer. In the demonstration the second invoice has no receipt number. The right response is to pause the draft and ask for the missing field.

Before the preference is available, the assistant can reasonably ask which paperwork the buyer needs. After retrieval, that question is incomplete. An operator who sees a confirmation toast and immediately moves to the second invoice might get the old behavior and conclude that the software forgot. There are several ways to produce that symptom. Each calls for a different recovery step.

## Start with the transaction

The application first accepts a structured event. A note can accompany it, but the note stays local. The operator selects the preference and reviews a preview before saving. That confirmation establishes what the application may retain. It also creates a stable source reference that the operator can look up later.

A SQLite transaction stores the event and a delivery entry together. The entry includes the destination scope, an attempt count, the next eligible attempt and a short status. There is no remote call inside the transaction. A slow service should have no reason to hold the local writer lock while another invoice waits for an edit.

Consider what happens if the process stops immediately after committing. The operator's work is still present. The next process reads a pending delivery and has enough information to try it. If the transaction rolled back instead, there is no orphaned delivery describing an event the operator cannot find. This small invariant is more useful than a loading indicator that disappears when a browser closes.

![Trace with searchable source records, attempt counts and a separate reflection result](../../evidence/trace.png)

## Acknowledgment and visibility

The Hindsight adapter requests synchronous retention with a stable document identifier and metadata linking the statement to its source. It then makes a separate search using the event tag. The check in src/memory.ts is short enough to read in the middle of the delivery loop.

```ts
await m.write(d.bank, e, d.attempts > 1);
if ((await m.search(d.bank, statement(e), e.id)).includes(e.id)) {
  d.status = "confirmed";
  d.synced = new Date().toISOString();
  d.error = "";
} else d.error = "Awaiting indexing";
```

That search answers a limited question. Can this application retrieve the identifier of the document it just retained? It cannot prove that a future question about an invoice will retrieve the same document. A targeted lookup is much easier than finding a relevant preference in a broader search. That distinction motivated a second test.

The live smoke runner uses a new synthetic scope. It writes a correction and checks for visibility within a bounded period. A child process then asks which identifier belongs in an email heading. The stored statement uses the language of a goods receipt number in a subject. The process validates the returned source against the authorized ledger and makes another request using a separate buyer bank.

The unrelated bank returned no results in the saved run. The authorized bank supplied the original reference. A later reflection cited it too. When the rules applied the result to a new invoice, the generic clarification became a request for the goods receipt number. No message left the application. This sequence covers a different failure surface from reading a document back by its ID.

## The ambiguous timeout

A timeout can happen after a server has accepted a write. Resending immediately with a new document identifier would make it difficult to distinguish two independent confirmations from a duplicated request. RecoverIQ keeps the same identifier and checks whether the document already exists before sending another attempt. If it exists, the application can proceed to visibility testing.

That approach still has limits. Two workers could race during a lookup and both decide to write. The demo uses a single server process and an in-process set of busy deliveries. A deployment with multiple workers would need leases or an equivalent coordination mechanism. Treating a local set as a distributed lock would leave a gap precisely where retries matter most.

A separate problem occurs when the service is healthy but busy. The application records a sanitized rate limit status and schedules later attempts with a cap. It stops automatic retries after four attempts. A person can inspect the trace and retry after the service recovers. Showing that state matters because indefinite retries can make a quiet failure look like normal background activity.

The regression suite exercises this path without consuming real service capacity. A test adapter throws a rate limit error. The test closes SQLite, opens the same file through a fresh store and manually retries. A second test lets the write succeed while returning no search hits. The delivery stays pending. Together they distinguish a rejected operation from an accepted operation whose evidence is still missing.

## Reading a latency number honestly

The observed interval includes the network request and the visibility check. It is a measurement of the application path for one synthetic event. It gives no guarantee about a different model, bank size, network or day. A fixed four second sleep would turn one observation into a brittle dependency. Polling for the actual reference gives the test a meaningful success condition.

There is a useful operational lesson in the difference between these checks. A person reviewing a failed recommendation needs to know whether the original correction was saved, whether the provider could find it and whether the next decision selected it. Putting all three under a single green indicator makes diagnosis harder. A short trace can answer those questions without exposing the original message or a provider payload.



One further test would interrupt a process between remote acceptance and the local status update. The existing restart test covers a known failure, which is easier to reason about. An interrupted acknowledgment would exercise the document lookup against a real remote write. Watching whether that recovery changes the number of stored sources would be a better foundation for a reliability claim than a successful demonstration on a quiet network.

## Reproduce the decision

The [RecoverIQ repository](https://github.com/VrajeshChary/RecoverIQ) includes the application, synthetic fixtures and test results.

The shortest route through the test is to run npm test, inspect the pending write and rate limit cases, then execute npm run live in a project with an authorized Hindsight server configured. The latter uses a unique synthetic scope, writes one preference and launches a child process to read it. Its output file is evidence/live.json. Check the status, the time to searchability, the source returned for the second question and the empty response from the unrelated bank. The ID should change on a new run.

The application path adds another check. In a disposable workspace log a correction using the goods receipt subject preference. Preview it, confirm it and inspect Memory trace before moving to another invoice. If the entry is pending, allow the next attempt or refresh after indexing. A successful write followed by a missing reference deserves investigation even if the rest of the interface looks normal.

Keep the simulated run alongside this test. It provides a way to exercise the retry logic without inducing a real outage or deliberately hitting a provider limit. Keep its results labeled separately.

For the implementation behind these calls, see the [Hindsight source repository](https://github.com/vectorize-io/hindsight) and the [Hindsight documentation](https://hindsight.vectorize.io/). The [guide to agent memory](https://vectorize.io/what-is-agent-memory) gives useful background on carrying experience across sessions.

Project discussion · [Code.in](https://code.in/)
