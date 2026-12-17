# Keeping Invoice Arithmetic Independent of Hindsight Recall

The strongest result in one invoice test was a pair of identical screens. A buyer had responded to a previous reminder, and Hindsight could retrieve that outcome. The next delivery was disputed. With memory enabled or disabled, RecoverIQ routed the case to resolution and produced no collection draft.

It is tempting to evaluate an agent by looking for visible changes whenever a new capability is switched on. Accounts receivable offers a useful counterexample. A successful reminder on Monday tells a supplier very little about whether a shipment on Tuesday arrived intact. A system that learns the first lesson too broadly can create work for the person handling the second.

The distinction becomes easier to see through the other invoice in the demonstration. A supplier issued a bill for ₹1,20,000 and recorded a payment of ₹30,000. The outstanding amount is ₹90,000. Over three checkpoints the agent changes its question, the documents it mentions and the route it suggests. The balance must remain identical throughout.

![Both comparison arms show resolve dispute on a delivery shortage with no collection draft](../../evidence/hold.png)

## Decide which facts can travel

The unit of financial calculation is an invoice. The unit of a document preference can be a buyer. Those scopes overlap, which makes it easy to mix them up. If a retrieval system finds that a buyer paid after receiving a signed delivery note, the document preference might be useful again. The old payment cannot be applied to a new invoice.

RecoverIQ stores amounts in integer minor units. Each confirmed payment belongs to an invoice, and settlement is an event with a checked amount. The current state is calculated from active rows for that invoice. The relevant lines in src/rules.ts begin with the reduction below.

```ts
const paid = rows.reduce((n, e) => n + (e.value || 0), 0);
```

The input schema restricts which events can carry a value. A note that mentions a transfer contributes nothing to the sum. A promise has a date and no payment value. An operator who wants to record a receipt must select a payment event and confirm its amount. That separation is useful when an enthusiastic buyer writes that a transfer is on its way.

A payment larger than the outstanding amount creates a different kind of work. Quietly clamping the result to zero would hide the excess. The application instead signals reconciliation and withholds the draft. A settlement entered through the full payment action has to match what remains. These rules make it possible to explain why two large payments can lead to different outcomes.

## Treat time as part of the input

The synthetic business uses calendar days in Kolkata. An invoice due today has zero overdue days. A promise for today is still active. Once that day has elapsed, an outstanding balance can make the promise missed. A fully paid invoice cannot acquire a missed promise simply because the clock moved forward.

A date-only agreement and a timestamp have different meanings. The application keeps the due date as a calendar string. The event record carries a timestamp and the system converts it to the business date when evaluating eligibility. One test uses 18:30 UTC on the preceding day, the point at which the local calendar moves to the next date.

Missing terms require review. The system cannot infer a due date from what another buyer usually accepts. A confirmed snooze can also delay action. A recent reminder creates a configurable cooldown. These controls matter in a busy queue because an operator can return to the same row several times while checking related documents.

## Make it hard to count the same payment twice

A double click on an invoice form can have a much larger effect than a duplicate note. RecoverIQ assigns an idempotency key to a submission and checks the expected invoice version. Replaying a matching key returns the previous event. A separate stale submission fails the version check. The local write transaction keeps the check and the update together.

The tests include both paths. They also try fractional minor units and negative payments. Rejecting malformed ledger values at the server matters even if the browser already shows a numeric input. A pasted import, a stale client or an automated test can bypass controls that exist only in the page.

Corrections remain inspectable. A mistaken entry can be withdrawn with a reference to the original event. The original remains in the timeline, and the active calculation omits it. In the current interface an operator has to enter the corrected payment separately. That creates an interval between withdrawal and replacement. A production version could offer an atomic replacement workflow with explicit review of the resulting balance.

## Give memory a specific job

With the current invoice facts established, the application can use an authorized Hindsight search to look for document outcomes and routing changes. A verified source might justify a more specific question. A later correction might direct the operator to accounts payable. The model can provide tentative support for selected references. It never supplies an amount to the reduction.

The decision function checks for overpayment, settlement and disputes before constructing a draft. When one of those conditions applies, later branches that assemble buyer preferences cannot run. The same decision function is applied again after the optional reflection step. The returned text cannot execute a tool or change the ledger.

Return to the disputed buyer. A previous invoice was paid and a standard reminder had worked. The current event describes two missing boxes. The console shows the outstanding balance so the operator can understand the exposure while the action points toward resolving delivery. A person can inspect the earlier success without mistaking it for permission to put pressure on the buyer.

That is also why the evaluation includes cases where memory should make no difference. A correct amount and a properly suppressed draft are valuable outcomes even when there is no interesting new language on the screen. A more specific reminder is useful only after the system has established that a reminder is appropriate.

The demonstration uses confirmed synthetic inputs and supports a narrow set of currencies with two decimal places. It does not reconcile a real bank feed, verify that a document was delivered or establish that any money was collected. Those boundaries are part of the result. The system shows how past experience can inform communication while the operator remains responsible for the evidence behind a financial decision.



## Reproduce the decision

The [RecoverIQ repository](https://github.com/VrajeshChary/RecoverIQ) includes the application, synthetic fixtures and test results.

Start a fresh copy with npm ci, npm run build and npm run seed. After npm start, use the synthetic queue and inspect the target invoice at each history depth. Then choose the buyer with a disputed delivery. The comparison should show the same resolution action on both sides despite a past success with a standard reminder. Choose the buyer with an active promise to see a dated wait instead.

Run npm test to exercise the calendar boundary, exact payment, overpayment and duplicate submission checks. For a browser exercise, record a payment in a disposable checkpoint and inspect the preview carefully. The stored amount uses hundredths of the selected currency. Reload before making another entry and verify the new balance against the original amount and the dated payment list.

Use a configured live endpoint for the cross-invoice experiment. With no endpoint the simulation can establish whether the arithmetic and holds work locally. It cannot establish that a remote store returned the right source. That separate check is why the repository includes the fresh process trace.

For the implementation behind these calls, see the [Hindsight source repository](https://github.com/vectorize-io/hindsight) and the [Hindsight documentation](https://hindsight.vectorize.io/). The [guide to agent memory](https://vectorize.io/what-is-agent-memory) gives useful background on carrying experience across sessions.

Project discussion · [Code.in](https://code.in/)
